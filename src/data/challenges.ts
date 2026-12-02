import { calculateImpact } from './impact';
import type { CompletedTrip } from './types';

export function weeklyChallenges(trips: CompletedTrip[], now = new Date()) {
  const weekly = calculateImpact(trips.filter(trip => trip.provider === 'gps'), 'week', 0, 'all', now);
  return [
    { label: 'Camina 3 km', progress: weekly.summary.walk / 1000, goal: 3 },
    { label: 'Pedalea 8 km', progress: weekly.summary.bicycle / 1000, goal: 8 },
  ];
}
