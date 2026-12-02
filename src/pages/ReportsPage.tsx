import { ArrowLeft, FileDown } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import logo from '../../assets/logo-ecoruta.png';
import { calculateAchievements, localDay } from '../data/achievements';
import { emptyGoals, goalProgress, type GoalPeriod } from '../data/goals';
import { cardTypes, createReport, defaultMetrics, localInterval, methodology, metricNames, tripCard,
  type CardModel, type CardType, type Metric, type ReportDocument, type ReportOptions } from '../data/reports';
import { useEcoRutaData } from '../state/DataContext';
import type { CardSize, CardStyle } from '../services/exports/cards';
import './impact.css';
import './reports.css';

const periods = { week: 'Semana', month: 'Mes', year: 'Año', all: 'Histórico', custom: 'Personalizado' };
const modes = { all: 'Todas las modalidades', walk: 'Caminata', bicycle: 'Bicicleta' };
const types = { impact: 'Impacto ambiental', trip: 'Recorrido individual', level: 'Nivel y experiencia', badge: 'Insignia desbloqueada', goal: 'Meta personal' };
const formats = { square: 'Cuadrado · 1080 × 1080', portrait: 'Retrato · 1080 × 1350', story: 'Vertical · 1080 × 1920' };
const styles = { eco: 'Verde Eco', minimal: 'Claro minimalista', ocean: 'Azul Océano', purple: 'Morado', dark: 'Oscuro premium' };
const fmt = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 });

function Select<T extends string>({ label, value, options, change }: {
  label: string; value: T; options: Record<T,string>; change: (next: T) => void;
}) {
  return <label>{label}<select value={value} onChange={event => change(event.target.value as T)}>
    {(Object.keys(options) as T[]).map(key => <option key={key} value={key}>{options[key]}</option>)}</select></label>;
}

function MetricOptions({ values, change }: { values: Metric[]; change: (next: Metric[]) => void }) {
  return <fieldset className="report-privacy"><legend>Estadísticas visibles</legend>
    {(Object.keys(metricNames) as Metric[]).map(key => <label key={key}><input type="checkbox" checked={values.includes(key)}
      onChange={event => change(event.target.checked ? [...values,key] : values.filter(item => item!==key))} />{metricNames[key]}</label>)}
  </fieldset>;
}

function ExportPreview({ signature, generate, extension, children }: {
  signature: string; generate?: () => Promise<Blob>; extension: 'png'|'pdf'; children?: ReactNode;
}) {
  const [output,setOutput] = useState<{ blob: Blob; url: string; signature: string }>();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const lock = useRef(false);
  const valid = output?.signature === signature ? output : undefined;
  useEffect(()=>()=>{ if(output) URL.revokeObjectURL(output.url); },[output]);
  async function action(kind: 'preview'|'share') {
    if (lock.current) return;
    lock.current=true;setBusy(true);setError('');
    try {
      if (kind==='preview' && generate) {
        const blob=await generate();
        setOutput({ blob,url:URL.createObjectURL(blob),signature });
      }
      if (kind==='share' && valid) {
        const { shareExport }=await import('../services/platform/shareExport');
        await shareExport(valid.blob,`ecoruta-${extension==='png'?'tarjeta':'informe'}.${extension}`);
      }
    } catch { setError('No se pudo preparar el archivo. Inténtalo nuevamente.'); }
    finally { lock.current=false;setBusy(false); }
  }
  return <section className="impact-card report-preview">
    <h2>Vista previa</h2>
    {!valid && children}
    {valid && (extension==='png' ? <img src={valid.url} alt="Tarjeta EcoRuta tal como se exportará" /> :
      <><iframe title="Informe EcoRuta en PDF" src={valid.url} /><a href={valid.url} target="_blank" rel="noreferrer">Abrir PDF completo</a></>)}
    <div className="report-actions">
      <button type="button" className="button button--quiet" disabled={!generate || busy || Boolean(valid)} onClick={()=>void action('preview')}>
        {busy ? 'Preparando…' : 'Generar vista previa'}</button>
      <button type="button" className="button button--primary" disabled={!valid || busy} onClick={()=>void action('share')}>
        <FileDown aria-hidden="true" /> Guardar o compartir {extension.toUpperCase()}</button>
    </div>
    {error&&<p role="alert">{error}</p>}
  </section>;
}

