import type { Coordinates, RouteMode } from '../services/geoapify/types';
import { distanceBetween } from './routeProgress';

export interface CameraPose {
  position: Coordinates;
  heading: number | null;
}

export function angleDelta(from: number, to: number) {
  return ((to - from + 540) % 360) - 180;
}

export function interpolatePose(from: CameraPose, to: CameraPose, progress: number): CameraPose {
  return {
    position: {
      latitude: from.position.latitude + (to.position.latitude - from.position.latitude) * progress,
      longitude: from.position.longitude + (to.position.longitude - from.position.longitude) * progress,
    },
    heading: from.heading === null || to.heading === null
      ? to.heading : from.heading + angleDelta(from.heading, to.heading) * progress,
  };
}

export function navigationPose(previous: CameraPose | null, position: Coordinates, heading: number | null): CameraPose {
  if (!previous) return { position, heading };
  const distance = distanceBetween(previous.position, position);
  if (distance > 65) return { position, heading };
  const stableHeading = previous.heading !== null && heading !== null && Math.abs(angleDelta(previous.heading, heading)) < 8
    ? previous.heading : heading;
  return { position: distance < 3 ? previous.position : position, heading: stableHeading };
}

export function navigationZoom(mode: RouteMode, speed: number | null, nextMeters: number | null, previous: number | null) {
  const bicycle = mode === 'bicycle';
  const near = bicycle ? 65 : 35;
  if (nextMeters !== null && nextMeters <= near + (previous === 17.75 ? 20 : 0)) return 17.75;
  if (bicycle) return (speed ?? 0) >= (previous === 16 ? 3.5 : 4.5) ? 16 : 16.75;
  return (speed ?? 0) >= (previous === 16.75 ? 1.6 : 2) ? 16.75 : 17.25;
}
