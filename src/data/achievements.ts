import { goalBounds, goalPeriods, validGoal, type Goal, type GoalPeriod } from './goals';
import { CAR_CO2_KG_PER_KM } from './statistics';
import type { CompletedTrip } from './types';

export const levelVersion = 1;
export const levels = [
  { id: 'explorer', name: 'Explorador Eco', xp: 0, description: 'El comienzo de tu camino.' },
  { id: 'walker', name: 'Caminante Verde', xp: 250, description: 'Tus recorridos empiezan a sumar.' },
  { id: 'traveler', name: 'Viajero Sostenible', xp: 750, description: 'La movilidad activa gana espacio en tu día.' },
  { id: 'guardian', name: 'Guardián Ambiental', xp: 1500, description: 'Has construido un historial de movilidad sostenible.' },
  { id: 'ambassador', name: 'Embajador Eco', xp: 3000, description: 'Tu práctica sostenida alcanza un nuevo tramo.' },
  { id: 'hero', name: 'Héroe del Planeta', xp: 5000, description: 'Nivel máximo. Tu experiencia sigue creciendo.' },
] as const;
export const badges = [
  ['first', 'Primer paso', 'Tu primer recorrido GPS válido', 1, 'recorridos'],
  ['wheels', 'Sobre ruedas', 'Tu primer recorrido GPS válido en bicicleta', 1, 'recorridos'],
  ['explorer', 'Explorador', 'Guarda diez recorridos GPS válidos', 10, 'recorridos'],
  ['walker', 'Caminante', 'Acumula 25 km GPS a pie', 25, 'km'],
  ['cyclist', 'Ciclista Eco', 'Acumula 50 km GPS en bicicleta', 50, 'km'],
  ['century', 'Centenario', 'Acumula 100 km GPS', 100, 'km'],
  ['footprint', 'Huella verde', 'Estima 5 kg de CO₂ evitado en viajes sustituidos confirmados', 5, 'kg'],
  ['steady', 'Constancia', 'Registra actividad en siete fechas distintas', 7, 'días'],
  ['unstoppable', 'Imparable', 'Registra actividad en treinta fechas distintas', 30, 'días'],
  ['goal', 'Objetivo cumplido', 'Alcanza una meta mediante un recorrido guardado', 1, 'metas'],
  ['triple', 'Triple objetivo', 'Alcanza tres tipos de meta en el mismo periodo', 3, 'metas'],
  ['legend', 'Leyenda Eco', 'Acumula 500 km GPS', 500, 'km'],
] as const;
export const bonusXp = { week: 25, month: 100, year: 250 };
export const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export type GoalEvidence = { period: GoalPeriod; start: string; goal: Goal; trip: string; recordedAt: string; timeZone: string };
export type AchievementData = { version: 1; evidence: GoalEvidence[]; seen: string[]; celebrations: boolean };
export const emptyAchievements: AchievementData = { version: 1, evidence: [], seen: [], celebrations: true };
export const evidenceId = (row: GoalEvidence) => `${row.period}:${row.start}:${row.goal.kind}`;
const dateValid = (value: unknown): value is string => typeof value === 'string' && Number.isFinite(Date.parse(value));
const formatters = new Map<string, Intl.DateTimeFormat>();
function zonedDay(date: Date, timeZone: string) {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
    if (formatters.size >= 32) formatters.clear();
    formatters.set(timeZone,formatter);
  }
  const parts = formatter.formatToParts(date);
  return ['year','month','day'].map(type => parts.find(part => part.type === type)?.value).join('-');
}
function periodKey(period: GoalPeriod, day: string) {
  return localDay(goalBounds(period,new Date(day+'T12:00:00'))[0]);
}
function validEvidence(row: GoalEvidence) {
  if (!row || !goalPeriods.includes(row.period) || !dateValid(row.recordedAt) || typeof row.trip !== 'string' ||
    !row.trip || row.trip.length > 160 || !validGoal(row.goal,row.period) ||
    typeof row.timeZone !== 'string' || !row.timeZone || row.timeZone.length > 80) return false;
  try { return periodKey(row.period,zonedDay(new Date(row.recordedAt),row.timeZone))===row.start; }
  catch { return false; }
}

export function isAchievementData(value: unknown): value is AchievementData {
  const data = value as AchievementData;
  return data?.version === 1 && typeof data.celebrations === 'boolean' && Array.isArray(data.seen) &&
    data.seen.length <= 100 && data.seen.every(id => typeof id === 'string' &&
      (levels.some(level => id === `level:${level.id}`) || badges.some(([key]) => id === `badge:${key}`))) &&
    Array.isArray(data.evidence) && data.evidence.length <= 15000 && data.evidence.every(validEvidence);
}

export function mergeAchievements(local: AchievementData, incoming: AchievementData): AchievementData {
  const records = new Map(incoming.evidence.map(row => [evidenceId(row), row]));
  for (const row of local.evidence) records.set(evidenceId(row), row);
  return { ...local, evidence: [...records.values()], seen: [...new Set([...local.seen, ...incoming.seen])] };
}

export function eligibleMeters(trip: CompletedTrip) {
  const reliable = Math.min(trip.distanceMeters, trip.gps?.reliableMeters ?? 0);
  return trip.provider === 'gps' && Number.isFinite(reliable) && reliable >= 30 &&
    Number.isFinite(trip.durationSeconds) && trip.durationSeconds >= 30 && reliable >= trip.distanceMeters * 0.8 ? reliable : 0;
}

