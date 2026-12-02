import { expect, it } from 'vitest';
import { calculateAchievements } from './achievements';
import type { CompletedTrip } from './types';

it('measures the same synthetic achievement history at each size', () => {
  const now = new Date('2026-11-27T18:00:00Z');
  const place = {label:'Fixture',detail:'',latitude:-12,longitude:-77};
  const trips: CompletedTrip[] = Array.from({length:10000},(_,index)=>{
    const time=new Date(+now-(10000-index)*3600_000).toISOString();
    return {id:String(index),recordType:'completed-trip',origin:place,destination:place,mode:index%2?'walk':'bicycle',
      distanceMeters:2000,durationSeconds:1200,completedAt:time,createdAt:time,provider:'gps',wouldReplaceCar:false,
      gps:{startedAt:time,reliableMeters:1800,totalSeconds:1200,trace:[],traceLimited:false,arrived:true,substitution:'unknown'}};
  }).reverse() as CompletedTrip[];
  for (const n of [100,1000,10000]) {
    const input=trips.slice(0,n);
    expect(calculateAchievements(input,undefined,now).xp).toBe(n*19);
    if (!import.meta.env.VITE_ECORUTA_BENCHMARK) continue;
    const samples: number[] = [];
    for (let iteration=0;iteration<21;iteration++) {
      const start=performance.now();
      for(let i=0;i<5;i++)calculateAchievements(input,undefined,now);
      if(iteration>3)samples.push((performance.now()-start)/5);
    }
    samples.sort((a,b)=>a-b);
    console.info('Logros', n, samples[8].toFixed(3), 'ms');
  }
});
