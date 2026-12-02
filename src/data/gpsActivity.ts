import type { NavigationSession } from '../navigation/navigationEngine';
import { toStoredPlace } from './factories';
import type { CompletedTrip } from './types';

export type CarSubstitution = NonNullable<CompletedTrip['gps']>['substitution'];

export function activityFromSession(session: NavigationSession, name: string, notes: string, substitution: CarSubstitution): CompletedTrip | null {
  if (session.status !== 'finished' || session.finishedAt === null || !session.endpoints) return null;
  return {
    id: session.id,
    recordType: 'completed-trip',
    provider: 'gps',
    origin: toStoredPlace(session.endpoints.origin),
    destination: toStoredPlace(session.endpoints.destination),
    mode: session.route.mode,
    distanceMeters: session.gpsDistanceMeters,
    durationSeconds: session.activeMs / 1000,
    completedAt: new Date(session.finishedAt).toISOString(),
    createdAt: new Date(session.finishedAt).toISOString(),
    wouldReplaceCar: substitution === 'yes',
    name: name.trim().slice(0, 120),
    notes: notes.trim().slice(0, 1000),
    gps: {
      startedAt: new Date(session.startedAt).toISOString(),
      totalSeconds: Math.max(session.activeMs, session.finishedAt - session.startedAt) / 1000,
      arrived: session.arrived === true,
      substitution,
      reliableMeters: session.reliableGpsMeters ?? 0,
      trace: session.trace ?? [],
      traceLimited: session.traceLimited === true,
    },
  };
}

// Normalize all observed segments to the same viewport, preserving their gaps.
export function tracePaths(trace: [number, number][][], width = 320, height = 140) {
  const points = trace.flat();
  if (!points.length) return [];
  const longitude = points.map(([x]) => x);
  const latitude = points.map(([, y]) => y);
  const left = Math.min(...longitude);
  const bottom = Math.min(...latitude);
  const dx = Math.max(...longitude) - left;
  const dy = Math.max(...latitude) - bottom;
  const longitudeScale = Math.cos(bottom * Math.PI / 180);
  const scale = Math.min((width - 24) / (dx * longitudeScale || 1e-9), (height - 24) / (dy || 1e-9));
  return trace.map((line) => line.map(([x, y]): [number, number] => [
    (width - dx * longitudeScale * scale) / 2 + (x - left) * longitudeScale * scale,
    (height + dy * scale) / 2 - (y - bottom) * scale,
  ]));
}
