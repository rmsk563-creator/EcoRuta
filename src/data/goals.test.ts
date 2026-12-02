import { expect, it } from 'vitest';
import { configureGoals, crossedGoals, emptyGoals, goalBounds, goalProgress, isGoalData, validGoal } from './goals';
import { deleteEcoRutaDatabase, IndexedDbEcoRutaRepository } from './indexedDbRepository';
import { includeSavedPlaces } from './placeBackup';
import { parseDataExport } from './validation';
import type { CompletedTrip } from './types';

const date = new Date(2024, 1, 29, 21);
const point = { label: 'Punto de prueba', detail: '', latitude: -12, longitude: -77 };
function activity(id: string, time: Date, options: Partial<CompletedTrip> = {}): CompletedTrip {
  return { id, recordType: 'completed-trip', origin: point, destination: point, mode: 'walk', provider: 'gps',
    createdAt: time.toISOString(), completedAt: time.toISOString(), distanceMeters: 2000, durationSeconds: 1800,
    wouldReplaceCar: false, gps: { startedAt: time.toISOString(), totalSeconds: 3600, arrived: true,
      reliableMeters: 1500, substitution: 'unknown', trace: [], traceLimited: false }, ...options };
}

it('uses local calendar boundaries across leap days and year changes', () => {
  expect(goalBounds('month', date)[1]).toEqual(new Date(2024, 2, 1));
  expect(goalBounds('week', new Date(2025, 0, 1))[0]).toEqual(new Date(2024, 11, 30));
  expect(goalBounds('year', new Date(2025, 0, 1), 1)[0]).toEqual(new Date(2024, 0, 1));
  expect(validGoal({ kind: 'days', target: 8, mode: 'all' }, 'week')).toBe(false);
  expect(validGoal({ kind: 'time', target: -1, mode: 'all' }, 'month')).toBe(false);
  expect(validGoal({ kind: 'distance', target: .15, mode: 'bicycle' }, 'year')).toBe(true);
  expect(isGoalData({ revisions: [{ period: 'month', start: '2024-02-30', goals: [] }], celebrated: [] })).toBe(false);
});

it('uses reliable GPS distance, active minutes and unique local days by mode', () => {
  const config = configureGoals(emptyGoals, 'month', [
    { kind: 'distance', mode: 'walk', target: 1 }, { kind: 'time', mode: 'bicycle', target: 60 },
    { kind: 'days', mode: 'all', target: 2 },
  ], date);
  const walk = activity('walk', date);
  const bike = activity('bike', date, { mode: 'bicycle' });
  const legacy = activity('legacy', new Date(2024, 1, 28), { provider: 'geoapify' });
  const rows = [walk, walk, bike, legacy, activity('following', new Date(2024, 2, 1))];
  expect(goalProgress(config, rows, 'month', date).goals).toMatchObject([
    { actual: 1.5, percent: 150, achieved: true, remaining: 0 },
    { actual: 30, percent: 50, remaining: 30 }, { actual: 1, percent: 50 },
  ]);
  expect(goalProgress(config, rows.slice(1).filter(row => row.id !== 'walk'), 'month', date).goals[0].actual).toBe(0);
});

it('preserves prior goals, rolls over and only celebrates a new activity crossing once', () => {
  const previous = configureGoals(emptyGoals, 'month', [{ kind: 'distance', mode: 'all', target: 2 }], date);
  const march = new Date(2024, 2, 1, 20);
  const row = activity('march', march);
  expect(goalProgress(previous, [activity('feb', date)], 'month', march).goals[0]).toMatchObject({ target: 2, actual: 0 });
  const changed = configureGoals(previous, 'month', [{ kind: 'distance', mode: 'all', target: 1 }], march);
  expect(goalProgress(changed, [], 'month', march, 1).goals[0].target).toBe(2);
  expect(crossedGoals(changed, [row], [row], march)).toEqual([]);
  const hit = crossedGoals(changed, [], [row], march);
  expect(hit).toHaveLength(1);
  expect(crossedGoals({ ...changed, celebrated: [hit[0].id] }, [], [row], march)).toEqual([]);
  expect(goalProgress(configureGoals(changed, 'month', [], march), [row], 'month', march).goals).toEqual([]);
});

it('persists in IndexedDB and merges only the independent selected backup group', async () => {
  const name = `goal-test-${crypto.randomUUID()}`;
  const repository = new IndexedDbEcoRutaRepository(name);
  const config = configureGoals(emptyGoals, 'month', [{ kind: 'distance', mode: 'all', target: 10 }], date);
  const base = { activity: false, collections: false, frequent: false, recent: false };
  try {
    await repository.writeGoals(config);
    await repository.close();
    expect(await repository.readGoals()).toEqual(config);
    const backup = await repository.exportData();
    expect((await includeSavedPlaces(backup, base)).goals).toBeUndefined();
    const selected = parseDataExport(await includeSavedPlaces(backup, { ...base, goals: true }));
    expect(selected.goals).toEqual(config);
    const local = configureGoals(config, 'month', [{ kind: 'distance', mode: 'all', target: 15 }], date);
    await repository.writeGoals(local);
    await repository.importData(selected, 'merge');
    await repository.importData(selected, 'merge');
    expect(await repository.readGoals()).toEqual(local);
    await repository.importData(await includeSavedPlaces(backup, base), 'merge');
    expect(await repository.readGoals()).toEqual(local);
  } finally {
    await repository.close();
    await deleteEcoRutaDatabase(name);
  }
});
