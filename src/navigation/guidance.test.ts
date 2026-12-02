import { GuidanceEvidence, ManeuverVoice } from './guidance';
import { NavigationEngine, type NavigationSession } from './navigationEngine';
import { Reroute } from './reroute';
import type { RouteResult } from '../services/geoapify/types';
import { readNavigationOption, writeNavigationOption } from './navigationPlatform';

const destination = { latitude: -12.12, longitude: -77.03 };
const fix = (timestamp: number, accuracy = 5) => ({ ...destination, timestamp, accuracy });
const route: RouteResult = {
  mode: 'walk', distanceMeters: 120, durationSeconds: 100,
  geometry: { type: 'LineString', coordinates: [[-77.03, -12.121], [-77.03, -12.12]] },
};

it('requires independent accurate fixes over time and loses evidence after a gap', () => {
  const evidence = new GuidanceEvidence();
  const observe = (time: number, accuracy = 5) => evidence.observe(fix(time, accuracy), 70, destination, 80, false);
  expect(observe(1000).offRoute).toBe(false);
  expect(observe(3000, 30).offRoute).toBe(false);
  for (const time of [5000, 7000]) expect(observe(time).offRoute).toBe(false);
  expect(observe(9000).offRoute).toBe(true);
  expect(observe(25_000).offRoute).toBe(false);
  evidence.reset();
  expect(observe(27_000).offRoute).toBe(false);
});

it('requires proximity, matched progress and two accurate samples for arrival', () => {
  const evidence = new GuidanceEvidence();
  for (const time of [1000, 3000]) expect(evidence.observe(fix(time), 5, destination, 100, true).arrived).toBe(false);
  expect(evidence.observe(fix(5000), 5, destination, 10, false).arrived).toBe(false);
  expect(evidence.observe(fix(6000), 5, destination, 10, true).arrived).toBe(false);
  expect(evidence.observe(fix(6000), 5, destination, 10, true).arrived).toBe(false);
  expect(evidence.observe(fix(8000), 5, destination, 10, true).arrived).toBe(true);
});

it('speaks provider text once per stage and cancels old audio on change of route', () => {
  const output = { speak: vi.fn(async () => undefined), cancel: vi.fn() };
  const voice = new ManeuverVoice(output);
  voice.updateRoute(0);
  voice.announce(2, 'Gire a la derecha', 65, 'walk');
  expect(output.speak).not.toHaveBeenCalled();
  voice.announce(2, 'Gire a la derecha', 65, 'bicycle');
  voice.announce(2, 'Gire a la derecha', 60, 'bicycle');
  voice.announce(2, 'Gire a la derecha', 4, 'bicycle');
  expect(output.speak.mock.calls).toEqual([['Gire a la derecha'], ['Gire a la derecha']]);
  voice.updateRoute(1);
  expect(output.cancel).toHaveBeenCalledTimes(4);
  voice.announce(2, 'Gire a la izquierda', 3, 'walk');
  expect(output.speak).toHaveBeenLastCalledWith('Gire a la izquierda');
});

it('ignores a cancelled late response, handles a failure and preserves measurements after success', async () => {
  const clock = vi.spyOn(Date, 'now');
  let now = 100_000;
  clock.mockImplementation(() => now);
  const store = { load: async (): Promise<NavigationSession | null> => null, save: vi.fn(async () => undefined) };
  const engine = new NavigationEngine(store, Date.now, () => 'trip');
  await engine.start(route);
  const origin = { ...destination, latitude: -12.121 };
  await engine.ingest('trip', { ...fix(now), ...origin });
  now += 5000;
  await engine.ingest('trip', { ...fix(now), latitude: -12.1209 });
  let resolveOld!: (route: RouteResult) => void;
  const provider = vi.fn()
    .mockImplementationOnce(() => new Promise<RouteResult>((resolve) => { resolveOld = resolve; }))
    .mockRejectedValueOnce(new Error('quota'))
    .mockResolvedValueOnce({ ...route, distanceMeters: 80 });
  const reroute = new Reroute(engine, provider);
  const first = reroute.run('trip', 0, origin, destination, 'walk');
  await vi.waitFor(() => expect(provider).toHaveBeenCalledTimes(1));
  expect(await reroute.run('trip', 0, origin, destination, 'walk')).toBeNull();
  reroute.cancel();
  expect(await reroute.run('trip', 0, origin, destination, 'walk')).toBeNull();
  now += 45_000;
  await expect(reroute.run('trip', 0, origin, destination, 'walk')).rejects.toThrow('quota');
  expect((await engine.read())?.session.route.distanceMeters).toBe(120);
  now += 45_000;
  const before = await engine.read();
  const next = await reroute.run('trip', 0, origin, destination, 'walk');
  expect(next?.session).toMatchObject({
    routeRevision: 1, gpsDistanceMeters: before?.session.gpsDistanceMeters, activeMs: before?.session.activeMs,
    routePositionMeters: null, route: { distanceMeters: 80 },
  });
  resolveOld({ ...route, distanceMeters: 333 });
  expect(await first).toBeNull();
  expect((await engine.read())?.session.route.distanceMeters).toBe(80);
  for (let index = 0; index < 2; index++) {
    now += 45_000;
    expect(await engine.reserveReroute('trip', 1, now)).toBe(true);
  }
  expect(await engine.reserveReroute('trip', 1, now + 45_000)).toBe(false);
  clock.mockRestore();
});

it('persists voice and screen options independently', async () => {
  expect(await readNavigationOption('voice')).toBe(false);
  await writeNavigationOption('voice', true);
  expect(await readNavigationOption('voice')).toBe(true);
  expect(await readNavigationOption('awake')).toBe(false);
  await writeNavigationOption('voice', false);
  expect(await readNavigationOption('voice')).toBe(false);
});

it('confirms a sustained deviation even when GPS delivers fixes faster than once per second', () => {
  const evidence = new GuidanceEvidence();
  for (let time = 0; time < 4000; time += 500) {
    expect(evidence.observe(fix(time), 70, destination, 80, false).offRoute).toBe(false);
  }
  expect(evidence.observe(fix(4000), 70, destination, 80, false).offRoute).toBe(true);
  expect(evidence.observe(fix(4500, 25), 80, destination, 80, false).offRoute).toBe(false);
  expect(evidence.observe(fix(5000), 80, destination, 80, false).offRoute).toBe(false);
});

it('skips reservations offline and requests once after reconnecting', async () => {
  const clock = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  try {
    const engine = new NavigationEngine({ load: async () => null, save: async () => undefined }, Date.now, () => 'offline-trip');
    await engine.start(route);
    const provider = vi.fn(async () => route);
    const reroute = new Reroute(engine, provider);
    expect(await reroute.run('offline-trip', 0, destination, destination, 'walk')).toBeNull();
    expect((await engine.read())?.session.rerouteAttempts ?? 0).toBe(0);
    expect(provider).not.toHaveBeenCalled();
    clock.mockReturnValue(true);
    expect((await reroute.run('offline-trip', 0, destination, destination, 'walk'))?.session.routeRevision).toBe(1);
    expect(await reroute.run('offline-trip', 1, destination, destination, 'walk')).toBeNull();
    expect(provider).toHaveBeenCalledTimes(1);
  } finally {
    clock.mockRestore();
  }
});