function useReportControls() {
  const monthly = useLocation().state?.period === 'month';
  const [period,setPeriod] = useState<ReportOptions['period']>(monthly ? 'month' : 'week');
  const [offset,setOffset] = useState(0);
  const [mode,setMode] = useState<ReportOptions['mode']>('all');
  const [from,setFrom] = useState('');
  const [through,setThrough] = useState('');
  const [periodVisible,setPeriodVisible] = useState(false);
  const [metrics,setMetrics] = useState(defaultMetrics);
  return {
    options: { period, offset, mode, interval: period==='custom' ? localInterval(from,through) : undefined, periodVisible, metrics },
    fields: <>
      <div className="report-fields"><Select label="Periodo" options={periods} value={period} change={value=>{setPeriod(value);setOffset(0);}}/>
        <Select label="Modalidad" options={modes} value={mode} change={setMode}/></div>
      {period === 'custom' ? <div className="report-fields">
        <label>Desde<input type="date" value={from} max={localDay(new Date())} onChange={event=>setFrom(event.target.value)}/></label>
        <label>Hasta<input type="date" value={through} min={from} onChange={event=>setThrough(event.target.value)}/></label>
      </div> : period !== 'all' && <div className="report-actions">
        <button type="button" className="button button--quiet" onClick={()=>setOffset(offset+1)}>Periodo anterior</button>
        <button type="button" className="button button--quiet" disabled={!offset} onClick={()=>setOffset(offset-1)}>Periodo siguiente</button>
      </div>}
      <label className="report-check"><input type="checkbox" checked={periodVisible} onChange={event=>setPeriodVisible(event.target.checked)} /> Mostrar periodo en el archivo</label>
      <MetricOptions values={metrics} change={setMetrics}/>
    </>,
  };
}

