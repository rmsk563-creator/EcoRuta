import { expect, it } from 'vitest';
import { calculateImpact } from './impact';
import { emptyAchievements } from './achievements';
import { emptyGoals } from './goals';
import { createReport, defaultMetrics, formatKm, localInterval, tripCard, type ReportOptions } from './reports';
import { buildPdf } from '../services/exports/pdf';
import { cardSizes, cardStyles } from '../services/exports/cards';
import type { CompletedTrip } from './types';

const p={ label:'DIRECCIÓN PRIVADA',detail:'CALLE SECRETA',latitude:-12.1067,longitude:-77.0321 };
const now=new Date(2026,10,25,18);
const trip=(id:string, date:Date, mode:CompletedTrip['mode']='walk'):CompletedTrip=>({
  id, mode, origin:p, destination:p, name:'NOMBRE PRIVADO', notes:'NOTA SECRETA',recordType:'completed-trip',
  provider:'gps',distanceMeters:2100,durationSeconds:720,createdAt:date.toISOString(),completedAt:date.toISOString(),wouldReplaceCar:true,
  gps:{ startedAt:date.toISOString(),totalSeconds:1100,arrived:true,substitution:'yes',reliableMeters:2000,traceLimited:false,
    trace:[[[-77.0321,-12.1067],[-77.0311,-12.1097]]] },
});
const options:ReportOptions={period:'week',offset:0,mode:'all',periodVisible:false,generatedDate:false,
  metrics:defaultMetrics,graphs:true,goals:true,badges:true,streaks:true};

it('matches Impacto across weekly, monthly, annual and historical periods and transport filters',()=>{
  const rows=[trip('a',new Date(2026,10,24)),trip('b',new Date(2026,10,25),'bicycle'),trip('c',new Date(2026,9,10))];
  for(const period of ['week','month','year','all'] as const) for(const mode of ['all','walk','bicycle'] as const){
    const impact=calculateImpact(rows,period,0,mode,now);
    const report=createReport(rows,emptyGoals,emptyAchievements,{...options,period,mode},now);
    expect(report.count).toBe(impact.summary.trips);
    expect(report.metrics[0].value).toBe(impact.summary.trips ? formatKm(impact.summary.measured) : 'Sin medición');
  }
});

it('uses inclusive local dates and suppresses percentages for incomplete or empty comparisons',()=>{
  const interval=localInterval('2026-11-24','2026-11-26')!;
  expect(interval.end).toEqual(new Date(2026,10,27));
  expect(localInterval('2026-02-29','2026-03-01')).toBeUndefined();
  expect(localInterval('2024-02-29','2024-02-29')).toBeDefined();
  const report=createReport([trip('a',new Date(2026,10,24))],emptyGoals,emptyAchievements,{...options,period:'custom',interval},now);
  expect(report).toMatchObject({count:1,partial:true,comparison:'Periodo anterior: sin distancia GPS.'});
  expect(report.chart[0].label).toBe('1');
  expect(report.label).toBeUndefined();
  expect(report.generated).toBeUndefined();
});

it('exports no private fields by default and requires a separate opt-in for the schematic',()=>{
  const record=trip('IDENTIFICADOR PRIVADO',now);
  const safe=tripCard(record);
  expect(safe.paths).toBeUndefined();
  const serialized=JSON.stringify([safe,createReport([record],emptyGoals,emptyAchievements,options,now),tripCard(record,true,true)]);
  expect(serialized).not.toMatch(/PRIVAD|SECRETA|-77\.0321|2026-11-25T/);
  expect(tripCard(record,true,true).paths).toHaveLength(1);
  expect(tripCard({...record,gps:{...record.gps!,substitution:'unknown'}},false,true).metrics.at(-1)?.value).toBe('Sin estimación');
  expect(Object.values(cardSizes)).toEqual([[1080,1080],[1080,1350],[1080,1920]]);
  expect(Object.keys(cardStyles)).toHaveLength(5);
});

it('generates real paginated A4 with selectable text and bounded vector graph rows',()=>{
  const report=createReport([trip('a',now)],emptyGoals,emptyAchievements,options,now);
  const doc=buildPdf({...report,chart:Array.from({length:120},(_,i)=>({label:String(i+1),value:1000+i}))});
  const pdf=doc.output();
  expect(pdf.startsWith('%PDF-')).toBe(true);
  expect(doc.internal.pageSize.getWidth()).toBeCloseTo(210,1);
  expect(doc.internal.pageSize.getHeight()).toBeCloseTo(297,1);
  expect(doc.getNumberOfPages()).toBeGreaterThan(3);
  expect(pdf).not.toContain('DIRECCIÓN PRIVADA');
  expect(pdf).toContain('D:19700101000000');
});
