import { NavigationEngine, type NavigationSession } from '../navigation/navigationEngine';
import { filterTrips } from '../pages/HistoryPage';
import { activityCardData } from '../services/platform/shareActivity';
import { activityFromSession, tracePaths } from './gpsActivity';
import { IndexedDbEcoRutaRepository } from './indexedDbRepository';
import { eligibleCarMeters } from './statistics';
import { isCompletedTrip } from './validation';

const endpoints = {
  origin: { id: 'a', label: 'Dirección privada A', detail: '', coordinates: { longitude: -77.03, latitude: -12.12 } },
  destination: { id: 'b', label: 'Dirección privada B', detail: '', coordinates: { longitude: -77.03, latitude: -12.118 } },
};
const route = { mode: 'walk', distanceMeters: 240, durationSeconds: 180,
  geometry: { type: 'LineString', coordinates: [[-77.03, -12.12], [-77.03, -12.118]] } } as const;
const makeRoute = () => ({ ...route, geometry: { ...route.geometry, coordinates: route.geometry.coordinates.map((p) => [...p]) } });

async function recorded(arrived: boolean) {
  let now = 100_000;
  let checkpoint: NavigationSession | null = null;
  const store = {
    load: async () => checkpoint,
    save: vi.fn(async (value: NavigationSession) => { checkpoint = value; }),
    clear: vi.fn(async () => { checkpoint = null; }),
  };
  let index = 0;
  const open = () => new NavigationEngine(store, () => now, () => `activity-${++index}`);
  const engine = open();
  const id = (await engine.start(makeRoute(), endpoints))!.session.id;
  for (const [elapsed, latitude] of [[0, -12.12], [5000, -12.1199], [30_000, -12.119], [5000, -12.1189]]) {
    now += elapsed;
    await engine.ingest(id, { longitude: -77.03, latitude, timestamp: now, accuracy: 5 });
  }
  await engine.pause(id);
  now += 20_000;
  return { open, store, id, session: (await engine.finish(id, arrived))!.session };
}

it('preserves gaps and separates elapsed, active and observed distance for an early finish', async () => {
  const { session } = await recorded(false);
  const trip = activityFromSession(session, 'Paseo', 'Nota privada', 'yes')!;
  expect(trip.distanceMeters).toBeCloseTo(22.239, 2);
  expect(trip.durationSeconds).toBe(40);
  expect(trip.gps).toMatchObject({ arrived: false, totalSeconds: 60 });
  expect(trip.gps!.trace.map((line) => line.length)).toEqual([2, 2]);
  expect(tracePaths(trip.gps!.trace)).toHaveLength(2);
  expect(eligibleCarMeters(trip)).toBeCloseTo(22.239, 2);
  expect(eligibleCarMeters({ ...trip, gps: { ...trip.gps!, substitution: 'unknown' } })).toBe(0);
  expect(eligibleCarMeters({ ...trip, provider: 'geoapify', gps: undefined })).toBe(0);
});

it('reopens a finished trip, retries storage idempotently and protects existing edits', async () => {
  const { session, open, store, id } = await recorded(true);
  const restored = open();
  expect((await restored.start(makeRoute(), endpoints))?.session).toMatchObject({ id, status: 'finished', arrived: true });
  const trip = activityFromSession(session, 'Primero', '', 'no')!;
  const name = crypto.randomUUID();
  const original = new IndexedDbEcoRutaRepository(name);
  await original.putTrip(trip, true);
  await original.putTrip({ ...trip, name: 'Editado', notes: 'Notas nuevas' });
  await original.close();
  store.clear.mockRejectedValueOnce(new Error('storage'));
  await expect(restored.resolveFinished(id, 'saved')).rejects.toThrow('storage');
  const retry = new IndexedDbEcoRutaRepository(name);
  await retry.putTrip(trip, true);
  expect(await retry.listTrips()).toMatchObject([{ id, name: 'Editado', notes: 'Notas nuevas' }]);
  await open().resolveFinished(id, 'saved');
  expect(await open().read()).toBeNull();
  await retry.deleteTrip(id);
  expect(await retry.listTrips()).toEqual([]);
  await retry.close();
});

it('discards a checkpoint without producing an activity and permits the next route', async () => {
  const { open, id } = await recorded(false);
  const engine = open();
  await engine.resolveFinished(id, 'discarded');
  expect(await open().read()).toBeNull();
  expect((await engine.start(makeRoute(), endpoints))?.session.id).not.toBe(id);
});

it('validates GPS payloads and keeps older records and filters compatible', async () => {
  const { session } = await recorded(true);
  const trip = activityFromSession(session, '', '', 'yes')!;
  const legacy = { ...trip, provider: 'geoapify' as const, id: 'legacy', gps: undefined, mode: 'bicycle' as const,
    completedAt: '2026-01-01T00:00:00Z' };
  expect(isCompletedTrip(trip)).toBe(true);
  expect(isCompletedTrip(legacy)).toBe(true);
  expect(isCompletedTrip({ ...trip, gps: { ...trip.gps!, reliableMeters: 100_000 } })).toBe(false);
  expect(filterTrips([legacy, trip], 'all', '7', Date.parse(trip.completedAt))).toEqual([trip]);
  expect(filterTrips([trip, legacy], 'bicycle', 'all')).toEqual([legacy]);
});

it('omits personal information and coordinates from shared data unless the trace is explicitly included', async () => {
  const { session } = await recorded(true);
  const trip = activityFromSession(session, 'Nombre privado', 'Nota privada', 'yes')!;
  const safe = activityCardData(trip, false, false);
  expect(safe.paths).toEqual([]);
  expect(safe.impact).toBe('');
  const optedIn = activityCardData(trip, true, true);
  expect(optedIn.paths).toHaveLength(2);
  expect(optedIn.impact).toContain('CO₂');
  expect(JSON.stringify(optedIn)).not.toMatch(/privad[oa]|-77\.03/);
});
