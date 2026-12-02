import { calculateRoute, exploreLimaPlaces } from '../geoapify/client';
import type { ExploreCategory, PlaceSelection, RouteMode } from '../geoapify/types';
import { zones } from '../../weather/model';
import type { DiscoveryDistrict } from './actions';

export const MAX_STOPS = 4;

export async function discover(category: ExploreCategory, district: DiscoveryDistrict, count: number, signal: AbortSignal) {
  const area = zones[district];
  const results = await exploreLimaPlaces(category, { latitude: area.lat, longitude: area.lon }, signal);
  return results.filter((place) => {
    if (district === 'lima') return true;
    return new RegExp(`\\b${district}\\b`, 'i').test(`${place.district ?? ''} ${place.detail}`);
  }).slice(0, count);
}

export async function compareLeg(origin: PlaceSelection, destination: PlaceSelection, signal: AbortSignal) {
  signal.throwIfAborted();
  const modes: RouteMode[] = ['walk', 'bicycle'];
  const results = await Promise.allSettled(modes.map((mode) =>
    calculateRoute(origin.coordinates, destination.coordinates, mode, signal),
  ));
  signal.throwIfAborted();
  if (results.every((result) => result.status === 'rejected')) {
    const failure = results.find((result) => result.status === 'rejected');
    throw failure?.reason;
  }
  return results.map((result, index) => ({
    mode: modes[index]!,
    route: result.status === 'fulfilled' ? result.value : undefined,
    error: result.status === 'rejected' ? result.reason : undefined,
  }));
}

export async function compareItinerary(stops: PlaceSelection[], signal: AbortSignal) {
  if (stops.length < 2 || stops.length > MAX_STOPS || new Set(stops.map(({ id }) => id)).size !== stops.length) {
    throw new Error('Selecciona de dos a cuatro lugares distintos.');
  }
  const legs = [];
  for (let index = 1; index < stops.length; index++) {
    signal.throwIfAborted();
    const origin = stops[index - 1]!;
    const destination = stops[index]!;
    legs.push({ origin, destination, options: await compareLeg(origin, destination, signal) });
  }
  return legs;
}

export type ActionLeg = Awaited<ReturnType<typeof compareItinerary>>[number];
