import { Preferences } from '@capacitor/preferences';
import { NavigationEngine, type NavigationSession } from './navigationEngine';

const KEY = 'ecoruta.navigation.session.v1';

function decode(value: string): NavigationSession {
  const data = JSON.parse(value) as NavigationSession | null;
  if (!data || typeof data.id !== 'string' || !data.id
    || !['active', 'paused', 'finished'].includes(data.status)
    || ![data.startedAt, data.updatedAt, data.activeMs, data.gpsDistanceMeters,
      data.route?.distanceMeters, data.route?.durationSeconds]
      .every((number) => Number.isFinite(number) && number >= 0)
    || !['walk', 'bicycle'].includes(data.route.mode)
    || !['LineString', 'MultiLineString'].includes(data.route.geometry?.type)
    || data.updatedAt < data.startedAt
    || (data.routePositionMeters !== null
      && (!Number.isFinite(data.routePositionMeters) || data.routePositionMeters < 0))
    || (data.status === 'finished' ? !Number.isFinite(data.finishedAt) : data.finishedAt !== null)) {
    throw new Error('La sesión de navegación guardada no es válida.');
  }
  return data;
}

// One writer per running app. The checkpoint is separate from history and preferences.
export const localNavigation = new NavigationEngine({
  async load() {
    const { value } = await Preferences.get({ key: KEY });
    return value === null ? null : decode(value);
  },
  async save(session) {
    await Preferences.set({ key: KEY, value: JSON.stringify(session) });
  },
  async clear() {
    await Preferences.remove({ key: KEY });
  },
});
