import { readSavedPlaces, updateSavedPlaces } from './savedPlaces';
import { createFavoritePlace } from './factories';
import { IndexedDbEcoRutaRepository } from './indexedDbRepository';
import { sharePublicPlace } from '../services/platform/sharePlace';

const place = { id: 'park', label: 'Parque público', detail: 'Lima', coordinates: { latitude: -12.1, longitude: -77.04 }, categories: ['leisure.park'] };

it('adds collections, recent and frequent data without migrating or deleting existing favorite rows', async () => {
  const name = crypto.randomUUID();
  const first = new IndexedDbEcoRutaRepository(name);
  const favorite = createFavoritePlace(place);
  await first.putFavorite(favorite);
  await first.close();
  await Promise.all([
    updateSavedPlaces((data) => ({ ...data, collections: [{ id: 'one', name: 'Parques', favoriteIds: [favorite.id] }] })),
    updateSavedPlaces((data) => ({ ...data, recent: ['parque'], frequent: { Casa: { label: 'Privado', detail: '', latitude: -12.1, longitude: -77.1 } } })),
  ]);
  expect(await readSavedPlaces()).toMatchObject({ collections: [{ favoriteIds: [favorite.id] }], recent: ['parque'], frequent: { Casa: { label: 'Privado' } } });
  await updateSavedPlaces((data) => ({ ...data, collections: data.collections.map((item) => ({ ...item, name: 'Paseos' })) }));
  expect((await readSavedPlaces()).collections[0].name).toBe('Paseos');
  await updateSavedPlaces((data) => ({ ...data, collections: [], frequent: {} }));
  const reopened = new IndexedDbEcoRutaRepository(name);
  expect(await reopened.listFavorites()).toEqual([favorite]);
  expect((await readSavedPlaces()).frequent).toEqual({});
  await reopened.close();
});

it('shares only the public destination and a valid map link on web', async () => {
  const share = vi.fn(async () => undefined);
  Object.defineProperty(navigator, 'share', { configurable: true, value: share });
  try {
    await sharePublicPlace(place, 'Área verde');
    const payload = share.mock.calls as unknown as [{ title: string; text: string; url: string }][];
    expect(payload[0][0]).toMatchObject({ title: 'Parque público', text: 'Parque público\nÁrea verde\nLima' });
    expect(new URL(payload[0][0].url).hostname).toBe('www.openstreetmap.org');
  } finally {
    Reflect.deleteProperty(navigator, 'share');
  }
});
