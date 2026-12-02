import type { RouteResult } from '../services/geoapify/types';
import { isDistinctRoute, routeChoiceKey } from './routeAlternatives';

const main: RouteResult = {
  mode: 'bicycle', distanceMeters: 540, durationSeconds: 140,
  geometry: { type: 'LineString', coordinates: [[-77.03, -12.12], [-77.025, -12.12]] },
};

it('keeps a genuinely different route of the same mode and gives both stable choices', () => {
  const alternative: RouteResult = { ...main, optimization: 'short',
    geometry: { type: 'LineString', coordinates: [[-77.03, -12.12], [-77.029, -12.119], [-77.026, -12.119], [-77.025, -12.12]] } };
  expect(isDistinctRoute(main, alternative)).toBe(true);
  expect(isDistinctRoute(main, { ...alternative, mode: 'walk' })).toBe(false);
  expect(routeChoiceKey(main)).toBe('bicycle:balanced');
  expect(routeChoiceKey(alternative)).toBe('bicycle:short');
});

it('rejects the same path with a different vertex density or small positional noise', () => {
  const resampled: RouteResult = { ...main, optimization: 'short',
    geometry: { type: 'LineString', coordinates: [[-77.03, -12.12], [-77.028, -12.12005], [-77.025, -12.12]] } };
  expect(isDistinctRoute(main, main)).toBe(false);
  expect(isDistinctRoute(main, resampled)).toBe(false);
});
