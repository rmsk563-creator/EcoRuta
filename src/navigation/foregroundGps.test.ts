import { Geolocation } from '@capacitor/geolocation';
import { movingHeading, watchForegroundGps } from './foregroundGps';

vi.mock('@capacitor/geolocation', () => ({
  Geolocation: { watchPosition: vi.fn(), clearWatch: vi.fn() },
}));

it('shows direction only with a valid heading, movement and good accuracy', () => {
  const fix = { latitude: -12.12, longitude: -77.03, timestamp: 1000, accuracy: 8, speed: 2, heading: 0 };
  expect(movingHeading(fix)).toBe(0);
  for (const change of [{ speed: 0 }, { speed: undefined }, { heading: undefined }, { heading: -1 },
    { heading: 360 }, { heading: NaN }, { accuracy: 30 }]) {
    expect(movingHeading({ ...fix, ...change })).toBeNull();
  }
  expect(movingHeading(null)).toBeNull();
});

it('ignores late fixes and clears the foreground observer only once during concurrent cleanup', async () => {
  let resolveClear!: () => void;
  const clear = new Promise<void>(resolve => { resolveClear = resolve; });
  let notify!: Parameters<typeof Geolocation.watchPosition>[1];
  vi.mocked(Geolocation.watchPosition).mockImplementation(async (_options, callback) => {
    notify = callback;
    return 'web-watch';
  });
  const clearWatch = vi.mocked(Geolocation.clearWatch).mockReturnValue(clear);
  const onFix = vi.fn();
  const onError = vi.fn();
  try {
    const stop = await watchForegroundGps(onFix, onError);
    notify(null, new Error('Antes de detener'));
    expect(onError).toHaveBeenCalledTimes(1);

    const first = stop();
    const second = stop();
    notify(null, new Error('Después de detener'));
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onFix).not.toHaveBeenCalled();
    expect(clearWatch).toHaveBeenCalledTimes(1);
    expect(clearWatch).toHaveBeenCalledWith({ id: 'web-watch' });
    resolveClear();
    await Promise.all([first, second]);
  } finally {
    vi.restoreAllMocks();
  }
});
