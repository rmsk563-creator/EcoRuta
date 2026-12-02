import { ArrowLeft, ArrowRight, Bike, Clock3, CalendarDays, SlidersHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { emptyGoals, goalBounds, goalConfiguration, goalKinds, goalLimit, goalPeriods, goalProgress, validGoal,
  type Goal, type GoalKind, type GoalMode, type GoalPeriod } from '../data/goals';
import { useEcoRutaData } from '../state/DataContext';

const periodLabels = { week: 'Semana', month: 'Mes', year: 'Año' };
const modeLabels = { all: 'Combinado', walk: 'Caminata', bicycle: 'Bicicleta' };
const items = {
  distance: { label: 'Distancia sostenible', unit: 'km', icon: Bike },
  time: { label: 'Tiempo activo', unit: 'min', icon: Clock3 },
  days: { label: 'Constancia', unit: 'días', icon: CalendarDays },
};
const calendar = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'short', year: 'numeric' });
const number = (value: number) => value.toLocaleString('es-PE', { maximumFractionDigits: 2 });
const display = (value: number, kind: GoalKind) => kind === 'time' && value >= 60
  ? `${Math.floor(value / 60)} h ${number(value % 60)} min` : `${number(value)} ${items[kind].unit}`;
type Draft = Record<GoalKind, { active: boolean; target: string; mode: GoalMode }>;

function draft(goals: Goal[]): Draft {
  const row = (kind: GoalKind) => {
    const goal = goals.find(item => item.kind === kind);
    return { active: Boolean(goal), target: goal ? String(goal.target) : '', mode: goal?.mode ?? 'all' };
  };
  return { distance: row('distance'), time: row('time'), days: row('days') };
}

