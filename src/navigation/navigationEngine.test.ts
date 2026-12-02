import { describe, expect, it, vi } from 'vitest';
import type { RouteResult } from '../services/geoapify/types';
import { NavigationEngine, type NavigationSession } from './navigationEngine';

const route: RouteResult = {
  mode: 'walk', distanceMeters: 250, durationSeconds: 180,
  geometry: { type: 'LineString', coordinates: [[-77.03, -12.12], [-77.03, -12.118]] },
};

function setup() {
  let time = 100_000;
  let saved: NavigationSession | null = null;
  let sequence = 0;
  const store = {
    load: async () => structuredClone(saved),
    save: vi.fn(async (state: NavigationSession) => { saved = structuredClone(state); }),
  };
  const create = () => new NavigationEngine(store, () => time, () => String(++sequence));
  const engine = create();
  const tick = (ms: number) => { time += ms; };
  const fix = (meters: number, accuracy = 4, east = 0, age = 0) => ({
    latitude: -12.12 + meters / 111_195, longitude: -77.03 + east / 108_700,
    accuracy, timestamp: time - age,
  });
  return { engine, create, tick, fix, store };
}

describe('foreground navigation trace', () => {
  it('separates measured movement from provider estimates and filters stationary drift', async () => {
    const { engine, tick, fix } = setup();
    await engine.start(route);
    const origin = fix(0);
    expect((await engine.ingest('1', origin)).accepted).toBe(true);
    expect((await engine.ingest('1', origin)).accepted).toBe(false);
    tick(5000);
    await engine.ingest('1', fix(2));
    expect((await engine.read())?.session.gpsDistanceMeters).toBe(0);
    tick(5000);
    await engine.ingest('1', fix(16));
    const view = await engine.read();
    expect(view?.session.gpsDistanceMeters).toBeCloseTo(16);
    expect(view?.estimatedRemainingMeters).toBeCloseTo(232, 0);
    expect(view?.estimatedArrivalAt).not.toBeNull();
  });

  it('rejects stale, inaccurate and implausible fixes without adding distance across interruptions', async () => {
    const { engine, tick, fix } = setup();
    await engine.start(route);
    await engine.ingest('1', fix(0));
    tick(5000);
    expect((await engine.ingest('1', fix(170))).accepted).toBe(false);
    tick(5000);
    expect((await engine.ingest('1', fix(18, 70))).accepted).toBe(false);
    expect((await engine.read())?.estimatedArrivalAt).toBeNull();
    tick(30_000);
    expect((await engine.ingest('1', fix(90, 4, 0, 11_000))).accepted).toBe(false);
    await engine.ingest('1', fix(90));
    expect((await engine.read())?.session.gpsDistanceMeters).toBe(0);
    tick(5000);
    await engine.ingest('1', fix(100));
    expect((await engine.read())?.session.gpsDistanceMeters).toBeCloseTo(10);
  });

  it('reports lateral deviation while freezing route progress and retaining measured movement', async () => {
    const { engine, tick, fix } = setup();
    await engine.start(route);
    await engine.ingest('1', fix(0));
    for (const east of [15, 30, 45]) {
      tick(5000);
      await engine.ingest('1', fix(0, 4, east));
    }
    tick(5000);
    expect((await engine.ingest('1', fix(0, 4, 60))).deviationMeters).toBeCloseTo(60, 0);
    const view = await engine.read();
    expect(view?.session.routePositionMeters).toBe(0);
    expect(view?.session.gpsDistanceMeters).toBeCloseTo(60, 0);
    expect(view?.estimatedArrivalAt).toBeNull();
  });

  it('serializes duplicate starts and finishes and restores a paused checkpoint after restart', async () => {
    const { engine, create, tick, fix, store } = setup();
    const starts = await Promise.all([engine.start(route), engine.start(route)]);
    expect(starts.map((item) => item?.session.id)).toEqual(['1', '1']);
    tick(5000);
    await engine.ingest('1', fix(0));
    tick(120_000);
    const restored = create();
    expect((await restored.read())?.session).toMatchObject({ status: 'paused', activeMs: 5000 });
    await restored.resume('1');
    tick(5000);
    await restored.pause('1');
    tick(30_000);
    expect((await restored.ingest('1', fix(40))).accepted).toBe(false);
    const before = store.save.mock.calls.length;
    const finishes = await Promise.all([restored.finish('1'), restored.finish('1')]);
    expect(finishes[0]).toEqual(finishes[1]);
    expect(finishes[0]?.session).toMatchObject({ status: 'finished', activeMs: 10_000 });
    expect(store.save).toHaveBeenCalledTimes(before + 1);
    expect((await create().read())?.session.id).toBe('1');
  });

  it('keeps the previous durable state if a write fails', async () => {
    const { engine, store } = setup();
    await engine.start(route);
    store.save.mockRejectedValueOnce(new Error('storage unavailable'));
    await expect(engine.finish('1')).rejects.toThrow('storage unavailable');
    expect((await engine.read())?.session.status).toBe('active');
    expect((await engine.finish('1'))?.session.status).toBe('finished');
  });
});
