import { movingHeading } from './foregroundGps';

it('shows direction only with a valid heading, movement and good accuracy', () => {
  const fix = { latitude: -12.12, longitude: -77.03, timestamp: 1000, accuracy: 8, speed: 2, heading: 0 };
  expect(movingHeading(fix)).toBe(0);
  for (const change of [{ speed: 0 }, { speed: undefined }, { heading: undefined }, { heading: -1 },
    { heading: 360 }, { heading: NaN }, { accuracy: 30 }]) {
    expect(movingHeading({ ...fix, ...change })).toBeNull();
  }
  expect(movingHeading(null)).toBeNull();
});