export function ImpactGoals() {
  const { goals = emptyGoals, trips, ready, saveGoals } = useEcoRutaData();
  const [period, setPeriod] = useState<GoalPeriod>('week');
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [open, setOpen] = useState(false);
  const [editorPeriod, setEditorPeriod] = useState<GoalPeriod>('week');
  const [editor, setEditor] = useState(() => draft([]));
  const [busy, setBusy] = useState(false);
  const [reset, setReset] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const lock = useRef(false);
  useEffect(() => {
    const update = () => setNow(new Date());
    const timer = window.setInterval(update, 30_000);
    document.addEventListener('visibilitychange', update);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', update); };
  }, []);
  useEffect(() => { if (open && !dialog.current?.open) dialog.current?.showModal?.(); }, [open]);
  const { start, end, goals: progress } = goalProgress(goals, trips, period, now, offset);

  function edit(value: GoalPeriod) {
    setEditorPeriod(value);
    setEditor(draft(goalConfiguration(goals, value, goalBounds(value, new Date())[0])));
    setError('');
    setReset(false);
  }
  function close() {
    if (lock.current) return;
    setOpen(false);
    trigger.current?.focus();
  }
  async function persist(next: Goal[]) {
    if (lock.current) return;
    if (!next.every(goal => validGoal(goal, editorPeriod))) { setError('Revisa las cantidades. Cada meta activa necesita un valor válido.'); return; }
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await saveGoals(editorPeriod, next);
      setPeriod(editorPeriod);
      setOffset(0);
      setNotice(next.length ? 'Metas actualizadas desde el periodo actual. Tu actividad acumulada se conserva.' : 'Metas desactivadas desde el periodo actual.');
      setOpen(false);
      trigger.current?.focus();
    } catch {
      setError('No pudimos guardar las metas. Inténtalo de nuevo.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return <section className="impact-card impact-goals" aria-labelledby="goals-title">
    <header><h2 id="goals-title">Mis objetivos</h2><button type="button" ref={trigger} className="button button--quiet"
      disabled={!ready} aria-haspopup="dialog" onClick={() => { edit(period); setOpen(true); }}>
      <SlidersHorizontal aria-hidden="true" /> Personalizar</button></header>
    <div className="impact-segments" role="group" aria-label="Periodo de objetivos">{goalPeriods.map(value =>
      <button type="button" key={value} aria-pressed={period === value} onClick={() => { setPeriod(value); setOffset(0); }}>
        {periodLabels[value]}</button>)}</div>
    <div className="impact-period">
      <button type="button" aria-label="Objetivos del periodo anterior" onClick={() => setOffset(n => n+1)}><ArrowLeft aria-hidden="true" /></button>
      <span><strong>{calendar.format(start)} – {calendar.format(new Date(+end-1))}</strong><small>{offset ? 'Historial de metas' : 'Periodo actual'}</small></span>
      <button type="button" aria-label="Objetivos del periodo siguiente" disabled={!offset} onClick={() => setOffset(n => n-1)}><ArrowRight aria-hidden="true" /></button>
    </div>
    {progress.length ? <div className="goal-overview">
      <svg className="goal-rings" viewBox="0 0 164 164" aria-hidden="true">
        {goalKinds.map((kind, index) => {
          const current = progress.find(item => item.kind === kind);
          const radius = 68-index*16;
          return <g key={kind} className={`goal-ring goal-ring--${kind}`}>
            <circle className="goal-ring-track" cx="82" cy="82" r={radius} />
            {current && current.percent > 0 && <circle className="goal-ring-fill" cx="82" cy="82" r={radius}
              pathLength={100} strokeDasharray={`${Math.min(current.percent,100)} 100`} />}
          </g>;
        })}
      </svg>
      <ul className="goal-progress">{progress.map(item => {
        const { label, icon: Icon } = items[item.kind];
        return <li key={item.id} className={`goal-ring--${item.kind}`}>
          <Icon aria-hidden="true" /><div><strong>{label}</strong><small>{modeLabels[item.mode]} · {display(item.actual,item.kind)} de {display(item.target,item.kind)}</small>
            <small>{item.achieved ? 'Meta cumplida' : `Restan ${display(item.remaining,item.kind)}`}</small></div>
          <b>{number(item.percent)} %</b>
        </li>;
      })}</ul>
    </div> : <p>{offset ? 'No había metas configuradas en este periodo.' : 'Elige una meta de distancia, tiempo activo o días con actividad.'}</p>}
    {notice && <p role="status">{notice}</p>}
    {progress.length > 0 && <Link to={`/impact/studio?type=goal&period=${period}&offset=${offset}`}>Crear tarjeta de meta</Link>}
    {open && <dialog className="goal-editor" ref={dialog} aria-labelledby="goal-editor-title" onCancel={event => { event.preventDefault(); close(); }}>
      <form onSubmit={event => { event.preventDefault(); void persist(goalKinds.flatMap(kind => editor[kind].active
        ? [{ kind, mode: editor[kind].mode, target: Number(editor[kind].target.replace(',','.')) }] : [])); }}>
        <header><h2 id="goal-editor-title">Personaliza tus metas</h2></header>
        <label>Periodo<select value={editorPeriod} onChange={event => edit(event.target.value as GoalPeriod)} disabled={busy}>
          {goalPeriods.map(value => <option key={value} value={value}>{periodLabels[value]}</option>)}</select></label>
        <p>Los cambios aplican desde el periodo actual. Los objetivos anteriores se conservan.</p>
        {goalKinds.map(kind => <fieldset key={kind} disabled={busy}>
          <legend>{items[kind].label}</legend>
          <label><input type="checkbox" checked={editor[kind].active} onChange={event =>
            setEditor({ ...editor, [kind]: { ...editor[kind], active: event.target.checked } })} /> Activar {items[kind].label.toLowerCase()}</label>
          {editor[kind].active && <div className="goal-editor-fields">
            <label>Objetivo ({items[kind].unit})<input inputMode={kind === 'distance' ? 'decimal' : 'numeric'}
              required value={editor[kind].target} placeholder={`Hasta ${goalLimit(editorPeriod,kind)}`} onChange={event =>
                setEditor({ ...editor, [kind]: { ...editor[kind], target: event.target.value } })} /></label>
            <label>Modalidad<select value={editor[kind].mode} onChange={event =>
              setEditor({ ...editor, [kind]: { ...editor[kind], mode: event.target.value as GoalMode } })}>
              {(Object.keys(modeLabels) as GoalMode[]).map(value => <option value={value} key={value}>{modeLabels[value]}</option>)}</select></label>
          </div>}
        </fieldset>)}
        {error && <p role="alert">{error}</p>}
        {reset && <div role="group" aria-label="Confirmar restablecimiento"><p>¿Desactivar todas las metas de este periodo y los siguientes?</p>
          <button type="button" className="button button--quiet" disabled={busy} onClick={() => void persist([])}>Confirmar restablecimiento</button></div>}
        <footer><button type="button" className="button button--quiet" disabled={busy} onClick={close}>Cancelar</button>
          <button type="button" className="button button--quiet" disabled={busy} onClick={() => setReset(!reset)}>Restablecer</button>
          <button type="submit" className="button button--primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button></footer>
      </form>
    </dialog>}
  </section>;
}
