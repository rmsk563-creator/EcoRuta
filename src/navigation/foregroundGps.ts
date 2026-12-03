import { Geolocation } from '@capacitor/geolocation';
import type { GpsFix } from './navigationEngine';

export type ForegroundFix = GpsFix & { heading?: number; speed?: number };

export function movingHeading(fix: ForegroundFix | null): number | null {
  const { heading, speed, accuracy } = fix ?? {};
  return typeof heading === 'number' && heading >= 0 && heading < 360
    && typeof speed === 'number' && Number.isFinite(speed) && speed >= 1
    && typeof accuracy === 'number' && accuracy > 0 && accuracy <= 20 ? heading : null;
}

// The caller owns permission prompts and must stop tracking when leaving the foreground.
export async function watchForegroundGps(
  onFix: (fix: ForegroundFix) => void,
  onError: (error: unknown) => void,
): Promise<() => Promise<void>> {
  let stopped = false;
  const id = await Geolocation.watchPosition({
    enableHighAccuracy: true,
    maximumAge: 0,
    timeout: 15_000,
  }, (position, error) => {
    if (stopped) return;
    if (error || !position) {
      onError(error ?? new Error('El GPS no devolvió una posición.'));
      return;
    }
    const { latitude, longitude, accuracy, speed, heading } = position.coords;
    onFix({ latitude, longitude, accuracy, heading: heading ?? undefined,
      speed: speed ?? undefined, timestamp: position.timestamp });
  });
  let cleanup: Promise<void> | undefined;
  return () => {
    stopped = true;
    cleanup ??= Geolocation.clearWatch({ id }).catch((error: unknown) => {
      cleanup = undefined;
      throw error;
    });
    return cleanup;
  };
}
