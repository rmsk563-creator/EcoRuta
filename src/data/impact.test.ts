import { describe, expect, it } from 'vitest';
import { calculateImpact } from './impact';
import type { CompletedTrip, EcoRutaDataExport } from './types';
import { deleteEcoRutaDatabase, IndexedDbEcoRutaRepository } from './indexedDbRepository';
import { DATA_EXPORT_VERSION, DATA_SCHEMA_VERSION } from './types';

const point = { label: 'Punto', detail: '', latitude: -12, longitude: -77 };
const now = new Date(2026, 0, 8, 12);
function trip(id: string, date: Date, values: Partial<CompletedTrip> = {}): CompletedTrip {
  return { id, recordType: 'completed-trip', origin: point, destination: point,
    mode: 'walk', distanceMeters: 1000, durationSeconds: 600, provider: 'gps',
    completedAt: date.toISOString(), createdAt: date.toISOString(), wouldReplaceCar: false,
    gps: { startedAt: date.toISOString(), totalSeconds: 900, arrived: true, substitution: 'yes',
      reliableMeters: 900, trace: [], traceLimited: false }, ...values };
}

describe('Impacto', () => {
  it('deduplicates, counts legacy rows without adding estimated values, and weights speed', () => {
    const a = trip('a', new Date(2026, 0, 5));
    const b = trip('b', new Date(2026, 0, 5), { mode: 'bicycle', durationSeconds: 300,
      gps: { ...a.gps!, substitution: 'unknown' } });
    const legacy = trip('c', new Date(2026, 0, 6), { provider: 'geoapify', wouldReplaceCar: true, gps: undefined });
    const { summary } = calculateImpact([a, a, b, legacy], 'week', 0, 'all', now);
    expect(summary).toMatchObject({ trips: 3, days: 2, measured: 2000, walk: 1000, bicycle: 1000,
      seconds: 900, eligible: 900, legacy: 1, confirmed: 1, unconfirmed: 1, speed: 8 });
    expect(summary.co2).toBeCloseTo(.18);
    expect(calculateImpact([a, b, legacy], 'week', 0, 'bicycle', now).summary.co2).toBeNull();
  });

  it('honors local week, month and year boundaries and avoids incomplete comparisons', () => {
    const rows = [trip('dec', new Date(2025, 11, 31, 23, 59)), trip('jan', new Date(2026, 0, 1)),
      trip('sun', new Date(2026, 0, 4, 23, 59)), trip('mon', new Date(2026, 0, 5)),
      trip('future', new Date(2026, 0, 9))];
    expect(calculateImpact(rows, 'week', 0, 'all', now)).toMatchObject({ running: true, change: null, summary: { trips: 1 }, previous: { trips: 3 } });
    expect(calculateImpact(rows, 'month', 0, 'all', now).summary.trips).toBe(3);
    expect(calculateImpact(rows, 'month', 1, 'all', now)).toMatchObject({ running: false, change: null, summary: { trips: 1 } });
    const annual = calculateImpact(rows, 'year', 0, 'all', now);
    expect(annual.chart).toHaveLength(12);
    expect(annual.previous?.trips).toBe(1);
    expect(calculateImpact(rows, 'all', 0, 'all', now).summary.trips).toBe(4);
  });

  it('keeps an unknown estimate distinct from zero and recalculates from replacement snapshots', () => {
    const first = trip('first', new Date(2026, 0, 5));
    const no = trip('no', new Date(2026, 0, 6), { gps: { ...first.gps!, substitution: 'no' } });
    const invalid = trip('invalid', new Date(2026, 0, 6), { gps: { ...first.gps!, reliableMeters: 0 } });
    expect(calculateImpact([first, no], 'all', 0, 'all', now).summary.co2).toBeCloseTo(.18);
    expect(calculateImpact([no, invalid], 'all', 0, 'all', now).summary).toMatchObject({ excluded: 1, insufficient: 1, co2: null });
    expect(calculateImpact([], 'all', 0, 'all', now).summary.trips).toBe(0);
  });

  it('recalculates after saving, deleting and repeatedly importing into an isolated IndexedDB', async () => {
    const name = `impact-test-${crypto.randomUUID()}`;
    const repository = new IndexedDbEcoRutaRepository(name);
    const row = trip('persisted', new Date(2026, 0, 5));
    const read = async () => calculateImpact(await repository.listTrips(), 'all', 0, 'all', now).summary;
    try {
      await repository.putTrip(row);
      expect((await read()).measured).toBe(1000);
      await repository.deleteTrip(row.id);
      expect((await read()).trips).toBe(0);
      const backup: EcoRutaDataExport = { format: 'ecoruta-local-data', exportVersion: DATA_EXPORT_VERSION,
        schemaVersion: DATA_SCHEMA_VERSION, exportedAt: now.toISOString(), favorites: [], trips: [row] };
      await repository.importData(backup, 'merge');
      await repository.importData(backup, 'merge');
      expect(await read()).toMatchObject({ trips: 1, measured: 1000 });
    } finally {
      await repository.close();
      await deleteEcoRutaDatabase(name);
    }
  });
});

it('counts only unique GPS trips in this week for the local challenges', async () => {
  const { weeklyChallenges } = await import('./challenges');
  const walk = trip('walk', new Date(2026, 0, 5));
  const records = [
    walk, walk, trip('bike', new Date(2026, 0, 7), { mode: 'bicycle', distanceMeters: 3200 }),
    trip('legacy', new Date(2026, 0, 7), { provider: 'geoapify', distanceMeters: 9999 }),
    trip('last-week', new Date(2026, 0, 4, 22), { distanceMeters: 9999 }),
  ];
  expect(weeklyChallenges(records, now).map(value => value.progress)).toEqual([1, 3.2]);
});
