import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { LIMA_BOUNDS } from '../../config/geoapify';

export async function getExplorePosition() {
  if (Capacitor.isNativePlatform()) {
    const permission = await Geolocation.requestPermissions({ permissions: ['location'] });
    if (permission.location !== 'granted' && permission.coarseLocation !== 'granted') {
      throw new Error('Permiso de ubicación rechazado. Puedes seguir explorando Lima.');
    }
  } else if (!window.isSecureContext) {
    throw new Error('La ubicación web requiere una conexión segura.');
  }
  let position;
  try {
    position = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 10_000, maximumAge: 30_000 });
  } catch (error) {
    const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
    throw new Error(code === '1' || code === 'OS-PLUG-GLOC-0003'
      ? 'Permiso de ubicación rechazado. Puedes seguir explorando Lima.'
      : 'No pudimos localizarte. Los lugares de Lima siguen disponibles.');
  }
  const { latitude, longitude, accuracy } = position.coords;
  if (![latitude, longitude, accuracy].every(Number.isFinite) || accuracy < 0 || accuracy > 1500) {
    throw new Error('Tu ubicación es demasiado imprecisa. Mostramos lugares de Lima.');
  }
  if (longitude < LIMA_BOUNDS.west || longitude > LIMA_BOUNDS.east || latitude < LIMA_BOUNDS.south || latitude > LIMA_BOUNDS.north) {
    throw new Error('Estás fuera de la zona de cobertura. Mostramos lugares de Lima.');
  }
  return { latitude, longitude };
}
