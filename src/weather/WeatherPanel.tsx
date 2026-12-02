import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Cloud, CloudRain, CloudSun, Sun, X } from 'lucide-react';
import { ExternalLinkAnchor } from '../components/ExternalLinkAnchor';
import { forecastDays, isZone, weatherAdvice, zones, type Forecast, type Zone } from './model';
import './weather.css';

const url = import.meta.env.VITE_ENVIRONMENT_API_URL?.replace(/\/$/, '');
const configured = typeof url === 'string' && (/^https:\/\//.test(url) ||
  (import.meta.env.DEV && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(url)));
const hour = 3_600_000;
const cache = new Map<Zone, Forecast>();
export const forecastCacheChanged = 'ecoruta:forecast-cached';
export function readLatestForecast() {
  const latest = [...cache.entries()].sort((a,b) => b[1].checkedAt-a[1].checkedAt)[0];
  return latest ? { zone: latest[0], value: latest[1] } : undefined;
}
const cooldown = new Map<Zone, number>();
const pending = new Map<Zone, { promise: Promise<Forecast>; controller: AbortController; users: number }>();
const localTime = new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', timeStyle: 'short' });
const localDate = new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', dateStyle: 'medium', timeStyle: 'short' });
const weekday = new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', weekday: 'long' });
const formatHour = (s: string) => localTime.format(new Date(s));
const stations = 'https://www.senamhi.gob.pe/main.php?p=calidad-del-aire';
const officialForecast = 'https://www.senamhi.gob.pe/?p=pronostico-lima';

function subscribe(zone: Zone, result: (data?: Forecast) => void) {
  const data = cache.get(zone);
  const now = Date.now();
  if ((data && data.expires > now) || (cooldown.get(zone) ?? 0) > now) {
    result(data);
    return () => {};
  }
  let task = pending.get(zone);
  if (!task) {
    const controller = new AbortController();
    const timeout = AbortSignal.timeout(15_000);
    const promise = fetch(`${url}/v1/weather?zone=${zone}`, {
      signal: AbortSignal.any([controller.signal, timeout]), credentials: 'omit', referrerPolicy: 'no-referrer',
    }).then(async response => {
      const delay = Number(response.headers.get('Retry-After'));
      if (delay > 0) cooldown.set(zone, Date.now() + delay * 1000);
      if (!response.ok) throw new Error('Weather unavailable');
      const forecast = await response.json() as Forecast;
      if (!forecast.steps?.length || !Number.isFinite(forecast.expires)) throw new Error('Invalid forecast');
      if (!controller.signal.aborted) {
        cache.set(zone, forecast);
        window.dispatchEvent(new Event(forecastCacheChanged));
      }
      return forecast;
    }).catch(error => {
      if (!controller.signal.aborted && (cooldown.get(zone) ?? 0) < Date.now()) cooldown.set(zone, Date.now() + 60_000);
      throw error;
    }).finally(() => {
      if (pending.get(zone)?.controller === controller) pending.delete(zone);
    });
    task = { promise, controller, users: 0 };
    pending.set(zone, task);
  }
  const subscription = task;
  subscription.users++;
  let active = true;
  void subscription.promise.then(value => { if (active) result(value); }, () => {
    if (active) result(cache.get(zone));
  });
  return () => {
    active = false;
    subscription.users--;
    queueMicrotask(() => {
      if (!subscription.users && pending.get(zone) === subscription) {
        pending.delete(zone);
        subscription.controller.abort();
      }
    });
  };
}

function condition(symbol = '') {
  const code = symbol.replace(/_(day|night|polartwilight)$/, '');
  if (code === 'clearsky') return { Icon: Sun, label: 'Despejado' };
  if (code === 'fair' || code === 'partlycloudy') return { Icon: CloudSun, label: code === 'fair' ? 'Mayormente despejado' : 'Parcialmente nublado' };
  if (code === 'cloudy' || code === 'fog') return { Icon: Cloud, label: code === 'fog' ? 'Niebla' : 'Nublado' };
  if (code.includes('rain')) return { Icon: CloudRain, label: code.includes('thunder') ? 'Lluvia con tormenta' : 'Lluvia' };
  return { Icon: Cloud, label: undefined };
}

function initialZone(): Zone {
  try {
    const saved = localStorage.getItem('ecoruta.weather.zone') ?? '';
    if (isZone(saved)) return saved;
  } catch { /* Storage may be unavailable in private browsing. */ }
  return 'lima';
}

const degrees = (value?: number) => value === undefined ? '—' : `${Math.round(value)}°`;

