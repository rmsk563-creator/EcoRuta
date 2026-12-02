import type { RouteResult } from '../services/geoapify/types';
import { prepareRoute, projectPosition } from './routeProgress';

export function routeChoiceKey(route: RouteResult) {
  return `${route.mode}:${route.optimization ?? 'balanced'}`;
}

export function isDistinctRoute(reference: RouteResult, candidate: RouteResult) {
  if (reference.mode !== candidate.mode) return false;
  const original = prepareRoute(reference.geometry);
  const alternative = prepareRoute(candidate.geometry);
  // Sample by distance, so the provider's vertex density cannot bias overlap.
  return [[original, alternative], [alternative, original]].some(([path, other]) => {
    const count = Math.min(64, Math.max(12, Math.ceil(path.length / 30)));
    let different = 0;
    let segmentIndex = 0;
    for (let i = 0; i < count; i++) {
      const along = path.length * (i + 0.5) / count;
      let segment = path.segments[segmentIndex];
      while (along > segment.accumulated + segment.meters && segmentIndex + 1 < path.segments.length) {
        segment = path.segments[++segmentIndex];
      }
      const fraction = (along - segment.accumulated) / segment.meters;
      const point = {
        latitude: segment.start.latitude + (segment.end.latitude - segment.start.latitude) * fraction,
        longitude: segment.start.longitude + (segment.end.longitude - segment.start.longitude) * fraction,
      };
      if (projectPosition(other, point, null, Infinity).deviation >= 25) different++;
    }
    return different >= 2 && different * path.length / count >= Math.max(60, path.length * 0.08);
  });
}
