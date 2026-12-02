import { findTransit, transitDate, transitGeoJson, transitKinds, transitStations } from './catalog';
import { isMapNavigationState } from '../../navigation/mapState';

it('ships a dated, unique Lima and Callao extract containing only supported transport types', () => {
  expect(transitDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(new Set(transitStations.map(station => station.id)).size).toBe(transitStations.length);
  expect(new Set(transitStations.map(station => station.kind))).toEqual(new Set(Object.keys(transitKinds)));
  for (const { coordinates, osm, label } of transitStations) {
    expect(osm).toMatch(/^(node|way)\/\d+$/);
    expect(label.trim()).not.toBe('');
    expect(coordinates.latitude).toBeGreaterThanOrEqual(-12.29);
    expect(coordinates.latitude).toBeLessThanOrEqual(-11.84);
    expect(coordinates.longitude).toBeGreaterThanOrEqual(-77.16);
    expect(coordinates.longitude).toBeLessThanOrEqual(-76.87);
  }
  expect(transitGeoJson.features).toHaveLength(transitStations.length);
});

it('normalizes station names, filters by type and orders by straight-line distance', () => {
  expect(findTransit('bahía inexistente', 'metro', null)).toEqual([]);
  const [first] = findTransit('bayovar', 'metro', null);
  expect(first?.label).toMatch(/bayóvar/i);
  expect(findTransit('bayovar', 'bus', null).every(station => station.kind === 'bus')).toBe(true);
  const nearby = findTransit('', 'all', first.coordinates);
  expect(nearby[0].distanceMeters).toBe(0);
  expect(nearby[0].id).toBe(first.id);
  expect(nearby.at(-1)!.distanceMeters).toBeGreaterThan(0);
});

it('requires a destination for a walking handoff to the planner', () => {
  expect(isMapNavigationState({ stationAccess: true })).toBe(false);
  expect(isMapNavigationState({ stationAccess: true, preferredMode: 'walk', destination: {
    label: 'Bayóvar', detail: 'Metro', longitude: -77, latitude: -12,
  } })).toBe(true);
});
