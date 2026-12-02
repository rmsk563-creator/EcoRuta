import { CornerUpLeft, CornerUpRight, ArrowUp, LocateFixed, Map, Pause, Play, Square, Volume2, VolumeX, LoaderCircle } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { movingHeading, watchForegroundGps, type ForegroundFix } from '../../navigation/foregroundGps';
import { setNativeActivityPhase, setNativeNavigationVoice, supportsNativeNavigation, suspendNativeNavigation, watchNativeNavigation } from '../../navigation/nativeNavigation';
import type { NavigationEngine } from '../../navigation/navigationEngine';
import { GuidanceEvidence, ManeuverVoice } from '../../navigation/guidance';
import { Reroute } from '../../navigation/reroute';
import { calculateRoute } from '../../services/geoapify/client';
import { GeoapifyError, getGeoapifyErrorMessage } from '../../services/geoapify/errors';
import { keepNavigationAwake, navigationFeedback, navigationVoice, readNavigationOption, supportsVoice, supportsAwake, writeNavigationOption } from '../../navigation/navigationPlatform';
import { ExternalLinkAnchor } from '../ExternalLinkAnchor';
import { formatDistance, formatDuration } from '../../utils/format';
import { MapErrorBoundary } from './MapErrorBoundary';
import './navigationView.css';

const MapCanvas = lazy(() => import('./MapCanvas').then((module) => ({ default: module.MapCanvas })));
export type SessionView = NonNullable<Awaited<ReturnType<NavigationEngine['read']>>>;

interface Props {
  engine: NavigationEngine;
  view: SessionView;
  update: (view: SessionView) => void;
  onClose: () => void;
  theme: 'dark' | 'light';
  recovered: boolean;
}

