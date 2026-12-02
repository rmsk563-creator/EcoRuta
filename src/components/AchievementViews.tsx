import { ArrowLeft, ArrowRight, Award, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { calculateAchievements, emptyAchievements, levels, localDay } from '../data/achievements';
import { useEcoRutaData } from '../state/DataContext';
import './achievements.css';
import '../pages/impact.css';

const fmt = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 });
const month = new Intl.DateTimeFormat('es-PE', { month: 'long', year: 'numeric' });
const date = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long' });
export const achievementGlyphs = [
  'M21 40c8-18 18-22 31-22-1 15-10 28-27 28m-4-6 16-10', 'M16 43l12-19 12 19m-20 0h32l-9-18h-7',
  'M36 14v42m-20-21h40m-34-14 28 28m0-28L22 49', 'M18 48l15-26 9 13 5-7 9 20z',
  'M17 42l9-15h15l9 15H17m18-15 5-9h8', 'M36 16l19 12v16L36 56 17 44V28zm0 12v16m-8-8h16',
  'M36 17c10 14 16 21 16 29a16 16 0 0 1-32 0c0-8 6-15 16-29zm-8 29a8 8 0 0 0 8 8',
  'M18 24h36v30H18zm8-6v12m20-12v12m-19 13 6 5 13-11',
  'M35 16l-15 24h13l-2 16 21-26H38z', 'M17 37l12 11 26-27m-16 31 13-13',
  'M36 14l6 18 19 1-15 11 5 18-15-11-15 11 5-18-15-11 19-1z',
  'M36 16c12 7 19 14 19 26l-19 14-19-14c0-12 7-19 19-26zm0 11 9 11-9 8-9-8z',
];

function Emblem({ index, level = false }: { index: number; level?: boolean }) {
  return <svg className={`achievement-emblem achievement-emblem--${index%6}`} viewBox="0 0 72 72" aria-hidden="true">
    <path className="achievement-emblem-base" d={level ? 'M36 3 64 20v31L36 69 8 51V20z' :
      'M36 4c18 0 32 14 32 32S54 68 36 68 4 54 4 36 18 4 36 4z'} />
    <path d={achievementGlyphs[level ? (index*2+2)%achievementGlyphs.length : index%achievementGlyphs.length]} fill="none" stroke="currentColor"
      strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

function useMilestones() {
  const { trips, achievements = emptyAchievements, ready, setAchievementCelebrations } = useEcoRutaData();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = window.setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, []);
  const model = useMemo(() => calculateAchievements(trips,achievements,now),[trips,achievements,now]);
  return { model, now, ready, achievements, setAchievementCelebrations };
}

export function AchievementSummary({ profile = false }: { profile?: boolean }) {
  const { model, ready } = useMilestones();
  const count = model.badges.filter(badge => badge.unlocked).length;
  return <Link className={profile ? 'profile-menu__item achievement-profile' : 'impact-card achievement-summary'} to="/impact/achievements">
    <Emblem index={model.index} level />
    <span><strong>Mis logros</strong><small>{ready ? `Nivel ${model.index+1} · ${model.level.name} · ${count}/${model.badges.length} insignias` : 'Cargando progreso local…'}</small></span>
    <ChevronRight aria-hidden="true" />
  </Link>;
}

function Calendar({ now, days }: { now: Date; days: Set<string> }) {
  const [view,setView] = useState<'week'|'month'>('month');
  const [offset,setOffset] = useState(0);
  const first = view === 'month' ? new Date(now.getFullYear(),now.getMonth()-offset,1) :
    new Date(now.getFullYear(),now.getMonth(),now.getDate()-(now.getDay()+6)%7-offset*7);
  const size = view === 'week' ? 7 : new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
  const padding = view === 'month' ? (first.getDay()+6)%7 : 0;
  return <section className="impact-card"><h2>Calendario de actividad</h2>
    <div className="impact-segments" role="group" aria-label="Vista del calendario">{(['week','month'] as const).map(value =>
      <button type="button" key={value} aria-pressed={view===value} onClick={() => { setView(value);setOffset(0); }}>
        {value==='week'?'Semana':'Mes'}</button>)}</div>
    <div className="impact-period"><button type="button" aria-label="Calendario anterior" onClick={() => setOffset(n=>n+1)}><ArrowLeft /></button>
      <strong>{view==='month' ? month.format(first) : `Desde el ${date.format(first)}`}</strong>
      <button type="button" aria-label="Calendario siguiente" disabled={!offset} onClick={() => setOffset(n=>n-1)}><ArrowRight /></button></div>
    <div className="achievement-calendar" aria-label="Días del calendario">
      {['Lu','Ma','Mi','Ju','Vi','Sá','Do'].map(label => <small key={label} aria-hidden="true">{label}</small>)}
      {Array.from({length:padding},(_,i)=><span key={`spacer-${i}`} aria-hidden="true" />)}
      {Array.from({length:size},(_,i)=>{
        const day = new Date(first.getFullYear(),first.getMonth(),first.getDate()+i);
        const active = days.has(localDay(day));
        return <span key={localDay(day)} className={active?'achievement-active-day':''}
          aria-label={`${date.format(day)}${active?', con actividad':''}`}>{day.getDate()}{active && <b aria-hidden="true">·</b>}</span>;
      })}
    </div>
    <p>Los días marcados tienen actividad GPS válida.</p>
  </section>;
}

