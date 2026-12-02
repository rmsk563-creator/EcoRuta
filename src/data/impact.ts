import { CAR_CO2_KG_PER_KM } from './statistics';
import type { CompletedTrip } from './types';

export type ImpactPeriod = 'week' | 'month' | 'year' | 'all';
export type ImpactMode = 'all' | CompletedTrip['mode'];
const dateLabel = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', year: 'numeric' });
const monthLabel = new Intl.DateTimeFormat('es-PE', { month: 'short' });
const weekdayLabel = new Intl.DateTimeFormat('es-PE', { weekday: 'short', day: 'numeric' });
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const positive = (n: number) => Number.isFinite(n) && n > 0 ? n : 0;

function bounds(period: ImpactPeriod, offset: number, now: Date) {
  const y = now.getFullYear();
  const m = now.getMonth();
  if (period === 'week') {
    const monday = now.getDate() - ((now.getDay() + 6) % 7) - offset * 7;
    return [new Date(y, m, monday), new Date(y, m, monday + 7)] as const;
  }
  if (period === 'month') return [new Date(y, m - offset, 1), new Date(y, m - offset + 1, 1)] as const;
  if (period === 'year') return [new Date(y - offset, 0, 1), new Date(y - offset + 1, 0, 1)] as const;
  return [new Date(0), new Date(now.getTime() + 1)] as const;
}

function totals(trips: CompletedTrip[]) {
  const days = new Set<string>();
  let measured = 0, walk = 0, bicycle = 0, seconds = 0, eligible = 0;
  let legacy = 0, insufficient = 0, unconfirmed = 0, confirmed = 0, excluded = 0, speedMeters = 0, speedSeconds = 0;
  for (const trip of trips) {
    days.add(dayKey(new Date(trip.completedAt)));
    if (trip.provider !== 'gps') { legacy++; continue; }
    const meters = positive(trip.distanceMeters);
    const duration = positive(trip.durationSeconds);
    const reliable = Math.min(positive(trip.gps?.reliableMeters ?? 0), meters);
    measured += meters;
    seconds += duration;
    if (trip.mode === 'walk') walk += meters;
    else bicycle += meters;
    if (!reliable) insufficient++;
    if (trip.gps?.substitution === 'yes') {
      confirmed++;
      eligible += reliable;
    } else if (trip.gps?.substitution === 'no') excluded++;
    else unconfirmed++;
    if (duration >= 30 && meters >= 30 && reliable >= meters * 0.8) {
      speedMeters += meters;
      speedSeconds += duration;
    }
  }
  return { measured, walk, bicycle, seconds, eligible, co2: eligible > 0 ? eligible / 1000 * CAR_CO2_KG_PER_KM : null,
    trips: trips.length, days: days.size, legacy, insufficient, unconfirmed, confirmed, excluded,
    speed: speedSeconds ? speedMeters / speedSeconds * 3.6 : null };
}

export function calculateImpact(trips: CompletedTrip[], period: ImpactPeriod, offset: number, mode: ImpactMode, now = new Date(),
  interval?: { start: Date; end: Date }) {
  const unique = new Map<string, CompletedTrip>();
  for (const trip of trips) {
    const date = Date.parse(trip.completedAt);
    if (Number.isFinite(date) && date <= +now && !unique.has(trip.id)) unique.set(trip.id, trip);
  }
  const rows = [...unique.values()].filter(trip => mode === 'all' || trip.mode === mode);
  const [start, end] = interval ? [interval.start, interval.end] : bounds(period, offset, now);
  const inRange = (lo: Date, hi: Date) => rows.filter(trip => {
    const date = Date.parse(trip.completedAt);
    return date >= +lo && date < +hi;
  });
  const current = period === 'all' && !interval ? rows : inRange(start, end);
  const summary = totals(current);
  const running = (period !== 'all' || Boolean(interval)) && +end > +now;
  const calendarDay = (value: Date) => Date.UTC(value.getFullYear(), value.getMonth(), value.getDate());
  const lengthDays = (calendarDay(end) - calendarDay(start)) / 86_400_000;
  const [priorStart, priorEnd] = interval
    ? [new Date(start.getFullYear(), start.getMonth(), start.getDate() - lengthDays), start]
    : bounds(period, offset + 1, now);
  const previous = period === 'all' && !interval ? null : totals(inRange(priorStart, priorEnd));
  const change = !running && previous?.measured && summary.measured
    ? (summary.measured - previous.measured) / previous.measured * 100 : null;
  const chart = new Map<string, { label: string; rows: CompletedTrip[] }>();
  if (period !== 'all') {
    const days = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
    const count = period === 'week' ? 7 : period === 'month' ? Math.ceil(days / 7) : 12;
    for (let i = 0; i < count; i++) {
      const date = new Date(start);
      if (period === 'week') date.setDate(start.getDate() + i);
      if (period === 'year') date.setMonth(i);
      const key = period === 'week' ? dayKey(date) : String(i);
      const label = period === 'week' ? weekdayLabel.format(date) : period === 'year' ? monthLabel.format(date)
        : `${i * 7 + 1}–${Math.min(i * 7 + 7, days)}`;
      chart.set(key, { label, rows: [] });
    }
  }
  for (const trip of current.sort((a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt))) {
    const d = new Date(trip.completedAt);
    const key = interval ? monthDateLabel.format(d) : period === 'all' ? String(d.getFullYear()) : period === 'year'
      ? String(d.getMonth()) : period === 'month' ? String(Math.floor((d.getDate() - 1) / 7)) : dayKey(d);
    const bucket = chart.get(key) ?? { label: key, rows: [] };
    bucket.rows.push(trip);
    chart.set(key, bucket);
  }
  return {
    summary, previous, change, running,
    start, end, currentTrips: current,
    label: period === 'all' && !interval ? 'Histórico completo' : `${dateLabel.format(start)} – ${dateLabel.format(new Date(+end - 1))}`,
    chart: [...chart.entries()].map(([key, bucket]) => ({ key, label: bucket.label, ...totals(bucket.rows) })),
  };
}
const monthDateLabel = new Intl.DateTimeFormat('es-PE', { month: 'short', year: 'numeric' });
