export const mobilityInterests = {
  nature: 'Naturaleza', culture: 'Cultura', tourism: 'Turismo',
  food: 'Gastronomía', recreation: 'Recreación', cycling: 'Ciclismo',
} as const;
export const mobilitySources = {
  activity: 'Recorridos y rachas', goals: 'Metas y progreso',
  places: 'Favoritos y colecciones', weather: 'Pronóstico consultado', usage: 'Accesos desde Entrenador Eco',
} as const;

export type MobilityShortcut = 'map' | 'explore' | 'impact' | 'favorites';
const shortcuts = ['map','explore','impact','favorites'] as const;
type Interest = keyof typeof mobilityInterests;
type Source = keyof typeof mobilitySources;
export type MobilityProfile = {
  enabled: boolean;
  mode: 'walk' | 'bicycle' | 'both';
  distanceKm: number;
  minutes: number;
  intensity: 'suave' | 'moderada' | 'alta' | '';
  interests: Interest[];
  sources: Source[];
  style: 'variety' | 'progress' | 'nearby';
  dismissed: string[];
  used?: MobilityShortcut[];
};

export const defaultMobilityProfile: MobilityProfile = {
  enabled: false, mode: 'both', distanceKm: 0, minutes: 0, intensity: '',
  interests: [], sources: [], style: 'variety', dismissed: [],
};

export function parseMobilityProfile(raw: unknown): MobilityProfile | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return;
  const value = raw as MobilityProfile;
  if (typeof value.enabled !== 'boolean' || !['walk','bicycle','both'].includes(value.mode) ||
      !Number.isFinite(value.distanceKm) || value.distanceKm < 0 || value.distanceKm > 100 ||
      !Number.isInteger(value.minutes) || value.minutes < 0 || value.minutes > 480 ||
      !['','suave','moderada','alta'].includes(value.intensity) ||
      !['variety','progress','nearby'].includes(value.style) ||
      !Array.isArray(value.interests) || value.interests.length > 6 || !value.interests.every(x => Object.hasOwn(mobilityInterests,x)) ||
      !Array.isArray(value.sources) || value.sources.length > Object.keys(mobilitySources).length || !value.sources.every(x => Object.hasOwn(mobilitySources,x)) ||
      !Array.isArray(value.dismissed) || value.dismissed.length > 80 ||
      !value.dismissed.every(x => typeof x === 'string' && x.length > 0 && x.length <= 90)) return;
  const used = value.used;
  if (used !== undefined && (!Array.isArray(used) || used.length > shortcuts.length || !used.every(item => shortcuts.includes(item)))) return;
  return { enabled:value.enabled, mode:value.mode, distanceKm:value.distanceKm, minutes:value.minutes, intensity:value.intensity,
    style:value.style, interests:[...new Set(value.interests)], sources:[...new Set(value.sources)], dismissed:[...new Set(value.dismissed)], ...(used?.length ? {used:[...new Set(used)]} : {}) };
}

export function decodeMobilityProfile(payload?: string) {
  if (!payload) return undefined;
  const profile = parseMobilityProfile(JSON.parse(payload));
  if (!profile) throw new Error('Las preferencias de movilidad no se pudieron leer.');
  return profile;
}

export const mobilityKey = (uid: string) => `eco-ai.mobility.v1:${uid}`;
export const mobilityChanged = 'ecoruta:mobility-changed';
export function dismissRecommendation(profile: MobilityProfile, id: string): MobilityProfile {
  return { ...profile, dismissed: [...new Set([...profile.dismissed, id])].slice(-80) };
}

export function recordMobilityShortcut(profile: MobilityProfile, shortcut: MobilityShortcut): MobilityProfile {
  if (!profile.enabled || !profile.sources.includes('usage')) return profile;
  return { ...profile, used: [shortcut, ...(profile.used ?? []).filter(item => item !== shortcut)] };
}