export function NavigationView({ engine, view, update, onClose, theme, recovered }: Props) {
  const { session, estimatedRemainingMeters, estimatedArrivalAt, estimatedRemainingSeconds } = view;
  const { id, status, route, endpoints } = session;
  const [fix, setFix] = useState<ForegroundFix | null>(null);
  const [gps, setGps] = useState('Buscando señal GPS…');
  const [error, setError] = useState('');
  const [mapError, setMapError] = useState('');
  const [offline, setOffline] = useState(!navigator.onLine);
  const [routeOnly, setRouteOnly] = useState(!navigator.onLine);
  const [offRoute, setOffRoute] = useState(false);
  const retryBlock = useRef<'deviation' | 'quota' | null>(null);
  const [camera, setCamera] = useState<'follow' | 'overview' | 'free'>('follow');
  const [tilted, setTilted] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const action = useRef(false);
  const revision = session.routeRevision ?? 0;
  const routes = useMemo(() => [route], [id, revision]);
  const evidence = useMemo(() => new GuidanceEvidence(), [id, revision]);
  const optimization = route.optimization;
  const reroute = useMemo(() => new Reroute(engine, (origin, destination, mode, signal) =>
    calculateRoute(origin, destination, mode, signal, optimization)), [engine, id, optimization]);
  const voice = useMemo(() => new ManeuverVoice(navigationVoice), [id]);
  const [sound, setSound] = useState(false);
  const soundRef = useRef(sound);
  soundRef.current = sound;
  const nativeWatch = useRef<Awaited<ReturnType<typeof watchNativeNavigation>> | null>(null);
  const nativeSetup = useRef<Promise<unknown> | null>(null);
  const [trackingEpoch, restartTracking] = useState(0);
  const [nativeTracking, setNativeTracking] = useState(false);
  const latestSession = useRef(session);
  latestSession.current = session;
  useEffect(() => () => {
    if (supportsNativeNavigation) void Promise.resolve(nativeSetup.current)
      .then(() => suspendNativeNavigation(id)).catch(() => undefined);
  }, [id]);
  const [awake, setAwake] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [recalculating, setRecalculating] = useState(false);
  const [routeNotice, setRouteNotice] = useState('');
  const active = status === 'active';
  useEffect(() => {
    let live = true;
    void Promise.all([readNavigationOption('voice'), readNavigationOption('awake')]).then(([sound, awake]) => {
      if (live) { setSound(sound); setAwake(awake); }
    }).catch(() => { if (live) setError('No se pudieron leer las preferencias de navegación.'); });
    return () => { live = false; };
  }, []);

  useEffect(() => {
    if (active && supportsNativeNavigation) void setNativeNavigationVoice(id, sound).catch(() => undefined);
  }, [active, id, sound]);

  useEffect(() => {
    if (!active || !awake || !supportsAwake) return;
    let live = true;
    let release: (() => Promise<void>) | undefined;
    void keepNavigationAwake().then((unlock) => {
      if (live) release = unlock;
      else void unlock().catch(() => undefined);
    }).catch(() => { if (live) setError('Este dispositivo no pudo mantener la pantalla encendida.'); });
    return () => { live = false; void release?.().catch(() => undefined); };
  }, [active, awake]);

  useEffect(() => {
    const connectivity = () => {
      setOffline(!navigator.onLine);
      if (!navigator.onLine) {
        reroute.cancel();
        setRecalculating(false);
      } else {
        setMapError('');
        setRouteOnly(false);
        if (retryBlock.current === 'deviation') retryBlock.current = null;
      }
    };
    window.addEventListener('online', connectivity);
    window.addEventListener('offline', connectivity);
    return () => {
      window.removeEventListener('online', connectivity);
      window.removeEventListener('offline', connectivity);
    };
  }, [reroute]);

  useEffect(() => {
    if (!active) return;
    let alive = true;
    let stop: (() => Promise<void>) | undefined;
    let last = 0;
    let observation = 0;
    evidence.reset();
    setArrived(false);
    setOffRoute(false);
    setFix(null);
    setGps('Buscando señal GPS…');
    const storageError = () => {
      if (alive) setError('No se pudo guardar la sesión en este dispositivo.');
    };
    const refresh = async () => {
      const next = await engine.read();
      if (alive && next) update(next);
    };
    const gpsError = (reason: unknown) => {
      if (!alive) return;
      last = 0;
      observation++;
      setArrived(false);
      setOffRoute(false);
      evidence.reset();
      reroute.cancel();
      setRecalculating(false);
      voice.cancel();
      void engine.interruptGps(id).catch(storageError);
      setFix(null);
      const code = typeof reason === 'object' && reason && 'code' in reason ? String(reason.code) : '';
      setGps(['1', 'OS-PLUG-GLOC-0003'].includes(code)
        ? 'Permiso de ubicación rechazado. Revísalo en Ajustes.' : 'Ubicación no disponible.');
    };
    const handleFix = async (position: ForegroundFix) => {
      if (!supportsNativeNavigation && (!alive || document.hidden)) return;
      const sequence = ++observation;
      try {
        const result = await engine.ingest(id, position, supportsNativeNavigation ? 'native' : undefined);
        if (supportsNativeNavigation && (!alive || document.hidden || Date.now() - position.timestamp > 10_000)) {
          if (result.accepted) last = position.timestamp;
          return;
        }
        if (!alive || sequence !== observation) return;
        if (result.accepted) {
          last = position.timestamp;
          setFix(position);
          const next = await engine.read();
          if (!alive || sequence !== observation || !next) return;
          update(next);
          if ((next.session.routeRevision ?? 0) !== revision) return;
          const destination = next.session.endpoints?.destination.coordinates;
          const outside = result.deviationMeters !== null && result.deviationMeters > Math.max(25, position.accuracy);
          setGps(outside ? 'Estás fuera de la ruta prevista.' : '');
          if (!destination) return;
          const verdict = evidence.observe(position, result.deviationMeters, destination,
            next.estimatedRemainingMeters, next.estimatedArrivalAt !== null);
          setArrived(verdict.arrived);
          setOffRoute(verdict.offRoute);
          if (!outside) {
            if (retryBlock.current === 'deviation') retryBlock.current = null;
            reroute.cancel();
            setRecalculating(false);
            setRouteNotice('');
          }
          const checkpoint = next.session;
          if (action.current || !verdict.offRoute || !navigator.onLine || reroute.running || retryBlock.current) return;
          if ((checkpoint.rerouteAttempts ?? 0) >= 5) {
            setRouteNotice('Se alcanzó el límite de recálculos para este recorrido.');
            return;
          }
          if (checkpoint.rerouteAt !== undefined && Date.now() - checkpoint.rerouteAt < 45_000) return;
          setRecalculating(true);
          setNativeActivityPhase(id, 'recalculating');
          setRouteNotice('');
          voice.cancel();
          try {
            const replacement = await reroute.run(id, revision, position, destination, checkpoint.route.mode);
            if (alive && replacement) {
              setCamera('follow');
              setGps('Esperando posición sobre la ruta nueva…');
              update(replacement);
            }
          } catch (failure) {
            if (alive) {
              retryBlock.current = failure instanceof GeoapifyError && ['quota', 'rate_limit', 'configuration'].includes(failure.code)
                ? 'quota' : 'deviation';
              setRouteNotice(getGeoapifyErrorMessage(failure) || 'Se conserva la ruta anterior.');
            }
          } finally {
            if (alive && !reroute.running) {
              setRecalculating(false);
              setNativeActivityPhase(id, 'settled');
            }
          }
        } else if (position.accuracy > 35) {
          gpsError(null);
          setArrived(false);
          setGps('GPS impreciso. Esperando mejor señal.');
        }
      } catch (reason) {
        if (supportsNativeNavigation) throw reason;
        storageError();
      }
    };
    if (supportsNativeNavigation) {
      let previousError: string | undefined;
      const setup = Promise.resolve(nativeSetup.current).then(async () => {
        if (!alive) return;
        const watch = await watchNativeNavigation(latestSession.current, soundRef.current, handleFix, (state) => {
          if (!alive) return;
          setNativeTracking(state.tracking);
          if (state.truncated) setRouteNotice('Parte del trazado GPS no se pudo recuperar.');
          if (state.arrived) setArrived(true);
          if (state.error === previousError) return;
          previousError = state.error;
          if (state.error === 'denied') gpsError({ code: 1 });
          else if (state.error === 'unavailable') gpsError(null);
          else if (state.error === 'approximate') setGps('Ubicación aproximada. Activa Ubicación exacta en Ajustes.');
          else if (state.error === 'storage') setError('El GPS se detuvo porque no se pudo guardar el registro local.');
        }, storageError);
        if (alive) nativeWatch.current = watch;
        else await watch.close();
      }).catch(() => { if (alive) setError('No se pudo iniciar el seguimiento GPS nativo.'); });
      nativeSetup.current = setup;
    } else void watchForegroundGps(handleFix, gpsError).then((cancel) => {
      if (alive) stop = cancel;
      else void cancel().catch(() => undefined);
    }, gpsError);
    const visibility = () => {
      if (!document.hidden) return;
      reroute.cancel();
      if (supportsNativeNavigation) {
        setRecalculating(false);
        return;
      }
      voice.cancel();
      void engine.pause(id).then((next) => {
        if (alive && next) update(next);
      }, storageError);
    };
    document.addEventListener('visibilitychange', visibility);
    visibility();
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      nativeWatch.current?.poll();
      if (!supportsNativeNavigation && last && Date.now() - last > 10_000) {
        gpsError(null);
        setArrived(false);
        setGps('Se perdió la señal GPS.');
      }
      void refresh().catch(storageError);
    }, 1000);
    return () => {
      alive = false;
      reroute.cancel();
      voice.cancel();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', visibility);
      void stop?.().catch(() => undefined);
      const watch = nativeWatch.current;
      nativeWatch.current = null;
      void watch?.close().catch(() => undefined);
    };
  }, [active, engine, id, update, revision, evidence, reroute, voice, trackingEpoch]);

  useEffect(() => {
    if (confirm) dialog.current?.showModal();
    else dialog.current?.close();
  }, [confirm]);

  async function transition(kind: 'pause' | 'resume' | 'finish') {
    if (action.current) return;
    action.current = true;
    setBusy(true);
    setError('');
    try {
      reroute.cancel();
      voice.cancel();
      setRecalculating(false);
      if (supportsNativeNavigation && kind !== 'resume') {
        await nativeSetup.current;
        await suspendNativeNavigation(id, true);
        await nativeWatch.current?.flush();
        setNativeTracking(false);
      }
      const next = await (kind === 'finish' ? engine.finish(id, arrived) : engine[kind](id));
      if (next) {
        if (kind === 'pause') setNativeActivityPhase(id, 'paused');
        if (kind === 'finish') setNativeActivityPhase(id, 'finished');
        update(next);
        navigationFeedback();
      }
      if (kind === 'finish') setConfirm(false);
    } catch {
      setError('No se pudo guardar el cambio. Puedes intentarlo de nuevo.');
      if (supportsNativeNavigation && active) restartTracking((epoch) => epoch + 1);
    }
    finally { action.current = false; setBusy(false); }
  }

  const traveledOnRoute = route.distanceMeters - estimatedRemainingMeters;
  const stepIndex = active && fix && !gps && !recalculating && estimatedArrivalAt !== null
    ? route.maneuvers?.findIndex((step) => step.atMeters >= traveledOnRoute - 4) ?? -1 : -1;
  const next = route.maneuvers?.[stepIndex];
  const Direction = next?.type?.includes('left') ? CornerUpLeft
    : next?.type?.includes('right') ? CornerUpRight : next?.type === 'straight' ? ArrowUp : null;
  const arrival = active && fix && !gps ? estimatedArrivalAt : null;
  const maneuverDistance = next ? Math.max(0, next.atMeters - traveledOnRoute) : null;
  useEffect(() => {
    if (supportsNativeNavigation) return;
    voice.updateRoute(revision);
    if (!active || !sound || gps || recalculating) { voice.cancel(); return; }
    if (arrived) voice.arrival();
    else if (next && maneuverDistance !== null) voice.announce(stepIndex, next.text, maneuverDistance, route.mode);
  }, [active, sound, gps, recalculating, arrived, next, maneuverDistance, stepIndex, route.mode, revision, voice]);

  async function toggleSound() {
    const enabled = !sound;
    if (!enabled) voice.cancel();
    try {
      await writeNavigationOption('voice', enabled);
      if (supportsNativeNavigation) await setNativeNavigationVoice(id, enabled);
      setSound(enabled);
      navigationFeedback();
    } catch { setError('No se pudo guardar la preferencia de voz.'); }
  }

  return (
    <section className="navigation-view" aria-label="Navegación EcoRuta">
      <MapErrorBoundary><Suspense fallback={<p>Cargando mapa…</p>}>
        <MapCanvas key={String(routeOnly)} routeOnly={routeOnly} theme={theme} origin={revision === 0 ? endpoints?.origin ?? null : null} destination={endpoints?.destination ?? null}
          userLocation={active ? fix : null} routes={routes} selectedMode={route.mode} activeEndpoint="destination"
          navigation={{ camera, onManualMove: () => setCamera('free'), progress: session.routePositionMeters,
            heading: active ? movingHeading(fix) : null, tilted,
            speed: active ? fix?.speed ?? null : null, nextMeters: maneuverDistance }}
          onMapSelect={() => undefined} onError={(message) => {
            if (!navigator.onLine) setRouteOnly(true);
            else setMapError(message);
          }} />
      </Suspense></MapErrorBoundary>
      <header className="navigation-view__lead" data-arrived={active && arrived} data-status={status}>
        {Direction && <Direction aria-hidden="true" />}
        <div>
          <small>{status === 'finished' ? 'Recorrido finalizado' : status === 'paused' ? (recovered ? 'Sesión recuperada · Pausada' : 'Sesión pausada') : maneuverDistance !== null ? (maneuverDistance <= 5 ? 'Ahora' : formatDistance(maneuverDistance, 'metric')) : 'Navegación en curso'}</small>
          <h1>{next?.text ?? endpoints?.destination.label ?? 'Tu recorrido'}</h1>
          {next?.street && !next.text.toLocaleLowerCase().includes(next.street.toLocaleLowerCase()) && <p>{next.street}</p>}
          {active && <p role="status">{recalculating ? <><LoaderCircle className="spin" aria-hidden="true" /> Recalculando ruta…</> : gps || (!next ? 'Sin indicación disponible.' : '')}</p>}
          {active && nativeTracking && <p className="navigation-view__connection"><LocateFixed aria-hidden="true" /> GPS activo con pantalla bloqueada</p>}
          {offline && <p className="navigation-view__connection" role="status">
            {offRoute ? 'Sin conexión · No se puede recalcular' : 'Sin conexión. El trazado sigue disponible.'}
          </p>}
          {routeNotice && <p role="status">{routeNotice}</p>}
          {active && arrived && <p role="status">Estás cerca de tu destino.</p>}
          {mapError && !offline && <p role="status">{mapError}</p>}
        </div>
      </header>
      <div className="navigation-view__bottom">
        {status !== 'finished' && <div className="navigation-view__camera">
          {supportsVoice && <button className="button button--quiet" type="button" aria-label="Indicaciones por voz" aria-pressed={sound} onClick={() => void toggleSound()}>{sound ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}</button>}
          <button className="button button--quiet navigation-view__perspective" type="button" aria-label="Perspectiva inclinada" aria-pressed={tilted}
            disabled={!fix || !active} onClick={() => { setTilted(!tilted); setCamera('follow'); }}>{tilted ? '3D' : '2D'}</button>
          <button className="button button--quiet" type="button" aria-label="Ruta completa" aria-pressed={camera === 'overview'} onClick={() => setCamera('overview')}><Map aria-hidden="true" /> <span className="navigation-view__route-label">Ruta completa</span></button>
          <button className="button button--quiet" type="button" aria-pressed={camera === 'follow'} disabled={!fix || !active} onClick={() => setCamera('follow')}><LocateFixed aria-hidden="true" /> Centrar</button>
        </div>}
        <div className="navigation-view__credits" aria-label="Créditos del mapa">
          <span>Powered by <ExternalLinkAnchor href="https://www.geoapify.com/">Geoapify</ExternalLinkAnchor></span>
          <ExternalLinkAnchor href="https://openmaptiles.org/">© OpenMapTiles</ExternalLinkAnchor>
          <ExternalLinkAnchor href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</ExternalLinkAnchor>
        </div>
        <div className="navigation-view__panel">
          {error && <p role="alert">{error}</p>}
          <dl>
            {status !== 'finished' && <><div><dt>Restante estimado</dt><dd>{formatDistance(estimatedRemainingMeters, 'metric')}</dd></div>
              <div><dt>Tiempo estimado</dt><dd>{arrival === null ? '—' : formatDuration(estimatedRemainingSeconds)}</dd></div></>}
            <div><dt>{status === 'finished' ? 'Medida por GPS' : 'Recorrido GPS'}</dt><dd>{formatDistance(session.gpsDistanceMeters, 'metric')}</dd></div>
          </dl>
          <p>{arrival !== null ? `Llegada ${new Date(arrival).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })} · ` : ''}Tiempo activo: {formatDuration(session.activeMs / 1000)}</p>
          <div className="navigation-view__actions">
            {status === 'finished' ? <button className="button button--primary" type="button" onClick={onClose}>Volver al mapa</button> : <>
              <button className="button button--primary" type="button" disabled={busy} onClick={() => void transition(active ? 'pause' : 'resume')}>{active ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}{active ? 'Pausar' : 'Reanudar'}</button>
              <button className="button button--quiet" type="button" disabled={busy} onClick={() => setConfirm(true)}><Square aria-hidden="true" /> {active && arrived ? 'Confirmar llegada' : 'Finalizar'}</button>
            </>}
          </div>
        </div>
      </div>
      <dialog ref={dialog} className="navigation-view__dialog" aria-labelledby="finish-title" onCancel={() => setConfirm(false)}>
        <h2 id="finish-title">¿Finalizar el recorrido?</h2>
        <p>Se conservará la sesión en este dispositivo.</p>
        {error && <p role="alert">{error}</p>}
        <div className="navigation-view__actions">
          <button className="button button--quiet" type="button" disabled={busy} onClick={() => setConfirm(false)}>Continuar</button>
          <button className="button button--primary" type="button" disabled={busy} onClick={() => void transition('finish')}>Sí, finalizar</button>
        </div>
      </dialog>
    </section>
  );
}
