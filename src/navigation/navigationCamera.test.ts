import { angleDelta, interpolatePose, navigationPose, navigationZoom } from './navigationCamera';

const position = { latitude: -12.12, longitude: -77.03 };

it('takes the short arc across north and interpolates without extrapolating', () => {
  const to = { latitude: -12.1197, longitude: -77.03 };
  expect(angleDelta(359, 1)).toBe(2);
  expect(angleDelta(1, 359)).toBe(-2);
  const pose = interpolatePose({ position, heading: 359 }, { position: to, heading: 1 }, 0.5);
  expect(pose.position.latitude).toBeCloseTo(-12.11985);
  expect(pose.heading).toBe(360);
});

it('filters meter-scale jitter and returns a dot when heading becomes unreliable', () => {
  const last = { position, heading: 10 };
  const noisy = { ...position, latitude: -12.11999 };
  expect(navigationPose(last, noisy, 14)).toEqual(last);
  expect(navigationPose(last, noisy, null)).toEqual({ position, heading: null });
  const jumped = { ...position, latitude: -12.119 };
  expect(navigationPose(last, jumped, 14)).toEqual({ position: jumped, heading: 14 });
});

it('zooms for turns differently on a bicycle and walking and avoids toggling near thresholds', () => {
  expect(navigationZoom('walk', 1, 55, null)).toBe(17.25);
  expect(navigationZoom('bicycle', 4, 55, null)).toBe(17.75);
  expect(navigationZoom('walk', 2.1, null, null)).toBe(16.75);
  expect(navigationZoom('bicycle', 5, null, null)).toBe(16);
  expect(navigationZoom('bicycle', 4, null, 16)).toBe(16);
  expect(navigationZoom('walk', 1, 50, 17.75)).toBe(17.75);
  expect(navigationZoom('walk', 1, 56, 17.75)).toBe(17.25);
});
