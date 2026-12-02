import { Preferences } from '@capacitor/preferences';
import { useEffect, useState } from 'react';
import type { StoredPlace } from './types';

export const frequentNames = ['Casa', 'Trabajo', 'Universidad'] as const;
export type FrequentName = typeof frequentNames[number];
export interface PlaceCollection { id: string; name: string; favoriteIds: string[] }
export type SavedPlaces = { collections: PlaceCollection[]; frequent: Partial<Record<FrequentName, StoredPlace>>; recent: string[] };
const empty: SavedPlaces = { collections: [], frequent: {}, recent: [] };
const key = 'ecoruta.saved-places.v1';
const event = 'ecoruta:saved-places';
let writes = Promise.resolve();

export async function readSavedPlaces(): Promise<SavedPlaces> {
  const { value } = await Preferences.get({ key });
  if (!value) return empty;
  const result = JSON.parse(value) as SavedPlaces;
  if (!Array.isArray(result.collections) || !Array.isArray(result.recent) || !result.frequent) throw new Error('Datos de lugares inválidos.');
  return result;
}

export function updateSavedPlaces(change: (current: SavedPlaces) => SavedPlaces) {
  const pending = writes.then(async () => {
    await Preferences.set({ key, value: JSON.stringify(change(await readSavedPlaces())) });
    window.dispatchEvent(new Event(event));
  });
  writes = pending.catch(() => undefined);
  return pending;
}

export function useSavedPlaces(enabled = true) {
  const [data, setData] = useState(empty);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    let revision = 0;
    const read = () => {
      const request = ++revision;
      void readSavedPlaces().then((value) => {
        if (alive && request === revision) { setData(value); setError(''); setReady(true); }
      }).catch(() => { if (alive) setError('No se pudieron leer los lugares personales.'); });
    };
    read();
    window.addEventListener(event, read);
    return () => { alive = false; window.removeEventListener(event, read); };
  }, [enabled]);
  return { ...data, error, ready };
}