export function levelForXp(xp: number) {
  const index = levels.reduce((last, level, i) => xp >= level.xp ? i : last, 0);
  return { level: levels[index], next: levels[index+1], index };
}

export function calculateAchievements(trips: CompletedTrip[], state = emptyAchievements, now = new Date()) {
  const unique = new Map<string, {trip: CompletedTrip; time: number; meters: number}>();
  for (const trip of trips) {
    const time = Date.parse(trip.completedAt);
    const meters = eligibleMeters(trip);
    if (meters && Number.isFinite(time) && time <= +now && !unique.has(trip.id)) unique.set(trip.id, {trip, time, meters});
  }
  const rows = [...unique.values()].sort((a,b) => a.time-b.time || a.trip.id.localeCompare(b.trip.id));
  const progress: number[] = Array(12).fill(0);
  const dates: (string | undefined)[] = Array(12).fill(undefined);
  const days = new Set<string>();
  const update = (i: number, value: number, date: string) => {
    progress[i] = value;
    if (value >= badges[i][3] && !dates[i]) dates[i] = date;
  };
  let distance = 0, walk = 0, bike = 0, car = 0, bikeCount = 0, count = 0;
  for (const {trip, time, meters} of rows) {
    const date = trip.completedAt;
    distance += meters;
    if (trip.mode === 'walk') walk += meters;
    else { bike += meters; bikeCount++; }
    if (trip.gps?.substitution === 'yes') car += meters;
    days.add(localDay(new Date(time)));
    [++count,bikeCount,count,walk/1000,bike/1000,distance/1000,car/1000*CAR_CO2_KG_PER_KM,days.size,days.size]
      .forEach((value,i) => update(i,value,date));
    update(11,distance/1000,date);
  }

  const buckets = new Map<string, typeof rows>();
  const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const bonusKeys = new Set<string>();
  const goalGroups = new Map<string, Set<string>>();
  const validBonuses: GoalEvidence[] = [];
  for (const record of [...state.evidence].sort((a,b) => Date.parse(a.recordedAt)-Date.parse(b.recordedAt))) {
    const id = evidenceId(record);
    const timestamp = new Date(record.recordedAt);
    const group = `${record.period}:${record.start}`;
    const bucketKey = `${group}:${record.timeZone}`;
    let bucket = buckets.get(bucketKey);
    if (!bucket) {
      bucket = rows.filter(({time}) => {
        const when = new Date(time);
        const day = record.timeZone===deviceZone ? localDay(when) : zonedDay(when,record.timeZone);
        return periodKey(record.period,day)===record.start;
      });
      buckets.set(bucketKey,bucket);
    }
    if (bonusKeys.has(id) || timestamp > now || !bucket.some(row => row.trip.id === record.trip)) continue;
    const matching = bucket.filter(row => row.time<=+timestamp &&
      (record.goal.mode==='all' || row.trip.mode===record.goal.mode));
    const actual = (list: typeof rows) => record.goal.kind==='distance'
      ? list.reduce((n,row)=>n+row.meters,0)/1000 : record.goal.kind==='time'
        ? list.reduce((n,row)=>n+row.trip.durationSeconds,0)/60 : new Set(list.map(row=>zonedDay(new Date(row.time),record.timeZone))).size;
    if (actual(matching.filter(row=>row.trip.id!==record.trip))>=record.goal.target || actual(matching)<record.goal.target) continue;
    bonusKeys.add(id); validBonuses.push(record);
    const kinds = goalGroups.get(group) ?? new Set<string>();
    kinds.add(record.goal.kind); goalGroups.set(group,kinds);
    update(9,validBonuses.length,record.recordedAt);
    update(10,Math.max(progress[10],kinds.size),record.recordedAt);
  }
  const xp = rows.length*10 + Math.floor(distance/1000)*5 + validBonuses.reduce((total,row) => total+bonusXp[row.period],0);
  const ordinal = (day: string) => Date.parse(day+'T00:00:00Z')/86400000;
  let streak = 0, best = 0, last = -Infinity;
  for (const day of [...days].sort()) {
    const value = ordinal(day);
    streak = value === last+1 ? streak+1 : 1;
    best = Math.max(best,streak);
    last = value;
  }
  const today = ordinal(localDay(now));
  return { xp, ...levelForXp(xp), validBonuses, days, best, streak: last >= today-1 ? streak : 0,
    badges: badges.map(([id,name,description,target,unit],i) => ({ id,name,description,target,unit,
      actual: progress[i], unlocked: progress[i]>=target, date: dates[i] })) };
}

export function newMilestones(before: ReturnType<typeof calculateAchievements>, after: ReturnType<typeof calculateAchievements>, seen: string[]) {
  return [
    ...after.badges.filter(badge => badge.unlocked && !before.badges.find(old => old.id === badge.id)?.unlocked)
      .map(badge => ({ id: `badge:${badge.id}`, name: badge.name })),
    ...levels.slice(before.index+1,after.index+1).map(level => ({ id: `level:${level.id}`, name: level.name })),
  ].filter(item => !seen.includes(item.id));
}
