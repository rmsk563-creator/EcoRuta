export interface Coordinates {
  longitude: number;
  latitude: number;
}

export interface PlaceSelection {
  id: string;
  label: string;
  detail: string;
  coordinates: Coordinates;
}

export interface ExplorePlace extends PlaceSelection {
  categories: string[];
  distanceMeters?: number;
  district?: string;
}

export type ExploreCategory = 'parks' | 'cycling' | 'culture' | 'destinations' | 'food' | 'recreation' | 'services' | 'transport';

export type RouteMode = 'walk' | 'bicycle';

export interface RouteGeometry {
  type: 'LineString' | 'MultiLineString';
  coordinates: number[][] | number[][][];
}

export type RouteOptimization = 'balanced' | 'short';

export interface RouteResult {
  mode: RouteMode;
  distanceMeters: number;
  durationSeconds: number;
  geometry: RouteGeometry;
  maneuvers?: RouteManeuver[];
  optimization?: RouteOptimization;
}

export interface RouteManeuver {
  atMeters: number;
  text: string;
  street?: string;
  type?: string;
}

export type EndpointRole = 'origin' | 'destination';
