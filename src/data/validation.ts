import { EcoRutaStorageError } from './errors';
import { DATA_EXPORT_VERSION, type CompletedTrip, type EcoRutaDataExport, type Favorite, type StoredPlace } from './types';
import { frequentNames } from './savedPlaces';
import { isGoalData } from './goals';
import { isAchievementData } from './achievements';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isIsoDate(value: unknown) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function isPlace(value: unknown): value is StoredPlace {
  if (!isObject(value)) return false;
  return (
    typeof value.label === 'string' && value.label.trim().length > 0 && value.label.length <= 180 &&
    typeof value.detail === 'string' && value.detail.length <= 300 &&
    typeof value.latitude === 'number' && Number.isFinite(value.latitude) && value.latitude >= -90 && value.latitude <= 90 &&
    typeof value.longitude === 'number' && Number.isFinite(value.longitude) && value.longitude >= -180 && value.longitude <= 180
  );
}

export function isFavorite(value: unknown): value is Favorite {
  if (!isObject(value)) return false;
  const baseValid = (
    typeof value.id === 'string' && value.id.length > 0 && value.id.length <= 100 &&
    typeof value.name === 'string' && value.name.trim().length > 0 && value.name.length <= 120 &&
    typeof value.dedupeKey === 'string' && value.dedupeKey.length > 0 && value.dedupeKey.length <= 240 &&
    isIsoDate(value.createdAt) && isIsoDate(value.updatedAt)
  );
  if (!baseValid) return false;
  if (value.kind === 'place') return isPlace(value.place);
  return value.kind === 'route' && isPlace(value.origin) && isPlace(value.destination) && ['walk', 'bicycle'].includes(String(value.mode));
}

export function isCompletedTrip(value: unknown): value is CompletedTrip {
  if (!isObject(value)) return false;
  return (
    value.recordType === 'completed-trip' &&
    typeof value.id === 'string' && value.id.length > 0 && value.id.length <= 100 &&
    isPlace(value.origin) && isPlace(value.destination) &&
    ['walk', 'bicycle'].includes(String(value.mode)) &&
    typeof value.distanceMeters === 'number' && Number.isFinite(value.distanceMeters) && value.distanceMeters >= (value.provider === 'gps' ? 0 : Number.MIN_VALUE) && value.distanceMeters <= 1_000_000 &&
    typeof value.durationSeconds === 'number' && Number.isFinite(value.durationSeconds) && value.durationSeconds >= (value.provider === 'gps' ? 0 : Number.MIN_VALUE) && value.durationSeconds <= 7 * 24 * 60 * 60 &&
    isIsoDate(value.completedAt) && isIsoDate(value.createdAt) &&
    typeof value.wouldReplaceCar === 'boolean' &&
    (value.name === undefined || (typeof value.name === 'string' && value.name.length <= 120)) &&
    (value.notes === undefined || (typeof value.notes === 'string' && value.notes.length <= 1000)) &&
    (value.provider === 'geoapify' || (value.provider === 'gps' && validGps(value.gps, value.distanceMeters, value.durationSeconds)))
  );
}

function validGps(value: unknown, distance: number, active: number) {
  if (!isObject(value) || !isIsoDate(value.startedAt)
    || typeof value.totalSeconds !== 'number' || !Number.isFinite(value.totalSeconds) || value.totalSeconds < active
    || typeof value.arrived !== 'boolean' || typeof value.traceLimited !== 'boolean'
    || !['yes', 'no', 'unknown'].includes(String(value.substitution))
    || typeof value.reliableMeters !== 'number' || !Number.isFinite(value.reliableMeters)
    || value.reliableMeters < 0 || value.reliableMeters > distance
    || !Array.isArray(value.trace) || value.trace.length > 4000) return false;
  let count = 0;
  return value.trace.every((line: unknown) => Array.isArray(line) && line.length > 0 && (count += line.length) <= 4000
    && line.every((point: unknown) => Array.isArray(point) && point.length === 2
      && point.every((coordinate) => typeof coordinate === 'number' && Number.isFinite(coordinate))
      && Math.abs(point[0]) <= 180 && Math.abs(point[1]) <= 90));
}

export function parseDataExport(value: unknown): EcoRutaDataExport {
  if (!isObject(value) || value.format !== 'ecoruta-local-data' || value.exportVersion !== DATA_EXPORT_VERSION) {
    throw new EcoRutaStorageError('validation', 'El archivo no es una exportación compatible de EcoRuta.');
  }
  if (!Array.isArray(value.favorites) || !value.favorites.every(isFavorite)) {
    throw new EcoRutaStorageError('validation', 'El archivo contiene favoritos no válidos.');
  }
  if (!Array.isArray(value.trips) || !value.trips.every(isCompletedTrip)) {
    throw new EcoRutaStorageError('validation', 'El archivo contiene recorridos no válidos.');
  }
  if (!isIsoDate(value.exportedAt) || typeof value.schemaVersion !== 'number') {
    throw new EcoRutaStorageError('validation', 'La versión o fecha de la exportación no es válida.');
  }
  if (value.favorites.length > 10_000 || value.trips.length > 100_000) {
    throw new EcoRutaStorageError('validation', 'La exportación supera los límites de seguridad permitidos.');
  }
  if (value.savedPlaces !== undefined && !validSavedPlaces(value.savedPlaces)) {
    throw new EcoRutaStorageError('validation', 'La copia contiene datos de Explorar no válidos.');
  }
  if (value.goals !== undefined && !isGoalData(value.goals)) throw new Error('La copia contiene metas inválidas.');
  if (value.achievements !== undefined && !isAchievementData(value.achievements)) throw new Error('La copia contiene metadatos de logros inválidos.');
  return value as unknown as EcoRutaDataExport;
}

function validSavedPlaces(value: unknown) {
  if (!isObject(value)) return false;
  const { collections, frequent, recent } = value;
  return (collections === undefined || (Array.isArray(collections) && collections.length <= 1000
    && collections.every((item: unknown) => isObject(item)
      && typeof item.id === 'string' && item.id.length > 0 && item.id.length <= 100
      && typeof item.name === 'string' && item.name.trim().length > 0 && item.name.length <= 80
      && Array.isArray(item.favoriteIds) && item.favoriteIds.length <= 10_000
      && item.favoriteIds.every((id: unknown) => typeof id === 'string' && id.length > 0 && id.length <= 100))))
    && (frequent === undefined || (isObject(frequent) && Object.entries(frequent).every(([name, place]) =>
      frequentNames.some((allowed) => allowed === name) && isPlace(place))))
    && (recent === undefined || (Array.isArray(recent) && recent.length <= 8
      && recent.every((item: unknown) => typeof item === 'string' && item.trim().length >= 3 && item.length <= 100)));
}

export function parseDataExportText(text: string) {
  if (text.length > 25 * 1024 * 1024) {
    throw new EcoRutaStorageError('validation', 'El archivo supera el límite de 25 MB.');
  }
  try {
    return parseDataExport(JSON.parse(text) as unknown);
  } catch (error) {
    if (error instanceof EcoRutaStorageError) throw error;
    throw new EcoRutaStorageError('validation', 'El archivo JSON está mal formado.', error);
  }
}

