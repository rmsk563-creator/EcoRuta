// Shared by the Worker and client. The registry describes semantic values,
// never URLs, coordinates, record IDs, commands or executable instructions.
export const categories = {
  parks: 'Parques', cycling: 'Tiendas de bicicletas', culture: 'Cultura', destinations: 'Turismo',
  food: 'Comida', recreation: 'Recreación', services: 'Servicios', transport: 'Transporte',
} as const;
const district = ['lima', 'miraflores', 'barranco'] as const;
const period = ['week', 'month', 'year'] as const;
export const actionScreens = ['favorites', 'collections', 'report', 'studio', 'cycling'] as const;

type Category = keyof typeof categories;
export type DiscoveryDistrict = typeof district[number];
type Period = typeof period[number];

export type EcoAction =
  | { kind: 'places' | 'itinerary'; category: Category; district: DiscoveryDistrict; count: number }
  | { kind: 'route'; destination: string; origin?: string }
  | { kind: 'weather'; district: DiscoveryDistrict }
  | { kind: 'screen'; screen: typeof actionScreens[number] }
  | { kind: 'save'; destination: string }
  | { kind: 'collection'; name: string }
  | { kind: 'addToCollection'; destination: string }
  | { kind: 'impact' | 'goals'; period: Period }
  | { kind: 'goal'; period: Period; kilometers: number };

export const actionKinds = ['places', 'itinerary', 'route', 'weather', 'screen', 'save', 'collection', 'addToCollection', 'impact', 'goals', 'goal'] as const;
const oneOf = <T extends string>(value: unknown, choices: readonly T[]): value is T =>
  typeof value === 'string' && choices.includes(value as T);

function safeLabel(value: unknown, max: number): value is string {
  return typeof value === 'string' && value === value.trim() && value.length >= 2 && value.length <= max &&
    /^[\p{L}\p{N} .,'’()\-áéíóúüñ]+$/u.test(value) && !/^[-+]?\d+[., ]+[-+]?\d+$/.test(value) &&
    !/^(?:casa|trabajo|universidad|mi (?:casa|trabajo|universidad|ubicaci[oó]n)|ubicaci[oó]n actual)$/i.test(value);
}
function exact(record: Record<string, unknown>, fields: string[]) {
  return Object.keys(record).every((key) => fields.includes(key));
}

export function parseEcoAction(input: unknown): EcoAction | undefined {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return;
  const action = input as Record<string, unknown>;
  const { kind } = action;
  if (!oneOf(kind, actionKinds)) return;
  switch (kind) {
    case 'places':
    case 'itinerary': {
      const { category, district: area, count } = action;
      if (exact(action, ['kind', 'category', 'district', 'count']) && typeof category === 'string' &&
          Object.hasOwn(categories, category) && oneOf(area, district) && typeof count === 'number' &&
          Number.isInteger(count) && count >= (kind === 'itinerary' ? 2 : 1) && count <= (kind === 'itinerary' ? 4 : 5)) {
        return { kind, category: category as Category, district: area, count };
      }
      break;
    }
    case 'route': {
      const { destination, origin } = action;
      if (exact(action, ['kind', 'destination', 'origin']) && safeLabel(destination, 120) && (origin === undefined || safeLabel(origin, 120))) {
        return origin === undefined ? { kind, destination } : { kind, destination, origin };
      }
      break;
    }
    case 'save':
    case 'addToCollection':
      if (exact(action, ['kind', 'destination']) && safeLabel(action.destination, 120)) return { kind, destination: action.destination };
      break;
    case 'collection':
      if (exact(action, ['kind', 'name']) && safeLabel(action.name, 45)) return { kind, name: action.name };
      break;
    case 'weather':
      if (exact(action, ['kind', 'district']) && oneOf(action.district, district)) return { kind, district: action.district };
      break;
    case 'screen':
      if (exact(action, ['kind', 'screen']) && oneOf(action.screen, actionScreens)) return { kind, screen: action.screen };
      break;
    case 'impact':
    case 'goals':
      if (exact(action, ['kind', 'period']) && oneOf(action.period, period)) return { kind, period: action.period };
      break;
    case 'goal': {
      const { kilometers } = action;
      if (exact(action, ['kind', 'period', 'kilometers']) && oneOf(action.period, period) && typeof kilometers === 'number' &&
          Number.isFinite(kilometers) && kilometers >= .1 && kilometers <= 1000 &&
          Math.abs(kilometers * 100 - Math.round(kilometers * 100)) < 1e-6) return { kind, period: action.period, kilometers };
    }
  }
}

export const actionClass: Record<EcoAction['kind'], 'local' | 'provider' | 'write' | 'navigation'> = {
  places: 'provider', itinerary: 'provider', route: 'provider', weather: 'provider', screen: 'navigation',
  save: 'write', collection: 'write', addToCollection: 'write', impact: 'local', goals: 'local', goal: 'write',
};
