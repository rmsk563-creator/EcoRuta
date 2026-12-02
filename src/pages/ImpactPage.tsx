import { ArrowLeft, ArrowRight, Leaf } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { calculateImpact, type ImpactMode, type ImpactPeriod } from '../data/impact';
import { CAR_CO2_KG_PER_KM, CAR_CO2_SOURCE_URL } from '../data/statistics';
import { useEcoRutaData } from '../state/DataContext';
import { WeeklyChallenges } from '../components/WeeklyChallenges';
import { ImpactGoals } from '../components/ImpactGoals';
import { AchievementSummary } from '../components/AchievementViews';
import './impact.css';
import './reports.css';

const periods = { week: 'Semana', month: 'Mes', year: 'Año', all: 'Histórico' } satisfies Record<ImpactPeriod, string>;
const modes = { all: 'Todos', walk: 'Caminata', bicycle: 'Bicicleta' } satisfies Record<ImpactMode, string>;
const charts = { measured: 'Distancia GPS', seconds: 'Tiempo activo', trips: 'Recorridos', co2: 'CO₂ estimado' } as const;
type Metric = keyof typeof charts;
const number = (n: number, digits = 1) => n.toLocaleString('es-PE', { maximumFractionDigits: digits });
const km = (n: number) => `${number(n / 1000, 2)} km`;
const time = (n: number) => n >= 3600 ? `${number(n / 3600)} h` : `${number(n / 60)} min`;
const co2 = (n: number | null) => n === null ? 'Sin estimación' : `${number(n, 3)} kg`;

