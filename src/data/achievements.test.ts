import { expect, it } from 'vitest';
import { calculateAchievements, eligibleMeters, emptyAchievements, isAchievementData, levelForXp, levels, newMilestones, type GoalEvidence } from './achievements';
import { deleteEcoRutaDatabase, IndexedDbEcoRutaRepository } from './indexedDbRepository';
import { includeSavedPlaces } from './placeBackup';
import { parseDataExport } from './validation';
import type { CompletedTrip } from './types';

const place = { label: 'Prueba', detail: '', latitude: -12, longitude: -77 };
const at = (day: number) => new Date(2024, 1, day, 12);
function trip(id: string, d: Date, meters = 600, mode: CompletedTrip['mode'] = 'walk'): CompletedTrip {
  return { id, origin: place, destination: place, mode, recordType: 'completed-trip', provider: 'gps', distanceMeters: meters,
    durationSeconds: 1800, completedAt: d.toISOString(), createdAt: d.toISOString(), wouldReplaceCar: true,
    gps: { startedAt: d.toISOString(), totalSeconds: 2100, arrived: true, reliableMeters: meters, trace: [], traceLimited: false, substitution: 'yes' } };
}

it('deduplicates and rounds only the total GPS kilometers, excluding insufficient measurements and estimates', () => {
  const a = trip('a',at(27)), b = trip('b',at(28));
  const invalid = { ...trip('poor',at(28)), gps: { ...a.gps!, reliableMeters: 70 } };
  const legacy = { ...trip('legacy',at(28)), provider: 'geoapify' as const };
  expect(eligibleMeters(invalid)).toBe(0);
  expect(calculateAchievements([a,a,b,invalid,legacy],emptyAchievements,at(29)).xp).toBe(25);
  expect(calculateAchievements([{ ...a, durationSeconds: 29 }],emptyAchievements,at(29)).xp).toBe(0);
});

it('applies all level thresholds and keeps accumulating experience at the maximum', () => {
  levels.forEach((level,i) => {
    expect(levelForXp(level.xp).index).toBe(i);
    if (i) expect(levelForXp(level.xp-1).index).toBe(i-1);
  });
  expect(levelForXp(9000)).toMatchObject({ index: 5, next: undefined });
});

it('unlocks all twelve badges with verifiable dates and revokes derived progress after deletion', () => {
  const now = at(29);
  const rows = Array.from({length:30},(_,i)=>trip(String(i),at(i),18000,i%2?'bicycle':'walk'));
  const event = trip('trigger',now,600);
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const short = trip('baseline',new Date(2024,1,28,10),30);
  const evidence: GoalEvidence[] = [
    { period:'month',start:'2024-02-01',goal:{kind:'distance',mode:'all',target:486.5},trip:event.id,recordedAt:now.toISOString(),timeZone:zone },
    { period:'month',start:'2024-02-01',goal:{kind:'time',mode:'all',target:870},trip:event.id,recordedAt:now.toISOString(),timeZone:zone },
    { period:'month',start:'2024-02-01',goal:{kind:'days',mode:'all',target:28},trip:event.id,recordedAt:now.toISOString(),timeZone:zone },
  ];
  // Keep two prior days outside February to cross the recurring monthly limit on leap day.
  rows[1]=trip('1',new Date(2024,0,30,12),18000,'bicycle');
  rows[29]=short;
  const state={ ...emptyAchievements,evidence:[...evidence,evidence[0]] };
  const result=calculateAchievements([...rows,event],state,now);
  expect(result.badges.filter(item=>item.unlocked)).toHaveLength(12);
  expect(result.badges.every(item=>item.date)).toBe(true);
  expect(result.validBonuses).toHaveLength(3);
  expect(result.xp-calculateAchievements([...rows,event],emptyAchievements,now).xp).toBe(300);
  expect(calculateAchievements(rows,state,now).validBonuses).toHaveLength(0);
  expect(calculateAchievements(rows,state,now).badges.find(item=>item.id==='triple')?.unlocked).toBe(false);
});

it('recognizes leap-day and year-boundary streaks and does not repeat seen celebrations', () => {
  const a=trip('a',at(28)), b=trip('b',at(29));
  const now=new Date(2024,2,1,12);
  const empty=calculateAchievements([],emptyAchievements,now);
  const result=calculateAchievements([a,b,b],emptyAchievements,now);
  expect(result).toMatchObject({ streak:2,best:2 });
  expect(calculateAchievements([a,b],emptyAchievements,new Date(2024,2,2)).streak).toBe(0);
  expect(calculateAchievements([trip('dec',new Date(2024,11,31)),trip('jan',new Date(2025,0,1))],
    emptyAchievements,new Date(2025,0,2)).streak).toBe(2);
  expect(newMilestones(empty,result,[]).map(item=>item.id)).toEqual(['badge:first']);
  expect(newMilestones(empty,result,['badge:first'])).toEqual([]);
});

it('persists metadata separately, merges repeated backups and recalculates XP from local rows', async () => {
  const name=`achievements-test-${crypto.randomUUID()}`;
  const repo=new IndexedDbEcoRutaRepository(name);
  const state={ ...emptyAchievements, celebrations:false,seen:['badge:first'] };
  const options={activity:false,collections:false,frequent:false,recent:false};
  try {
    await repo.writeAchievements(state);
    await repo.close();
    expect(await repo.readAchievements()).toEqual(state);
    const base=await repo.exportData();
    expect((await includeSavedPlaces(base,options)).achievements).toBeUndefined();
    const backup=parseDataExport(await includeSavedPlaces(base,{...options,achievements:true}));
    await repo.importData(backup,'merge');await repo.importData(backup,'merge');
    expect(await repo.readAchievements()).toEqual(state);
    expect(calculateAchievements(await repo.listTrips(),state).xp).toBe(0);
    expect(isAchievementData({...state,seen:['invented']})).toBe(false);
  } finally {
    await repo.close();await deleteEcoRutaDatabase(name);
  }
});
