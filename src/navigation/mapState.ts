import type { EndpointRole, RouteMode, RouteResult } from '../services/geoapify/types';
import type { Favorite, StoredPlace } from '../data/types';

export interface MapNavigationState {
  origin?: StoredPlace;
  destination?: StoredPlace;
  preferredMode?: RouteMode;
  alternatives?: RouteResult[];
  showCycling?: true;
  stationAccess?: true;
  mobilityPlan?: true;
  source?: 'favorite' | 'history';
}

export function favoriteToMapNavigationState(favorite: Favorite): MapNavigationState {
  return favorite.kind === 'place'
    ? { destination: favorite.place, source: 'favorite' }
    : { origin: favorite.origin, destination: favorite.destination, preferredMode: favorite.mode, source: 'favorite' };
}

export function getNavigationActiveEndpoint(state: MapNavigationState): EndpointRole {
  return state.destination && !state.origin ? 'origin' : 'destination';
}

function isLine(value: unknown) {
  return Array.isArray(value) && value.length >= 2 && value.every(point => Array.isArray(point) && point.length >= 2 &&
    Number.isFinite(point[0]) && Math.abs(point[0]) <= 180 && Number.isFinite(point[1]) && Math.abs(point[1]) <= 90);
}

export function isMapNavigationState(value: unknown): value is MapNavigationState {
  if (typeof value !== 'object' || value === null) return false;
  const state = value as Record<string, unknown>;
  const isStoredPlace = (place: unknown) => {
    if (typeof place !== 'object' || place === null) return false;
    const candidate = place as Record<string, unknown>;
    return typeof candidate.label === 'string'
      && typeof candidate.detail === 'string'
      && typeof candidate.latitude === 'number'
      && Number.isFinite(candidate.latitude)
      && typeof candidate.longitude === 'number'
      && Number.isFinite(candidate.longitude);
  };
  if ('origin' in state && state.origin !== undefined && !isStoredPlace(state.origin)) return false;
  if ('destination' in state && state.destination !== undefined && !isStoredPlace(state.destination)) return false;
  if (state.mobilityPlan !== undefined && state.mobilityPlan !== true) return false;
  if (state.stationAccess !== undefined && (state.stationAccess !== true || !isStoredPlace(state.destination))) return false;
  if (state.showCycling !== undefined && state.showCycling !== true) return false;
  if (!isStoredPlace(state.origin) && !isStoredPlace(state.destination) && state.showCycling !== true && state.mobilityPlan !== true) return false;
  if (state.alternatives !== undefined) {
    if (!isStoredPlace(state.origin) || !isStoredPlace(state.destination) || !Array.isArray(state.alternatives) ||
      state.alternatives.length > 2 || !state.alternatives.every(route =>
        route && (route.mode === 'walk' || route.mode === 'bicycle') &&
        Number.isFinite(route.distanceMeters) && route.distanceMeters > 0 &&
        Number.isFinite(route.durationSeconds) && route.durationSeconds > 0 &&
        (route.geometry?.type === 'LineString'
          ? isLine(route.geometry.coordinates)
          : route.geometry?.type === 'MultiLineString' && Array.isArray(route.geometry.coordinates) &&
            route.geometry.coordinates.length > 0 && route.geometry.coordinates.every(isLine)))) return false;
  }
  if ('preferredMode' in state && state.preferredMode !== undefined && state.preferredMode !== 'walk' && state.preferredMode !== 'bicycle') return false;
  if ('source' in state && state.source !== undefined && state.source !== 'favorite' && state.source !== 'history') return false;
  return true;
}