export function ImpactPage() {
  const { trips, ready, error } = useEcoRutaData();
  const initialPeriod: unknown = useLocation().state?.period;
  const [period, setPeriod] = useState<ImpactPeriod>(initialPeriod === 'month' || initialPeriod === 'year' ? initialPeriod : 'week');
  const [mode, setMode] = useState<ImpactMode>('all');
  const [offset, setOffset] = useState(0);
  const [metric, setMetric] = useState<Metric>('measured');
  const [selected, setSelected] = useState<string>();
  const { summary, chart, label, running, previous, change } = useMemo(
    () => calculateImpact(trips, period, offset, mode), [trips, period, offset, mode]);
  const maximum = chart.reduce((max, point) => Math.max(max, point[metric] ?? 0), 0);
  const format = metric === 'measured' ? km : metric === 'seconds' ? time : metric === 'co2' ? co2 : number;
  const point = chart.find(entry => entry.key === selected);
  const measured = summary.trips > summary.legacy;
  return <div className="page impact-page">
    <header className="impact-heading"><h1>Tu impacto</h1><p>Tu movilidad sostenible en este dispositivo.</p></header>
    <ImpactGoals />
    {ready && !error && <WeeklyChallenges trips={trips} />}
    <AchievementSummary />
    <nav className="impact-card report-links" aria-label="Informes y tarjetas">
      <Link to="/impact/calculator">Calculadora ambiental</Link>
      <Link to="/impact/reports">Mis informes</Link>
      <Link to="/impact/studio">Estudio creativo</Link>
    </nav>
    <div className="impact-filters" aria-label="Filtros de impacto">
      <div className="impact-segments" role="group" aria-label="Periodo">{(Object.keys(periods) as ImpactPeriod[]).map(value =>
        <button type="button" key={value} aria-pressed={period === value} onClick={() => {
          setPeriod(value); setOffset(0); setSelected(undefined);
        }}>{periods[value]}</button>)}</div>
      <div className="impact-period">
        {period !== 'all' && <button type="button" aria-label="Periodo anterior" onClick={() => { setOffset(offset + 1); setSelected(undefined); }}><ArrowLeft /></button>}
        <span><strong>{label}</strong>{running && <small>En curso</small>}</span>
        {period !== 'all' && <button type="button" aria-label="Periodo siguiente" disabled={!offset} onClick={() => { setOffset(offset - 1); setSelected(undefined); }}><ArrowRight /></button>}
      </div>
      <div className="impact-segments" role="group" aria-label="Modalidad">{(Object.keys(modes) as ImpactMode[]).map(value =>
        <button type="button" key={value} aria-pressed={value === mode} onClick={() => { setMode(value); setSelected(undefined); }}>{modes[value]}</button>)}</div>
    </div>
    {!ready ? <p role="status">Cargando tus recorridos…</p> : error && !trips.length ? <p role="alert">{error}</p> :
      !summary.trips ? <section className="impact-card impact-empty"><Leaf aria-hidden="true" /><h2>Sin recorridos en este periodo</h2>
        <p>Los recorridos que guardes aparecerán aquí. Prueba otro periodo o modalidad.</p><Link to="/history">Ver historial</Link></section> : <>
        <section className="impact-hero"><Leaf aria-hidden="true" /><div><h2>CO₂ evitado estimado</h2><strong>{co2(summary.co2)}</strong>
          <p>{summary.co2 === null ? 'Sin distancia GPS válida con sustitución de automóvil confirmada.' : `${km(summary.eligible)} con sustitución de automóvil confirmada.`}</p></div></section>
        <dl className="impact-metrics">
          <div><dt>Distancia GPS</dt><dd>{measured ? km(summary.measured) : 'Sin medición'}</dd></div>
          <div><dt>Tiempo activo GPS</dt><dd>{measured ? time(summary.seconds) : 'Sin medición'}</dd></div>
          <div><dt>Recorridos guardados</dt><dd>{summary.trips}</dd></div>
          <div><dt>Días con actividad</dt><dd>{summary.days}</dd></div>
          {summary.speed !== null && <div><dt>Velocidad media GPS</dt><dd>{number(summary.speed)} km/h</dd></div>}
        </dl>
        <section className="impact-card"><h2>Caminata y bicicleta</h2>
          {measured ? <><div className="impact-split" aria-hidden="true"><i style={{ flexGrow: summary.walk }} /><i style={{ flexGrow: summary.bicycle }} /></div>
            <ul className="impact-key"><li>Caminata <b>{km(summary.walk)}</b></li><li>Bicicleta <b>{km(summary.bicycle)}</b></li></ul></> :
            <p>Hay recorridos guardados, pero todavía faltan mediciones GPS.</p>}
        </section>
        <section className="impact-card"><h2>{period === 'year' ? 'Evolución mensual' : 'Evolución de tu actividad'}</h2>
          <label className="impact-chart-select">Métrica <select value={metric} onChange={event => { setMetric(event.target.value as Metric); setSelected(undefined); }}>
            {(Object.keys(charts) as Metric[]).map(key => <option key={key} value={key}>{charts[key]}</option>)}</select></label>
          {maximum > 0 ? <div className="impact-chart" aria-label={charts[metric]}>{chart.map(entry =>
            <button type="button" key={entry.key} aria-pressed={entry.key === selected}
              aria-label={`${entry.label}, ${entry[metric] === null ? 'Sin estimación' : format(entry[metric])}`}
              onClick={() => setSelected(entry.key)}>
              <span className="impact-plot"><i style={{ height: `${Math.max(0, (entry[metric] ?? 0) / maximum * 100)}%` }} /></span>
              <small>{entry.label}</small>
            </button>)}</div> : <p>Sin valores disponibles para esta métrica.</p>}
          {point && <p role="status">{point.label} · {point[metric] === null ? 'Sin estimación' : format(point[metric])}</p>}
        </section>
        {previous && <section className="impact-card"><h2>Comparación de distancia GPS</h2>
          <p>{running ? 'Periodo en curso frente al periodo anterior completo.' : 'Dos periodos completos.'}</p>
          <p>{measured ? km(summary.measured) : 'Sin medición'} <span aria-hidden="true">·</span> Anterior: {previous.measured > 0 ? km(previous.measured) : 'sin distancia GPS'}</p>
          {change !== null && <p><strong>{change > 0 ? '+' : ''}{number(change)} %</strong> respecto al periodo anterior</p>}
        </section>}
      </>}
    <details className="impact-card impact-method"><summary>Metodología ambiental</summary>
      <p>La estimación multiplica la distancia GPS válida de recorridos que confirmaste que sustituyeron un viaje en automóvil por {number(CAR_CO2_KG_PER_KM)} kg de CO₂/km. Este factor es aproximado.</p>
      <p>Medimos distancia y tiempo activo a partir de recorridos GPS. Los registros anteriores con valores estimados cuentan en el historial y en los días con actividad. La velocidad media usa la distancia y el tiempo activo de recorridos con al menos 30 m, 30 s y un 80 % de distancia fiable.</p>
      {summary.trips > 0 && <p>{summary.legacy} con distancia estimada · {summary.insufficient} con distancia GPS válida insuficiente · {summary.confirmed} con sustitución confirmada · {summary.unconfirmed} sin confirmar · {summary.excluded} que no sustituyeron un viaje.</p>}
      <a href={CAR_CO2_SOURCE_URL} target="_blank" rel="noreferrer">Referencia metodológica del MTC</a>
    </details>
  </div>;
}