export function AchievementsPage() {
  const { model, now, ready, achievements, setAchievementCelebrations } = useMilestones();
  const [open,setOpen] = useState<string>();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const selected = model.badges.find(badge => badge.id===open);
  const index = model.badges.findIndex(badge => badge.id===open);
  const recent = model.badges.filter(badge => badge.date).sort((a,b)=>Date.parse(b.date!)-Date.parse(a.date!));
  useEffect(() => { if (open) dialog.current?.showModal?.(); },[open]);
  const fraction = model.next ? (model.xp-model.level.xp)/(model.next.xp-model.level.xp) : 1;
  return <div className="page impact-page achievement-page">
    <Link className="back-link" to="/impact"><ArrowLeft aria-hidden="true" /> Impacto</Link>
    <header className="impact-heading"><h1>Mis logros</h1><p>Tu progreso con los recorridos guardados en este dispositivo.</p></header>
    {!ready ? <p role="status">Cargando logros…</p> : <>
    <section className="achievement-hero">
      <Emblem index={model.index} level /><div><small>Nivel {model.index+1} de {levels.length}</small>
      <h2>{model.level.name}</h2><strong>{fmt.format(model.xp)} XP</strong>
      <progress value={fraction} max={1} aria-label="Progreso hacia el siguiente nivel" />
      <p>{model.next ? `${fmt.format(model.next.xp-model.xp)} XP para ${model.next.name}` : model.level.description}</p></div>
    </section>
    <Link to="/impact/studio?type=level">Crear tarjeta de nivel</Link>
    <dl className="achievement-streaks"><div><dt>Racha actual</dt><dd>{model.streak} días</dd></div>
      <div><dt>Mejor racha</dt><dd>{model.best} días</dd></div><div><dt>Días activos</dt><dd>{model.days.size}</dd></div></dl>
    <section className="impact-card"><h2>Insignias · {recent.length} de {model.badges.length}</h2>
      {model.days.size===0 && <p>Tu primer recorrido GPS válido desbloqueará Primer paso.</p>}
      <div className="achievement-badges">{model.badges.map((badge,i) =>
        <button type="button" key={badge.id} className={badge.unlocked?'is-earned':''} onClick={()=>setOpen(badge.id)}>
          <Emblem index={i}/><strong>{badge.name}</strong><small>{badge.unlocked?'Desbloqueada':'Por desbloquear'}</small>
        </button>)}</div>
    </section>
    <Calendar now={now} days={model.days} />
    <section className="impact-card"><h2>Historial de logros</h2>{recent.length ? <ul className="achievement-recent">{recent.map(badge =>
      <li key={badge.id}><Award aria-hidden="true" /><span>{badge.name}</span><time dateTime={badge.date}>{date.format(new Date(badge.date!))}</time></li>)}</ul> :
      <p>Aquí aparecerán tus primeras insignias desbloqueadas.</p>}</section>
    <details className="impact-card"><summary>Niveles y reglas de experiencia</summary>
      <ul className="achievement-recent">{levels.map((level,i)=><li key={level.id}><Emblem index={i} level/><span><strong>{level.name}</strong><small>{level.description}</small></span>
        <span>{fmt.format(level.xp)} XP · {i<=model.index?'Desbloqueado':'Pendiente'}</span></li>)}</ul>
      <p>10 XP por recorrido válido y 5 XP por cada kilómetro completo acumulado. Los bonos semanales, mensuales y anuales aportan 25, 100 y 250 XP cuando existe evidencia de la actividad que completó la meta.</p>
      <p>Se requiere al menos 30 s de actividad y 30 m GPS fiables, equivalentes al 80 % o más de la distancia medida. Si corriges o eliminas recorridos, la experiencia, las insignias y los bonos verificables se recalculan.</p>
    </details>
    <section className="impact-card"><label className="achievement-toggle"><input type="checkbox" checked={achievements.celebrations} disabled={busy}
      onChange={async event=>{const enabled=event.target.checked;setBusy(true);setError('');try{await setAchievementCelebrations(enabled);}catch{setError('No se pudo guardar la preferencia.');}finally{setBusy(false);}}}/>
      Celebrar nuevos logros</label>{error&&<p role="alert">{error}</p>}</section>
    </>}
    {selected && <dialog ref={dialog} className="goal-editor achievement-detail" aria-label={selected.name} onCancel={()=>setOpen(undefined)}>
      <Emblem index={index}/><h2>{selected.name}</h2><p>{selected.description}.</p>
      <p>{selected.unlocked?'Desbloqueada':'Por desbloquear'} · {fmt.format(selected.actual)} de {fmt.format(selected.target)} {selected.unit}</p>
      <p>{selected.date ? date.format(new Date(selected.date)) : `Faltan ${fmt.format(Math.max(0,selected.target-selected.actual))} ${selected.unit}.`}</p>
      {selected.unlocked&&<Link to={`/impact/studio?type=badge&item=${selected.id}`}>Crear tarjeta de insignia</Link>}
      <button className="button button--quiet" type="button" onClick={()=>setOpen(undefined)}>Cerrar</button>
    </dialog>}
  </div>;
}
