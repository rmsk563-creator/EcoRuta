import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import type { ExplorePlace } from '../geoapify/types';

export async function sharePublicPlace(place: ExplorePlace, category: string) {
  const url = new URL('https://www.openstreetmap.org/');
  url.searchParams.set('mlat', String(place.coordinates.latitude));
  url.searchParams.set('mlon', String(place.coordinates.longitude));
  url.hash = `map=17/${place.coordinates.latitude}/${place.coordinates.longitude}`;
  const payload = { title: place.label, text: [place.label, category, place.detail].filter(Boolean).join('\n'), url: url.href };
  if (Capacitor.isNativePlatform()) await Share.share(payload);
  else if (navigator.share) await navigator.share(payload);
  else await navigator.clipboard.writeText(`${payload.text}\n${payload.url}`);
}
