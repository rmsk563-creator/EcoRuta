import { readSavedPlaces, updateSavedPlaces, type SavedPlaces } from './savedPlaces';
import type { EcoRutaDataExport, Favorite } from './types';

export type BackupOptions = { activity: boolean; collections: boolean; frequent: boolean; recent: boolean; goals?: boolean; achievements?: boolean };

export async function includeSavedPlaces(base: EcoRutaDataExport, options: BackupOptions) {
  const metadata = options.collections || options.frequent || options.recent ? await readSavedPlaces() : null;
  const favorites = options.activity ? base.favorites : [];
  const favoriteIds = new Set(favorites.map(({ id }) => id));
  const { goals, achievements, ...copy } = base;
  return {
    ...copy, favorites, trips: options.activity ? base.trips : [],
    ...(options.goals && goals ? { goals } : {}),
    ...(options.achievements && achievements ? { achievements } : {}),
    ...(metadata ? { savedPlaces: {
      ...(options.collections ? { collections: metadata.collections.map((collection) => ({
        ...collection, favoriteIds: collection.favoriteIds.filter((id) => favoriteIds.has(id)),
      })) } : {}),
      ...(options.frequent ? { frequent: metadata.frequent } : {}),
      ...(options.recent ? { recent: metadata.recent } : {}),
    } } : {}),
  } satisfies EcoRutaDataExport;
}

const normalized = (text: string) => text.trim().normalize('NFC').toLocaleLowerCase('es-PE');

export function mergeSavedPlaces(current: SavedPlaces, imported: EcoRutaDataExport, favorites: Favorite[]): SavedPlaces {
  const metadata = imported.savedPlaces;
  if (!metadata) return current;
  const byId = new Map(favorites.map((item) => [item.id, item]));
  const byPlace = new Map(favorites.map((item) => [item.dedupeKey, item.id]));
  const importedIds = new Map(imported.favorites.map((item) => [item.id, byPlace.get(item.dedupeKey)]));
  const collections = [...current.collections];
  for (const incoming of metadata.collections ?? []) {
    const members = incoming.favoriteIds.flatMap((id) => {
      const matched = importedIds.get(id);
      return matched && byId.get(matched)?.kind === 'place' ? [matched] : [];
    });
    const match = collections.findIndex((item) => item.id === incoming.id || normalized(item.name) === normalized(incoming.name));
    if (match < 0) collections.push({ ...incoming, favoriteIds: [...new Set(members)] });
    else {
      const existing = collections[match];
      collections[match] = { ...existing, favoriteIds: [...new Set([...existing.favoriteIds, ...members])] };
    }
  }
  const seen = new Set<string>();
  const recent = [...current.recent, ...(metadata.recent ?? [])].filter((term) => {
    const key = normalized(term);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 8);
  return { collections, frequent: { ...metadata.frequent, ...current.frequent }, recent };
}

export async function restoreSavedPlaces(imported: EcoRutaDataExport, favorites: Favorite[]) {
  if (imported.savedPlaces) await updateSavedPlaces((current) => mergeSavedPlaces(current, imported, favorites));
}
