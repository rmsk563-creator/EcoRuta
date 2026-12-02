import { calculateAchievements, type AchievementData } from './achievements';
import { favoriteToMapNavigationState, type MapNavigationState } from '../navigation/mapState';
import type { ExploreCategory } from '../services/geoapify/types';
import { formatDistance } from '../utils/format';
import { weatherAdvice, zones, type Forecast, type Zone } from '../weather/model';
import { goalPeriods, goalProgress, type GoalData } from './goals';
import { mobilityInterests, type MobilityProfile, type MobilityShortcut } from './personalization';
import type { CompletedTrip, Favorite } from './types';

const categoryFor: Record<keyof typeof mobilityInterests, ExploreCategory> = {
  nature:'parks', culture:'culture', tourism:'destinations', food:'food', recreation:'recreation', cycling:'cycling',
};
const periods = {week:'Semana',month:'Mes',year:'Año'};
const units = {distance:'km',time:'min',days:'días'};
const kinds = {distance:'Distancia',time:'Tiempo activo',days:'Días de actividad'};

export type Recommendation = {
  id: string; title: string; detail: string;
  icon: 'goal' | 'explore' | 'weather' | 'map';
  target: '/impact' | '/explore' | '/favorites' | '/';
  state?: { category?: ExploreCategory; period?: 'week'|'month'|'year'; openCollections?: boolean } | MapNavigationState;
  progress?: number;
};
type Sources = {
  trips: CompletedTrip[]; favorites: Favorite[]; goals: GoalData;
  achievements: AchievementData; collections: number;
  forecast?: { zone: Zone; value: Forecast };
};