export function WeatherPanel({ compact = false, selectedZone }: { compact?: boolean; selectedZone?: Zone }) {
  const [zone, setZone] = useState(() => selectedZone ?? initialZone());
  const [attempt, setAttempt] = useState(0);
  const [opened, setOpened] = useState(false);
  const [clock, setClock] = useState(Date.now);
  const [resolution, setResolution] = useState<{ zone: Zone; attempt: number; data?: Forecast }>();
  const dialog = useRef<HTMLDialogElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => configured ? subscribe(zone, data => setResolution({ zone, attempt, data })) : undefined, [zone, attempt]);
  useEffect(() => {
    if (!configured) return;
    const timer = window.setInterval(() => setClock(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const now = Math.max(clock, resolution?.data?.checkedAt ?? 0);
  const entry = resolution?.zone === zone ? resolution.data : cache.get(zone);
  const data = entry && now - entry.expires <= 24 * hour ? entry : undefined;
  const current = data?.steps.filter(step => Date.parse(step.time) <= now).at(-1) ?? data?.steps[0];
  const stale = Boolean(data && (data.stale || data.expires <= now));
  const loading = configured && (resolution?.zone !== zone || resolution.attempt !== attempt);
  const { Icon, label } = condition(current?.symbol);
  const hourly = current && data ? data.steps.filter(step => Date.parse(step.time) >= Date.parse(current.time) &&
    Date.parse(step.time) < Date.parse(current.time) + 24 * hour) : [];
  const daily = current && data ? forecastDays(data.steps, current.time) : [];
  if (compact && !configured) return null;

  return <>
    <button ref={button} type="button" className={`weather-trigger${compact ? ' weather-trigger--map' : ''}`}
      aria-haspopup="dialog" aria-label={compact ? `Clima en ${zones[zone].name}${label ? `, ${label}` : ''}` : undefined}
      onClick={() => setOpened(true)}>
      <Icon aria-hidden="true" />
      <span><strong>{current?.temperature !== undefined ? degrees(current.temperature) : 'Clima y aire'}</strong>
        {!compact && <small>{zones[zone].name}{label ? ` · ${label}` : ''}{current ? ` · ${formatHour(current.time)}` : ''}</small>}
        {compact && label && <small>{label}</small>}
        {stale && <small>Desactualizado</small>}
      </span>
      {!compact && <ChevronRight aria-hidden="true" />}
    </button>
    {opened && <dialog ref={element => {
      dialog.current = element;
      if (element && !element.open) element.showModal?.();
    }} className="weather-dialog" aria-label="Clima y calidad del aire" onClose={() => {
      setOpened(false);
      button.current?.focus();
    }}>
      <header className="weather-heading"><h2>Clima y aire</h2>
        <button type="button" className="button button--quiet" aria-label="Cerrar clima" onClick={() => dialog.current?.close()}><X /></button>
      </header>
      <label className="weather-zone">Zona del pronóstico
        <select value={zone} onChange={({ target }) => {
          if (!isZone(target.value)) return;
          setZone(target.value);
          try { localStorage.setItem('ecoruta.weather.zone', target.value); } catch { /* Optional preference. */ }
        }}>{Object.entries(zones).map(([id, item]) => <option key={id} value={id}>{item.name}</option>)}</select>
      </label>
      {loading && !current && <div className="weather-skeleton" role="status" aria-label="Cargando pronóstico" />}
      {current && data && <>
        <section className="weather-hero">
          <Icon aria-hidden="true" /><strong>{degrees(current.temperature)}</strong>
          <div>{label}<small>{zones[zone].name} · {localDate.format(new Date(current.time))}</small>
            {current.feelsLike !== undefined && <small>Sensación térmica {degrees(current.feelsLike)}</small>}</div>
        </section>
        {stale && <p role="status">Pronóstico guardado · desactualizado</p>}
        <h3>Próximas horas</h3>
        <ul className="weather-hours" aria-label="Pronóstico por horas" tabIndex={0}>{hourly.map(step => {
          const item = condition(step.symbol);
          return <li key={step.time}><time dateTime={step.time}>{formatHour(step.time)}</time>
            <item.Icon aria-hidden="true" /><strong>{degrees(step.temperature)}</strong>
            {item.label && <small>{item.label}</small>}</li>;
        })}</ul>
        {daily.length > 0 && <><h3>Próximos días</h3><ul className="weather-days">{daily.map(({ sample, low, high }) =>
          <li key={sample.time}><span>{weekday.format(new Date(sample.time))}</span>
            <span>{low !== undefined ? `Mín. ${degrees(low)} · Máx. ${degrees(high)}` :
              sample.temperature !== undefined ? `${degrees(sample.temperature)} a las ${formatHour(sample.time)}` : 'Temperatura sin datos'}</span></li>)}</ul></>}
        <dl className="weather-metrics">
          {current.humidity !== undefined && <div><dt>Humedad</dt><dd>{current.humidity} %</dd></div>}
          {current.wind !== undefined && <div><dt>Viento</dt><dd>{current.wind} m/s{current.bearing !== undefined && ` · desde ${current.bearing}°`}</dd></div>}
          {(current.rain1h ?? current.rain6h) !== undefined && <div><dt>Precipitación · {current.rain1h !== undefined ? '1 h' : '6 h'}</dt><dd>{current.rain1h ?? current.rain6h} mm</dd></div>}
          {current.uv !== undefined && <div><dt>UV de cielo despejado</dt><dd>{current.uv}</dd></div>}
        </dl>
        {weatherAdvice(current, stale).map(message => <p key={message} className="weather-advice">{message}</p>)}
        <p className="weather-source">Pronóstico modelado para una zona de referencia. Emisión: {localDate.format(new Date(data.updatedAt))}. Consulta: {localDate.format(data.checkedAt)} (Lima).
          Datos de <ExternalLinkAnchor href="https://www.met.no/en">MET Norway</ExternalLinkAnchor>, <ExternalLinkAnchor href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</ExternalLinkAnchor>. EcoRuta traduce y resume los datos.</p>
      </>}
      {!loading && !current && <p role="status">El pronóstico modelado no está disponible. Puedes consultar el pronóstico oficial de Lima.</p>}
      {configured && <button type="button" className="button button--quiet" disabled={loading} onClick={() => setAttempt(n => n + 1)}>Comprobar actualizaciones</button>}
      <section className="weather-air"><h3>Calidad del aire</h3><p>Consulta las estaciones y los avisos oficiales de Lima y Callao.</p>
        <ExternalLinkAnchor href={stations}>Calidad del aire · SENAMHI</ExternalLinkAnchor>
        <ExternalLinkAnchor href={officialForecast}>Pronóstico oficial de Lima</ExternalLinkAnchor>
      </section>
    </dialog>}
  </>;
}
