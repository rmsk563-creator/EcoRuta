import { Preferences } from '@capacitor/preferences';
import { localNavigation } from './localNavigation';

vi.unmock('@capacitor/preferences');

it('restores a checkpoint through the actual Capacitor web Preferences implementation', async () => {
  const key = 'ecoruta.navigation.session.v1';
  const saved = {
    id: 'local-checkpoint-test', status: 'active', startedAt: 1000, updatedAt: 5000,
    finishedAt: null, activeMs: 4000, gpsDistanceMeters: 12, routePositionMeters: 12,
    route: {
      mode: 'walk', distanceMeters: 110, durationSeconds: 80,
      geometry: { type: 'LineString', coordinates: [[-77.03, -12.12], [-77.03, -12.119]] },
    },
  };
  await Preferences.set({ key, value: JSON.stringify(saved) });
  try {
    expect((await localNavigation.read())?.session).toMatchObject({
      id: saved.id, status: 'paused', activeMs: 4000, gpsDistanceMeters: 12,
    });
    const { value } = await Preferences.get({ key });
    expect(JSON.parse(value!)).toMatchObject({ status: 'paused', updatedAt: 5000 });
  } finally {
    await Preferences.remove({ key });
  }
});