export function buildMobilityRecommendations(profile: MobilityProfile, input: Sources, now = new Date()): Recommendation[] {
  if (!profile.enabled) return [];
  const cards: Recommendation[] = [];
  const { sources } = profile;
  const trips = sources.includes('activity') ? input.trips : [];
  if (sources.includes('goals')) {
    for (const period of goalPeriods) {
      const startOfPeriod = goalProgress(input.goals, trips, period, now);
      for (const goal of startOfPeriod.goals) {
        if (goal.mode !== 'all' && profile.mode !== 'both' && goal.mode !== profile.mode) continue;
        cards.push({ id: goal.id, icon:'goal', target:'/impact', state:{period}, title:`${periods[period]} · ${kinds[goal.kind]}`,
          detail: !sources.includes('activity') ? `Objetivo de ${goal.target} ${units[goal.kind]}. Permite usar recorridos para ver tu progreso.`
            : goal.achieved ? 'Meta alcanzada' : `Te faltan ${new Intl.NumberFormat('es-PE', {maximumFractionDigits:1}).format(goal.remaining)} ${units[goal.kind]}.`,
          ...(sources.includes('activity') ? {progress: Math.min(100, goal.percent)} : {}),
        });
      }
    }
  }
  if (trips.length) {
    const achievements = calculateAchievements(trips, input.achievements, now);
    if (achievements.streak > 0) cards.push({
      id:'activity:streak', icon:'goal', target:'/impact', title:`Racha de ${achievements.streak} ${achievements.streak === 1 ? 'día' : 'días'}`,
      detail:'Consulta tus días activos y tus logros.',
    });
    const next = achievements.badges.filter(badge => !badge.unlocked && badge.actual > 0)
      .sort((a,b) => b.actual/b.target-a.actual/a.target)[0];
    if (next) cards.push({
      id:`activity:${next.id}`, icon:'goal', target:'/impact', title:next.name, detail:next.description,
      progress:Math.max(0, Math.min(100, next.actual / next.target * 100)),
    });
  }
  if (sources.includes('places')) {
    const favorite = input.favorites.find(row => row.kind === 'route' && (profile.mode === 'both' || row.mode === profile.mode))
      ?? input.favorites.find(row => row.kind === 'place');
    if (favorite) cards.push({ id:`favorite:${favorite.id}`, icon:'map', target:'/', state:favoriteToMapNavigationState(favorite),
      title:favorite.name, detail:favorite.kind === 'route' ? 'Volver a planificar tu ruta guardada.' : 'Usar este favorito como destino.' });
    if (input.collections) cards.push({ id:'places:collections', icon:'map', target:'/favorites', state:{openCollections:true},
      title:'Tus colecciones', detail:'Elige un lugar que ya guardaste.' });
  }
  const interests = profile.interests.filter(interest => interest !== 'cycling' || profile.mode !== 'walk');
  for (const interest of interests) cards.push({ id:`interest:${interest}`, icon:'explore', target:'/explore', state:{category:categoryFor[interest]},
    title:mobilityInterests[interest], detail:'Abre Explorar para consultar lugares reales en Lima.' });

  if (sources.includes('weather')) {
    const weather = input.forecast;
    const current = weather && (weather.value.steps.filter(step => Date.parse(step.time) <= +now).at(-1) ?? weather.value.steps[0]);
    const stale = !weather || weather.value.stale || weather.value.expires <= +now;
    const mode = profile.mode === 'bicycle' ? 'en bicicleta' : profile.mode === 'walk' ? 'a pie' : 'a pie o en bicicleta';
    const stamp = weather && Number.isFinite(Date.parse(weather.value.updatedAt))
      ? new Intl.DateTimeFormat('es-PE', {timeZone:'America/Lima', dateStyle:'short', timeStyle:'short'}).format(new Date(weather.value.updatedAt)) : '';
    const detail = !current || !weather ? 'Aún no hay un pronóstico consultado. Abre Explorar para revisarlo.'
      : stale ? `Pronóstico de ${zones[weather.zone].name} desactualizado · MET Norway ${stamp}.`
      : [`${zones[weather.zone].name}`, current.temperature === undefined ? '' : `${Math.round(current.temperature)} °C`,
        weatherAdvice(current, false)[0] ?? `Revisa el pronóstico antes de salir ${mode}.`, `MET Norway · ${stamp}`].filter(Boolean).join(' · ');
    cards.push({id:'weather:forecast', title:'Pronóstico y movilidad', detail, icon:'weather', target:'/explore' });
  }

  const mode = profile.mode === 'walk' ? 'Caminata' : profile.mode === 'bicycle' ? 'Bicicleta' : 'Caminata o bicicleta';
  const filters = [
    profile.distanceKm > 0 && formatDistance(profile.distanceKm * 1000),
    profile.minutes > 0 && `${profile.minutes} min`,
    profile.intensity && `intensidad ${profile.intensity}`,
  ].filter(Boolean);
  cards.push({id:'plan:map', title:`Planificar · ${mode}`, detail:filters.length ? `Preferencias: ${filters.join(' · ')}.` : 'Elige un origen y destino en el mapa.',
    icon:'map', target:'/', ...(profile.mode !== 'both' ? {state:{ mobilityPlan:true, preferredMode:profile.mode } as const} : {}) });
  const shortcuts: Record<MobilityShortcut, Pick<Recommendation,'target'|'title'|'icon'>> = {
    map:{target:'/',title:'Mapa',icon:'map'}, explore:{target:'/explore',title:'Explorar',icon:'explore'},
    impact:{target:'/impact',title:'Impacto',icon:'goal'}, favorites:{target:'/favorites',title:'Favoritos',icon:'map'},
  };
  const recent = sources.includes('usage') ? profile.used?.[0] : undefined;
  if (recent && !cards.some(card=>card.target===shortcuts[recent].target)) cards.unshift({
    id:`shortcut:${recent}`, ...shortcuts[recent], detail:'Volver a un acceso que usaste desde Entrenador Eco.',
  });
  const rank = (card: Recommendation) => {
    if (profile.style === 'progress') return {goal:0, weather:1, map:2, explore:3}[card.icon];
    if (profile.style === 'nearby') return {explore:0, weather:1, map:2, goal:3}[card.icon];
    return {weather:0, map:1, explore:2, goal:3}[card.icon];
  };
  return cards.filter(card => !profile.dismissed.includes(card.id)).sort((a,b) => rank(a)-rank(b));
}
