import type { CompletedTrip } from './types';

export const goalPeriods = ['week', 'month', 'year'] as const;
export const goalKinds = ['distance', 'time', 'days'] as const;
export type GoalPeriod = typeof goalPeriods[number];
export type GoalKind = typeof goalKinds[number];
export type GoalMode = 'all' | 'walk' | 'bicycle';
export type Goal = { kind: GoalKind; mode: GoalMode; target: number };
export type GoalRevision = { period: GoalPeriod; start: string; goals: Goal[] };
export type GoalData = { revisions: GoalRevision[]; celebrated: string[] };
export const emptyGoals: GoalData = { revisions: [], celebrated: [] };

const key = (date: Date) => [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
export function goalBounds(period: GoalPeriod, now: Date, offset = 0) {
  const y = now.getFullYear(), m = now.getMonth();
  if (period === 'year') return [new Date(y-offset, 0, 1), new Date(y-offset+1, 0, 1)];
  if (period === 'month') return [new Date(y, m-offset, 1), new Date(y, m-offset+1, 1)];
  const day = now.getDate() - (now.getDay()+6)%7 - offset*7;
  return [new Date(y,m,day), new Date(y,m,day+7)];
}

export function goalLimit(period: GoalPeriod, kind: GoalKind) {
  const days = { week: 7, month: 28, year: 365 }[period];
  return kind === 'days' ? days : kind === 'time' ? days * 24 * 60 : days * 300;
}

export function validGoal(goal: Goal, period: GoalPeriod) {
  return !!goal && goalKinds.includes(goal.kind) && ['all','walk','bicycle'].includes(goal.mode) &&
    Number.isFinite(goal.target) && goal.target > 0 && goal.target <= goalLimit(period, goal.kind) &&
    (goal.kind === 'distance' ? Math.abs(goal.target * 100 - Math.round(goal.target * 100)) < 1e-6 : Number.isInteger(goal.target));
}

export function isGoalData(value: unknown): value is GoalData {
  const data = value as GoalData;
  if (!data || !Array.isArray(data.revisions) || data.revisions.length > 20000 ||
    !Array.isArray(data.celebrated) || data.celebrated.length > 60000) return false;
  const revisions = new Set<string>();
  return data.revisions.every(row => {
    if (!row || !goalPeriods.includes(row.period) || typeof row.start !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(row.start) || !Array.isArray(row.goals) || row.goals.length > 3 ||
      !row.goals.every(goal => validGoal(goal, row.period)) || new Set(row.goals.map(goal => goal.kind)).size !== row.goals.length) return false;
    const start = new Date(row.start + 'T12:00:00');
    const id = row.period + row.start;
    if (!Number.isFinite(+start) || key(goalBounds(row.period, start)[0]) !== row.start || revisions.has(id)) return false;
    revisions.add(id);
    return true;
  }) && data.celebrated.every(value => typeof value === 'string' && /^(week|month|year):\d{4}-\d{2}-\d{2}:(distance|time|days)$/.test(value));
}

export function goalConfiguration(data: GoalData, period: GoalPeriod, start: Date) {
  const date = key(start);
  return data.revisions.filter(row => row.period === period && row.start <= date)
    .reduce<GoalRevision | undefined>((latest, row) => !latest || row.start > latest.start ? row : latest, undefined)?.goals ?? [];
}

export function configureGoals(data: GoalData, period: GoalPeriod, goals: Goal[], now = new Date()): GoalData {
  const start = key(goalBounds(period, now)[0]);
  const result = { ...data, revisions: [...data.revisions.filter(row => row.period !== period || row.start !== start),
    { period, start, goals }] };
  if (!isGoalData(result)) throw new Error('Revisa los valores de tus metas.');
  return result;
}

export function mergeGoals(local: GoalData, incoming: GoalData): GoalData {
  const rows = new Map(incoming.revisions.map(row => [row.period + row.start, row]));
  for (const row of local.revisions) rows.set(row.period + row.start, row);
  return { revisions: [...rows.values()], celebrated: [...new Set([...local.celebrated, ...incoming.celebrated])] };
}

export function goalProgress(data: GoalData, trips: CompletedTrip[], period: GoalPeriod, now = new Date(), offset = 0) {
  const [start, end] = goalBounds(period, now, offset);
  const seen = new Set<string>();
  const rows = trips.flatMap(trip => {
    const date = new Date(trip.completedAt);
    const meters = Math.min(trip.gps?.reliableMeters ?? 0, trip.distanceMeters);
    if (trip.provider !== 'gps' || !(date >= start && date < end && date <= now) || seen.has(trip.id) ||
      !Number.isFinite(meters) || meters <= 0 || !Number.isFinite(trip.durationSeconds) || trip.durationSeconds <= 0) return [];
    seen.add(trip.id);
    return [{ date: key(date), mode: trip.mode, meters, seconds: trip.durationSeconds }];
  });
  return { start, end, goals: goalConfiguration(data, period, start).map(goal => {
    const matching = rows.filter(trip => goal.mode === 'all' || trip.mode === goal.mode);
    const actual = goal.kind === 'distance' ? matching.reduce((n, trip) => n+trip.meters,0)/1000 :
      goal.kind === 'time' ? matching.reduce((n, trip) => n+trip.seconds,0)/60 : new Set(matching.map(trip => trip.date)).size;
    return { ...goal, actual, percent: actual / goal.target * 100, remaining: Math.max(0,goal.target-actual),
      achieved: actual >= goal.target, id: `${period}:${key(start)}:${goal.kind}` };
  }) };
}

export function crossedGoals(data: GoalData, previous: CompletedTrip[], next: CompletedTrip[], now = new Date()) {
  return goalPeriods.flatMap(period => {
    const reached = new Set(goalProgress(data, previous, period, now).goals.filter(goal => goal.achieved).map(goal => goal.id));
    return goalProgress(data, next, period, now).goals.filter(goal => goal.achieved &&
      !reached.has(goal.id) && !data.celebrated.includes(goal.id));
  });
}
