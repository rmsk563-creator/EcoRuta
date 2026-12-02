import { includeSavedPlaces, restoreSavedPlaces } from './placeBackup';
import { parseDataExport } from './validation';
import { readSavedPlaces, updateSavedPlaces } from './savedPlaces';
import { createFavoritePlace } from './factories';
import { IndexedDbEcoRutaRepository } from './indexedDbRepository';
import { Preferences } from '@capacitor/preferences';

vi.unmock('@capacitor/preferences');
beforeEach(async () => { await Preferences.remove({ key: 'ecoruta.saved-places.v1' }); });
afterEach(async () => { await Preferences.remove({ key: 'ecoruta.saved-places.v1' }); });

const coordinates = { latitude: -12.1, longitude: -77.03 };
const place = { id: 'p', label: 'Parque', detail: 'Lima', coordinates };
const favorite = createFavoritePlace(place, 'Parque');
const home = { label: 'Dirección privada', detail: 'Dato privado', ...coordinates };
const base = { format: 'ecoruta-local-data', exportVersion: 1, schemaVersion: 2,
  exportedAt: '2026-11-24T15:00:00Z', favorites: [favorite], trips: [] } as const;
const activity = () => ({ ...base, favorites: [...base.favorites], trips: [] });

it('reads legacy backups without changing the current local collections', async () => {
  await updateSavedPlaces((state) => ({ ...state, recent: ['Parque'] }));
  await restoreSavedPlaces(parseDataExport(activity()), []);
  expect((await readSavedPlaces()).recent).toEqual(['Parque']);
});

it('exports new data only from selected groups, including explicit private data opt-in', async () => {
  await updateSavedPlaces(() => ({
    collections: [{ id: 'list', name: 'Paseos', favoriteIds: [favorite.id, 'missing'] }],
    frequent: { Casa: home },
    recent: ['Dirección privada'],
  }));
  const safe = await includeSavedPlaces(activity(), { activity: false, collections: true, frequent: false, recent: false });
  expect(safe.favorites).toEqual([]);
  expect(safe.savedPlaces?.collections?.[0].favoriteIds).toEqual([]);
  expect(JSON.stringify(safe)).not.toContain('privada');
  const full = await includeSavedPlaces(activity(), { activity: true, collections: true, frequent: true, recent: true });
  expect(parseDataExport(JSON.parse(JSON.stringify(full))).savedPlaces).toEqual({
    collections: [{ id: 'list', name: 'Paseos', favoriteIds: [favorite.id] }],
    frequent: { Casa: home },
    recent: ['Dirección privada'],
  });
  expect(() => parseDataExport({ ...full, savedPlaces: { frequent: { Casa: { ...home, latitude: 190 } } } })).toThrow();
});

it('restores repeatably after reopening, remaps duplicate favorite IDs and preserves local frequent addresses', async () => {
  const database = crypto.randomUUID();
  const repository = new IndexedDbEcoRutaRepository(database);
  const local = { ...favorite, id: 'local' };
  await repository.putFavorite(local);
  await updateSavedPlaces(() => ({ collections: [], frequent: { Casa: { ...home, label: 'Casa local' } }, recent: ['parque'] }));
  const backup = parseDataExport({
    ...activity(), savedPlaces: { collections: [{ id: 'paseos', name: 'Paseos', favoriteIds: [favorite.id, favorite.id, 'missing'] }],
      frequent: { Casa: home, Trabajo: home }, recent: ['Parque', 'Museo'] },
  });
  await repository.close();
  const reopened = new IndexedDbEcoRutaRepository(database);
  for (let i = 0; i < 2; i++) {
    expect(await reopened.importData(backup, 'merge')).toMatchObject({ favorites: 0 });
    await restoreSavedPlaces(backup, await reopened.listFavorites());
  }
  expect(await reopened.listFavorites()).toEqual([local]);
  expect(await readSavedPlaces()).toEqual({
    collections: [{ id: 'paseos', name: 'Paseos', favoriteIds: ['local'] }],
    frequent: { Casa: { ...home, label: 'Casa local' }, Trabajo: home },
    recent: ['parque', 'Museo'],
  });
  await reopened.close();
});
