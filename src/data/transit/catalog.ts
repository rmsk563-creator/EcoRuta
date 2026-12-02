import type { FeatureCollection, Point } from 'geojson';
import { distanceBetween } from '../../navigation/routeProgress';
import type { Coordinates, ExplorePlace } from '../../services/geoapify/types';
import snapshot from './lima.json';
export { default as transitDownloadUrl } from './lima.json?url';

export const transitKinds = { metro: 'Metro', brt: 'Metropolitano', bus: 'Paradero de bus' } as const;
export type TransitKind = keyof typeof transitKinds;
export type TransitStation = ExplorePlace & { kind: TransitKind; osm: string };
export const transitDate = snapshot.timestamp.slice(0, 10);
export const osmCopyright = 'https://www.openstreetmap.org/copyright';

export const transitStations: TransitStation[] = snapshot.stops.map(([osm, label, kind, longitude, latitude]) => ({
  osm: String(osm), label: String(label), kind: kind as TransitKind, id: `transit:${osm}`,
  detail: transitKinds[kind as TransitKind], coordinates: { longitude: Number(longitude), latitude: Number(latitude) },
  categories: [String(kind)],
}));

const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim();
const searchable = transitStations.map(station => ({
  station, text: normalize(`${station.label} ${station.detail} estación`),
}));
export function findTransit(query: string, kind: TransitKind | 'all', nearby: Coordinates | null) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const matches = searchable.filter(({ station, text }) =>
    (kind === 'all' || station.kind === kind) && terms.every(term => text.includes(term)))
    .map(({ station }) => ({ ...station, distanceMeters: nearby ? distanceBetween(nearby, station.coordinates) : undefined }));
  if (nearby) matches.sort((a, b) => a.distanceMeters! - b.distanceMeters!);
  return matches;
}

export const transitGeoJson: FeatureCollection<Point> = {
  type: 'FeatureCollection',
  features: transitStations.map(station => ({
    type: 'Feature', id: station.id,
    geometry: { type: 'Point', coordinates: [station.coordinates.longitude, station.coordinates.latitude] },
    properties: { id: station.id, kind: station.kind },
  })),
};
const stationsById = new Map(transitStations.map(station => [station.id, station]));
export const transitStationById = (id: string) => stationsById.get(id);
