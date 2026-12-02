import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { Geolocation } from '@capacitor/geolocation';
import { useDeviceLocation } from './useDeviceLocation';

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock('@capacitor/geolocation', () => ({ Geolocation: {watchPosition:vi.fn(),requestPermissions:vi.fn(),clearWatch:vi.fn(async()=>undefined)} }));

it('does not leave a watcher active after cancellation during native registration', async () => {
  vi.mocked(Geolocation.requestPermissions).mockResolvedValue({location:'granted',coarseLocation:'granted'});
  let finish!: (id: string) => void;
  let notified!: Parameters<typeof Geolocation.watchPosition>[1];
  vi.mocked(Geolocation.watchPosition).mockImplementation(async (_, callback) => {
    notified = callback;
    return new Promise<string>(resolve => { finish=resolve; });
  });
  const {result} = renderHook(useDeviceLocation);
  let startup!: Promise<void>;
  await act(async () => { startup=result.current.start(); await Promise.resolve(); });
  await act(() => result.current.stop());
  await act(async () => { finish('late-watch'); await startup; });
  act(() => notified(null,{code:'2'}));
  expect(Geolocation.clearWatch).toHaveBeenCalledWith({id:'late-watch'});
  expect(result.current.status).toBe('idle');
});
