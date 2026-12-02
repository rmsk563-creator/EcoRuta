import { eligibleCarMeters, CAR_CO2_KG_PER_KM } from '../../data/statistics';
import { tracePaths } from '../../data/gpsActivity';
import type { CompletedTrip } from '../../data/types';
import { formatDistance, formatMeasuredDuration } from '../../utils/format';

export function activityCardData(trip: CompletedTrip, includeTrace: boolean, includeImpact: boolean) {
  const co2 = includeImpact ? eligibleCarMeters(trip) * CAR_CO2_KG_PER_KM / 1000 : 0;
  return {
    mode: trip.mode === 'walk' ? 'A pie' : 'En bicicleta',
    distance: formatDistance(trip.distanceMeters),
    time: formatMeasuredDuration(trip.durationSeconds),
    impact: co2 ? `${co2.toLocaleString('es-PE', { maximumFractionDigits: 3 })} kg de CO₂ estimados` : '',
    paths: includeTrace ? tracePaths(trip.gps?.trace ?? [], 510, 180) : [],
  };
}

export async function shareActivity(trip: CompletedTrip, includeTrace: boolean, includeImpact: boolean) {
  const [{ renderCard }, { tripCard }, { shareExport }] = await Promise.all([
    import('../exports/cards'), import('../../data/reports'), import('./shareExport'),
  ]);
  const blob = await renderCard(tripCard(trip, includeTrace, includeImpact), 'portrait', 'eco');
  await shareExport(blob, 'ecoruta-actividad.png');
}
