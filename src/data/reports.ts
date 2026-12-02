import { calculateImpact, type ImpactMode, type ImpactPeriod } from './impact';
import { calculateAchievements, type AchievementData } from './achievements';
import { goalProgress, type GoalData } from './goals';
import type { CompletedTrip } from './types';
import { tracePaths } from './gpsActivity';
import { CAR_CO2_KG_PER_KM, eligibleCarMeters } from './statistics';

export const metricNames = {
  distance: 'Distancia GPS', time: 'Tiempo activo', trips: 'Recorridos', days: 'Días activos',
  co2: 'CO₂ evitado estimado', speed: 'Velocidad media', walk: 'Caminata', bike: 'Bicicleta',
};
export type Metric = keyof typeof metricNames;
export const defaultMetrics: Metric[] = ['distance', 'time', 'trips', 'days', 'co2'];
export const methodology = 'Estimación: kilómetros GPS fiables × 0,2 kg de CO₂/km, solo en recorridos que sustituyeron un viaje en automóvil según tu confirmación.';
const fmt = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 });
export const formatKm = (meters: number) => `${fmt.format(meters / 1000)} km`;
export const formatMinutes = (seconds: number) => `${fmt.format(seconds / 60)} min`;
const co2Label = (kg: number | null) => kg === null ? 'Sin estimación' : `${new Intl.NumberFormat('es-PE', { maximumFractionDigits: 3 }).format(kg)} kg`;

export function localInterval(from: string, through: string) {
  function parse(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [year, month, day] = value.split('-').map(Number);
    const time = new Date(year, month - 1, day);
    return time.getFullYear() === year && time.getMonth() === month - 1 && time.getDate() === day ? time : null;
  }
  const start = parse(from), last = parse(through);
  if (!start || !last || start > last) return undefined;
  const end = new Date(last);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

export type ReportOptions = {
  period: ImpactPeriod | 'custom'; mode: ImpactMode; offset: number;
  interval?: ReturnType<typeof localInterval>;
  periodVisible: boolean; generatedDate: boolean; metrics: Metric[];
  graphs: boolean; goals: boolean; badges: boolean; streaks: boolean;
};
export type ExportMetric = { label: string; value: string };
export type ReportDocument = {
  title: string; label?: string; generated?: string; partial: boolean;
  metrics: ExportMetric[]; comparison?: string; chart: { label?: string; value: number }[];
  modes: { label: string; value: number }[]; goals: string[]; badges: string[]; streak?: string; count: number;
};

export function createReport(trips: CompletedTrip[], goals: GoalData, achievements: AchievementData, options: ReportOptions, now = new Date()): ReportDocument {
  if (options.period === 'custom' && !options.interval) throw new Error('Selecciona un intervalo válido.');
  const model = calculateImpact(trips, options.period === 'custom' ? 'all' : options.period, options.offset, options.mode, now, options.interval);
  const measured = model.summary.trips > model.summary.legacy;
  const values: Record<Metric, string> = {
    distance: measured ? formatKm(model.summary.measured) : 'Sin medición',
    time: measured ? formatMinutes(model.summary.seconds) : 'Sin medición',
    trips: String(model.summary.trips), days: String(model.summary.days), co2: co2Label(model.summary.co2),
    speed: model.summary.speed === null ? 'Sin medición' : `${fmt.format(model.summary.speed)} km/h`,
    walk: measured ? formatKm(model.summary.walk) : 'Sin medición', bike: measured ? formatKm(model.summary.bicycle) : 'Sin medición',
  };
  const prior = model.previous;
  const progress = options.goals && options.period !== 'custom' && options.period !== 'all'
    ? goalProgress(goals, model.currentTrips, options.period, now, options.offset).goals.filter(goal => options.mode === 'all' || goal.mode === options.mode)
    : [];
  const log = options.badges ? calculateAchievements(trips, achievements, now).badges.filter(badge => badge.date &&
    new Date(badge.date) >= model.start && new Date(badge.date) < model.end) : [];
  const streak = options.streaks ? calculateAchievements(model.currentTrips, undefined, new Date(Math.min(+model.end - 1, +now))) : null;
  return {
    title: 'Mi informe EcoRuta', label: options.periodVisible ? model.label : undefined,
    generated: options.generatedDate ? now.toLocaleDateString('es-PE') : undefined, partial: model.running,
    metrics: options.metrics.map(key => ({ label: metricNames[key], value: values[key] })),
    comparison: prior ? `Periodo anterior: ${prior.measured ? formatKm(prior.measured) : 'sin distancia GPS'}.${model.change !== null ? ` Variación: ${fmt.format(model.change)} %.` : ''}` : undefined,
    chart: options.graphs && measured ? model.chart.map((point, index) => ({
      label: options.periodVisible ? point.label : String(index + 1), value: point.measured,
    })) : [],
    modes: options.graphs && measured ? [{ label: 'Caminata', value: model.summary.walk }, { label: 'Bicicleta', value: model.summary.bicycle }] : [],
    goals: progress.map(item => `${{ distance: 'Distancia', time: 'Tiempo activo', days: 'Constancia' }[item.kind]}: ${fmt.format(item.actual)} / ${fmt.format(item.target)} ${{ distance: 'km', time: 'min', days: 'días' }[item.kind]} · ${fmt.format(item.percent)} %`),
    badges: log.map(badge => badge.name),
    streak: streak?.days.size ? `${streak.days.size} días GPS válidos; ${streak.best} días en la mejor racha del periodo.` : undefined,
    count: model.summary.trips,
  };
}

export const cardTypes = ['impact', 'trip', 'level', 'badge', 'goal'] as const;
export type CardType = typeof cardTypes[number];
export type CardModel = { title: string; lead: string; subtitle?: string; metrics: ExportMetric[];
  emblem?: { index: number; level?: boolean }; paths?: number[][][]; note?: string };

export function tripCard(trip: CompletedTrip, includeTrace = false, includeImpact = false, includeDate = false): CardModel {
  const gps = trip.provider === 'gps';
  const eligible = Math.min(trip.distanceMeters, eligibleCarMeters(trip));
  return {
    title: 'Mi recorrido', lead: gps ? formatKm(trip.distanceMeters) : 'Sin medición GPS',
    subtitle: `${trip.mode === 'walk' ? 'Caminata' : 'Bicicleta'}${includeDate ? ` · ${new Date(trip.completedAt).toLocaleDateString('es-PE')}` : ''}`,
    metrics: [
      ...(gps ? [{ label: 'Tiempo activo', value: formatMinutes(trip.durationSeconds) }] : []),
      ...(includeImpact ? [{ label: metricNames.co2, value: co2Label(eligible > 0 ? eligible / 1000 * CAR_CO2_KG_PER_KM : null) }] : []),
    ],
    note: includeImpact ? methodology : undefined,
    paths: includeTrace && gps ? tracePaths(trip.gps?.trace ?? [], 780, 210) : undefined,
  };
}
