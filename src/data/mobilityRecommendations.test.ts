import { expect, it, vi } from 'vitest';
import { buildMobilityRecommendations } from './mobilityRecommendations';
import { defaultMobilityProfile, dismissRecommendation, parseMobilityProfile } from './personalization';
import { configureGoals, emptyGoals } from './goals';
import { emptyAchievements } from './achievements';
import type { CompletedTrip } from './types';
import type { Forecast } from '../weather/model';

const today = new Date(2026, 10, 27, 12);
const place = { label:'Lugar público', detail:'Lima', latitude:-12, longitude:-77 };
const trip: CompletedTrip = {
  id:'trip', recordType:'completed-trip', origin:place, destination:place, mode:'walk', provider:'gps',
  createdAt:today.toISOString(), completedAt:today.toISOString(), distanceMeters:1500, durationSeconds:1800,
  wouldReplaceCar:false, gps:{startedAt:today.toISOString(),totalSeconds:1800,arrived:true,
    reliableMeters:1500,substitution:'unknown',trace:[],traceLimited:false},
};
const goals = configureGoals(emptyGoals,'week',[{kind:'distance',mode:'walk',target:3}],today);
const sources = {trips:[trip],goals,achievements:emptyAchievements,favorites:[],collections:2};
const active = {...defaultMobilityProfile,enabled:true};

it('starts disabled and reads no recommendation sources when disabled', () => {
  const untouched = new Proxy(sources,{get:()=>{throw new Error('Source accessed');}});
  expect(buildMobilityRecommendations(defaultMobilityProfile,untouched,today)).toEqual([]);
});

it('works offline without contacting providers and honors per-source authorization', () => {
  const fetcher=vi.spyOn(globalThis,'fetch');
  vi.spyOn(navigator,'onLine','get').mockReturnValue(false);
  try {
    expect(buildMobilityRecommendations(active,sources,today).map(card=>card.id)).toEqual(['plan:map']);
    expect(buildMobilityRecommendations({...active,sources:['places']},sources,today).map(card=>card.id)).toContain('places:collections');
    expect(fetcher).not.toHaveBeenCalled();
  } finally { vi.restoreAllMocks(); }
});

it('makes progress available only with activity consent and never changes goals', () => {
  const original = structuredClone(goals);
  const optedIn = buildMobilityRecommendations({...active,sources:['goals','activity']},sources,today);
  expect(optedIn.find(card=>card.title==='Semana · Distancia')).toMatchObject({progress:50,detail:'Te faltan 1.5 km.'});
  expect(buildMobilityRecommendations({...active,sources:['goals']},sources,today).find(card=>card.title==='Semana · Distancia')?.progress).toBeUndefined();
  expect(goals).toEqual(original);
});

it('prioritizes mode-compatible interests and persists dismissals by stable ID', () => {
  const profile={...active,mode:'walk' as const,style:'nearby' as const,interests:['nature','cycling'] as const};
  const settings = {...profile,interests:[...profile.interests]};
  const cards=buildMobilityRecommendations(settings,sources,today);
  expect(cards[0]?.id).toBe('interest:nature');
  expect(cards.some(card=>card.id==='interest:cycling')).toBe(false);
  expect(buildMobilityRecommendations(dismissRecommendation(settings,'interest:nature'),sources,today).some(card=>card.id==='interest:nature')).toBe(false);
});

it('makes no claims about missing weather and labels outdated cached information', () => {
  const profile={...active,sources:['weather' as const]};
  expect(buildMobilityRecommendations(profile,sources,today)[0]?.detail).toMatch(/no hay un pronóstico/);
  const forecast = {zone:'barranco' as const,value:{
    updatedAt:today.toISOString(),checkedAt:+today-3000,expires:+today-1000,stale:true,
    steps:[{time:today.toISOString(),temperature:24}],
  } as Forecast};
  expect(buildMobilityRecommendations(profile,{...sources,forecast},today)[0]?.detail).toMatch(/Barranco desactualizado · MET Norway/);
});

it('rejects invalid profile values and preserves only supported fields', () => {
  expect(parseMobilityProfile({...active,minutes:500})).toBeUndefined();
  expect(parseMobilityProfile({...active,sources:['coordinates']})).toBeUndefined();
  expect(parseMobilityProfile({...active,coordinate:'privada'})).not.toHaveProperty('coordinate');
});

it('records only opted-in coaching shortcuts and extends recommendations without tracking locations', async () => {
  const { recordMobilityShortcut } = await import('./personalization');
  expect(recordMobilityShortcut(active, 'favorites')).toBe(active);
  const opted = recordMobilityShortcut({...active,sources:['usage']}, 'favorites');
  expect(opted.used).toEqual(['favorites']);
  expect(buildMobilityRecommendations(opted,sources,today).some(card=>card.id==='shortcut:favorites')).toBe(true);
  expect(buildMobilityRecommendations({...opted,sources:[]},sources,today).some(card=>card.id==='shortcut:favorites')).toBe(false);
});
