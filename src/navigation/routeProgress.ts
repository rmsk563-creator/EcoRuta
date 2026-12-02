import type { Coordinates, RouteGeometry } from '../services/geoapify/types';

const METERS_PER_DEGREE = 111_195;

export function validCoordinates(point: Coordinates) {
  return Number.isFinite(point.latitude) && Math.abs(point.latitude) <= 90
    && Number.isFinite(point.longitude) && Math.abs(point.longitude) <= 180;
}

function offset(from: Coordinates, to: Coordinates) {
  return {
    x: (to.longitude - from.longitude) * METERS_PER_DEGREE
      * Math.cos((from.latitude + to.latitude) * Math.PI / 360),
    y: (to.latitude - from.latitude) * METERS_PER_DEGREE,
  };
}

export function distanceBetween(from: Coordinates, to: Coordinates) {
  const { x, y } = offset(from, to);
  return Math.hypot(x, y);
}

export function prepareRoute(geometry: RouteGeometry) {
  const lines = geometry.type === 'LineString'
    ? [geometry.coordinates as number[][]]
    : geometry.coordinates as number[][][];
  let length = 0;
  const segments = lines.flatMap((line) => {
    const points = line.map(([longitude, latitude]) => ({ longitude, latitude }));
    if (!points.every(validCoordinates)) throw new Error('La geometría de la ruta no es válida.');
    return points.slice(1).flatMap((end, index) => {
      const start = points[index];
      const meters = distanceBetween(start, end);
      if (!meters) return [];
      const segment = { start, end, meters, accumulated: length };
      length += meters;
      return [segment];
    });
  });
  if (!length) throw new Error('La ruta necesita una geometría con distancia.');
  return { length, segments };
}

export function projectPosition(
  route: ReturnType<typeof prepareRoute>,
  point: Coordinates,
  previous: number | null,
  maxAdvance: number,
) {
  let nearest = { distance: Infinity, along: 0, score: Infinity };
  let deviation = Infinity;
  for (const segment of route.segments) {
    const vector = offset(segment.start, segment.end);
    const fix = offset(segment.start, point);
    const fraction = Math.max(0, Math.min(1,
      (vector.x * fix.x + vector.y * fix.y) / segment.meters ** 2));
    const along = segment.accumulated + fraction * segment.meters;
    const distance = Math.hypot(fix.x - fraction * vector.x, fix.y - fraction * vector.y);
    deviation = Math.min(deviation, distance);
    if (previous !== null && (along < previous - 50 || along > previous + maxAdvance)) continue;
    // Prefer the current branch at crossings where distances are nearly equal.
    const score = distance + Math.abs(along - (previous ?? 0)) * 0.02;
    if (score < nearest.score) nearest = { distance, along, score };
  }
  return { ...nearest, deviation };
}
