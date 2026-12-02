import { NavigationEngine, type NavigationSession } from './navigationEngine';
import type { ForegroundFix } from './foregroundGps';
import { createNativeDrain, listenForNavigationActivity, recoverNativeNavigation, setNativeActivityPhase, suspendNativeNavigation, watchNativeNavigation } from './nativeNavigation';

const bridge = vi.hoisted(() => ({
  read: vi.fn(),
  acknowledge: vi.fn(async () => undefined),
  begin: vi.fn(async () => undefined),
  suspend: vi.fn(async () => undefined),
  addListener: vi.fn(),
  activityPhase: vi.fn(async () => undefined),
  setVoice: vi.fn(async () => undefined),
}));
vi.mock('@capacitor/core', () => ({
  Capacitor: { getPlatform: () => 'ios', isPluginAvailable: () => true },
  registerPlugin: () => bridge,
}));

const route = {
  mode: 'walk' as const, distanceMeters: 210, durationSeconds: 160,
  geometry: { type: 'LineString' as const, coordinates: [[-77.03, -12.12], [-77.03, -12.118]] },
  maneuvers: [{ atMeters: 40, text: 'Gira a la derecha' }],
};
const fix = (timestamp: number, latitude = -12.12): ForegroundFix => ({ timestamp, latitude, longitude: -77.03, accuracy: 5 });
const checkpoint = (fixes: ForegroundFix[] = []) => ({ fixes, tracking: true, arrived: false, truncated: false });

beforeEach(() => {
  vi.clearAllMocks();
  bridge.read.mockResolvedValue(checkpoint());
  bridge.addListener.mockResolvedValue({ remove: vi.fn(async () => undefined) });
});

it('commits a native fix before acknowledging and serializes simultaneous updates', async () => {
  const log: string[] = [];
  const storage = {
    read: vi.fn(async () => checkpoint([fix(100)])),
    acknowledge: vi.fn(async () => { log.push('ack'); }),
  };
  const consume = vi.fn(async () => { log.push('save'); });
  const drain = createNativeDrain(storage, 'walk', consume);
  await Promise.all([drain(), drain()]);
  expect(storage.read).toHaveBeenCalledTimes(1);
  expect(consume).toHaveBeenCalledTimes(1);
  expect(log).toEqual(['save', 'ack']);
});

it('keeps a journal entry for retry when persisting the route fails', async () => {
  const storage = {
    read: vi.fn(async () => checkpoint([fix(100)])),
    acknowledge: vi.fn(async () => undefined),
  };
  const consume = vi.fn(async (_position: ForegroundFix) => undefined)
    .mockRejectedValueOnce(new Error('storage'));
  const drain = createNativeDrain(storage, 'walk', consume);
  await expect(drain()).rejects.toThrow('storage');
  expect(storage.acknowledge).not.toHaveBeenCalled();
  await drain();
  expect(storage.acknowledge).toHaveBeenCalledWith({ id: 'walk', through: 100 });
});

it('imports locked-screen fixes in order and recovers after termination without double counting', async () => {
  let saved: NavigationSession | null = null;
  let now = 1000;
  const store = { load: async () => saved, save: async (value: NavigationSession) => { saved = value; } };
  const live = new NavigationEngine(store, () => now, () => 'walk');
  await live.start(route);
  now = 18_000;
  expect((await live.ingest('walk', fix(1000), 'native')).accepted).toBe(true);
  expect((await live.ingest('walk', fix(5000, -12.1199), 'native')).accepted).toBe(true);
  const prior = await live.read();
  now = 90_000;

  bridge.read.mockResolvedValue(checkpoint([fix(5000, -12.1199), fix(7500, -12.11984), fix(10_000, -12.11978)]));
  const recovered = await recoverNativeNavigation(new NavigationEngine(store, () => now));
  expect(recovered?.session.status).toBe('paused');
  expect(recovered?.session.activeMs).toBe(9000);
  expect(recovered!.session.gpsDistanceMeters).toBeGreaterThan(prior!.session.gpsDistanceMeters);
  expect(recovered!.session.gpsDistanceMeters).toBeLessThan(25);
  expect(bridge.suspend).toHaveBeenCalledWith({ id: 'walk' });

  const reopened = await recoverNativeNavigation(new NavigationEngine(store, () => now));
  expect(reopened?.session).toEqual(recovered?.session);
});

it('leaves the native collector running while hidden and drains once visible', async () => {
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  const listener = { remove: vi.fn(async () => undefined) };
  bridge.addListener.mockResolvedValue(listener);
  const onFix = vi.fn(async () => undefined);
  const engine = new NavigationEngine({ load: async () => null, save: async () => undefined });
  const view = await engine.start(route);
  try {
    const adapter = await watchNativeNavigation(view!.session, true, onFix, vi.fn(), vi.fn());
    document.dispatchEvent(new Event('visibilitychange'));
    expect(bridge.begin).toHaveBeenCalledWith(expect.objectContaining({ voice: true, maneuvers: route.maneuvers }));
    expect(bridge.read).not.toHaveBeenCalled();
    expect(bridge.suspend).not.toHaveBeenCalled();
    hidden.mockReturnValue(false);
    bridge.read.mockResolvedValue(checkpoint([fix(100)]));
    document.dispatchEvent(new Event('visibilitychange'));
    await adapter.flush();
    expect(onFix).toHaveBeenCalledTimes(1);
    await adapter.close();
    expect(listener.remove).toHaveBeenCalled();
  } finally {
    hidden.mockRestore();
  }
});

it('cleans up its listener when native setup fails', async () => {
  const listener = { remove: vi.fn(async () => undefined) };
  bridge.addListener.mockResolvedValue(listener);
  bridge.begin.mockRejectedValueOnce(new Error('unavailable'));
  const engine = new NavigationEngine({ load: async () => null, save: async () => undefined });
  const view = await engine.start(route);
  await expect(watchNativeNavigation(view!.session, false, vi.fn(), vi.fn(), vi.fn())).rejects.toThrow('unavailable');
  expect(listener.remove).toHaveBeenCalledTimes(1);
});

it('opens the existing map and publishes activity phases without starting another GPS observer', async () => {
  const open = vi.fn();
  listenForNavigationActivity(open);
  expect(bridge.addListener).toHaveBeenCalledWith('openNavigation', open);
  await suspendNativeNavigation('walk', true);
  expect(bridge.suspend).toHaveBeenLastCalledWith({ id: 'walk', preserveActivity: true });
  setNativeActivityPhase('walk', 'paused');
  setNativeActivityPhase('walk', 'recalculating');
  setNativeActivityPhase('walk', 'settled');
  setNativeActivityPhase('walk', 'finished');
  expect(bridge.activityPhase.mock.calls).toEqual(['paused', 'recalculating', 'settled', 'finished'].map(
    phase => [{ id: 'walk', phase }],
  ));
  expect(bridge.begin).not.toHaveBeenCalled();
});