function previewReport(report: ReportDocument) {
  return <div className="report-sheet">
    <img src={logo} alt="" /><h3>{report.title}</h3>{report.label && <p>{report.label}</p>}
    {report.partial&&<p>Periodo en curso</p>}
    <dl>{report.metrics.map(item=><div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl>
    <p>{report.comparison}</p>
    {report.goals.length>0&&<p>{report.goals.join(' · ')}</p>}
    {report.badges.length>0&&<p>{report.badges.join(' · ')}</p>}
    {report.streak&&<p>{report.streak}</p>}
    <small>{methodology}</small>
  </div>;
}

export function ReportsPage() {
  const { trips, goals, achievements, ready } = useEcoRutaData();
  const { options, fields } = useReportControls();
  const [extra,setExtra] = useState({ generatedDate:false, graphs:true, goals:true, badges:true, streaks:true });
  const report= ready && (options.period!=='custom'||options.interval) ? createReport(trips,goals,achievements,{...options,...extra}) : undefined;
  return <div className="page impact-page report-page">
    <Link to="/impact" className="back-link"><ArrowLeft aria-hidden="true"/> Impacto</Link>
    <header className="impact-heading"><h1>Mis informes</h1><p>Revisa y exporta tu movilidad en PDF. El archivo se prepara en este dispositivo.</p></header>
    <section className="impact-card report-controls">
      {fields}
      {report&&<p aria-live="polite">{report.label ?? createReport(trips,goals,achievements,{...options,...extra,periodVisible:true,badges:false,goals:false,graphs:false,streaks:false}).label}</p>}
      <fieldset className="report-privacy"><legend>Contenido del informe</legend>
        {([['graphs','Gráficos y distribución'],['goals','Cumplimiento de metas'],['badges','Insignias del periodo'],['streaks','Constancia'],['generatedDate','Fecha de generación']] as const)
          .map(([key,label])=><label key={key}><input type="checkbox" checked={extra[key]} onChange={event=>setExtra({...extra,[key]:event.target.checked})}/>{label}</label>)}</fieldset>
    </section>
    {!report ? <p role="status">{ready ? 'Selecciona un intervalo válido.' : 'Cargando movilidad local…'}</p> :
      report.count===0 ? <section className="impact-card"><h2>Sin recorridos para este informe</h2><p>Prueba otro periodo o modalidad.</p></section> :
      <ExportPreview extension="pdf" signature={JSON.stringify(report)} generate={async()=> (await import('../services/exports/pdf')).renderPdf(report)}>
        {previewReport(report)}
      </ExportPreview>}
  </div>;
}

export function StudioPage() {
  const route = useLocation();
  const { trips, goals, achievements, ready } = useEcoRutaData();
  const params = new URLSearchParams(route.search);
  const initial = params.get('type') as CardType;
  const [type,setType] = useState<CardType>(cardTypes.includes(initial) ? initial : 'impact');
  const [format,setFormat] = useState<CardSize>('square');
  const [style,setStyle] = useState<CardStyle>('eco');
  const [item,setItem] = useState(params.get('item') ?? '');
  const requestedPeriod = params.get('period');
  const [goalPeriod,setGoalPeriod] = useState<GoalPeriod>(requestedPeriod==='month'||requestedPeriod==='year' ? requestedPeriod : 'week');
  const [goalOffset,setGoalOffset] = useState(Math.min(1000,Math.max(0,Number.parseInt(params.get('offset') ?? '0',10)||0)));
  const [trace,setTrace] = useState(false);
  const [date,setDate] = useState(false);
  const [tripImpact,setTripImpact] = useState(false);
  const { options, fields } = useReportControls();
  const now = useMemo(()=>new Date(),[]);
  const model = useMemo(()=>calculateAchievements(trips,achievements,now),[trips,achievements,now]);
  const availableGoals = goalProgress(goals ?? emptyGoals,trips,goalPeriod,now,goalOffset).goals;
  const earned = model.badges.filter(badge=>badge.unlocked);
  const trip = trips.find(row=>row.id===item) ?? trips[0];
  const badge = earned.find(row=>row.id===item) ?? earned[0];
  const goal = availableGoals.find(row=>row.kind===item) ?? availableGoals[0];
  const stats = type==='impact' && (options.period!=='custom' || options.interval)
    ? createReport(trips,goals,achievements,{...options,generatedDate:false,graphs:false,goals:false,badges:false,streaks:false},now) : null;
  let data: CardModel | undefined;
  if (ready && type==='impact' && stats?.count && stats.metrics.length) {
    const [primary,...metrics]=stats.metrics;
    data={title:'Mi impacto',lead:primary.value,subtitle:[primary.label,stats.label].filter(Boolean).join(' · '),
      metrics,note:options.metrics.includes('co2')?methodology:undefined};
  }
  if (ready && type==='trip' && trip) data=tripCard(trip,trace,tripImpact,date);
  if (ready && type==='level') data={title:'Mi nivel en EcoRuta',lead:model.level.name,subtitle:`Nivel ${model.index+1}`,
    metrics:[{label:'Experiencia acumulada',value:`${fmt.format(model.xp)} XP`}],emblem:{index:model.index,level:true}};
  if (ready && type==='badge' && badge) data={title:'Insignia desbloqueada',lead:badge.name,subtitle:badge.description,
    metrics:[],emblem:{index:model.badges.findIndex(row=>row.id===badge.id)}};
  if (ready && type==='goal' && goal) data={title:'Mi meta personal',lead:`${fmt.format(goal.percent)} %`,
    subtitle:`${{distance:'Distancia sostenible',time:'Tiempo activo',days:'Constancia'}[goal.kind]} · ${goal.achieved?'Meta cumplida':'En progreso'}`,
    metrics:[{label:'Progreso',value:`${fmt.format(goal.actual)} ${{distance:'km',time:'min',days:'días'}[goal.kind]}`},
      {label:'Objetivo',value:`${fmt.format(goal.target)} ${{distance:'km',time:'min',days:'días'}[goal.kind]}`}]};
  return <div className="page impact-page report-page">
    <Link to="/impact" className="back-link"><ArrowLeft aria-hidden="true"/> Impacto</Link>
    <header className="impact-heading"><h1>Estudio creativo</h1><p>Crea una tarjeta con los datos que elijas compartir.</p></header>
    <section className="impact-card report-controls">
      <Select label="Tipo de tarjeta" value={type} options={types} change={value=>{setType(value);setItem('');setTrace(false);setDate(false);setTripImpact(false);}}/>
      <div className="report-fields"><Select label="Formato" value={format} options={formats} change={setFormat}/>
        <Select label="Estilo" value={style} options={styles} change={setStyle}/></div>
      {type==='impact' && fields}
      {type==='trip' && trip && <>
        <label>Recorrido<select value={trip.id} onChange={event=>{setItem(event.target.value);setTrace(false);setDate(false);}}>
          {trips.map(row=><option key={row.id} value={row.id}>{row.mode==='walk'?'Caminata':'Bicicleta'} · {new Date(row.completedAt).toLocaleDateString('es-PE')}</option>)}
        </select></label>
        <label className="report-check"><input type="checkbox" checked={date} onChange={event=>setDate(event.target.checked)}/> Mostrar la fecha del recorrido</label>
        <label className="report-check"><input type="checkbox" checked={tripImpact} onChange={event=>setTripImpact(event.target.checked)}/> Incluir CO₂ evitado estimado</label>
        {trip.gps?.trace.some(segment=>segment.length>1) && <><p id="trace-privacy">El trazado puede revelar ubicaciones y hábitos aunque no muestre direcciones.</p>
          <label className="report-check"><input aria-describedby="trace-privacy" type="checkbox" checked={trace} onChange={event=>setTrace(event.target.checked)}/> Incluir trazado esquemático</label></>}
      </>}
      {type==='badge' && badge && <label>Insignia<select value={badge.id} onChange={event=>setItem(event.target.value)}>
        {earned.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>}
      {type==='goal' && <><Select label="Periodo de metas" value={goalPeriod} options={{week:'Semana',month:'Mes',year:'Año'}} change={value=>{setGoalPeriod(value);setGoalOffset(0);}}/>
        {goalOffset>0&&<button type="button" className="button button--quiet" onClick={()=>setGoalOffset(0)}>Usar periodo actual</button>}
        {goal && <label>Meta<select value={goal.kind} onChange={event=>setItem(event.target.value)}>
          {availableGoals.map(row=><option key={row.id} value={row.kind}>{{distance:'Distancia',time:'Tiempo activo',days:'Constancia'}[row.kind]}</option>)}</select></label>}</>}
      <p>La tarjeta excluye datos de cuenta, direcciones, notas y horas exactas.</p>
    </section>
    {data ? <ExportPreview extension="png" signature={JSON.stringify([data,format,style])}
      generate={async()=> (await import('../services/exports/cards')).renderCard(data,format,style)}>
      <p>Genera la vista previa para revisar el PNG antes de guardarlo o compartirlo.</p>
    </ExportPreview> : <section className="impact-card"><h2>{ready?'Sin datos para esta tarjeta':'Cargando movilidad local…'}</h2>
      <p>{ready?'Selecciona otro tipo, periodo o indicador.':''}</p></section>}
  </div>;
}
