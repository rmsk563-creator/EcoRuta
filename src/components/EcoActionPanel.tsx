import { ArrowDown, ArrowUp, Bike, CloudSun, Footprints, MapPin, X } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { createFavoritePlace, toStoredPlace } from '../data/factories';
import { calculateImpact } from '../data/impact';
import { goalProgress } from '../data/goals';
import { updateSavedPlaces, useSavedPlaces } from '../data/savedPlaces';
import { distanceBetween } from '../navigation/routeProgress';
import { categories, type EcoAction } from '../services/ecoAi/actions';
import { compareItinerary, discover, MAX_STOPS, type ActionLeg } from '../services/ecoAi/actionExecution';
import { searchLimaPlaces } from '../services/geoapify/client';
import { GeoapifyError, getGeoapifyErrorMessage } from '../services/geoapify/errors';
import type { Coordinates, ExplorePlace, PlaceSelection, RouteMode } from '../services/geoapify/types';
import { getExplorePosition } from '../services/platform/explorePosition';
import { useOptionalEcoRutaData } from '../state/DataContext';
import { formatDistance, formatDuration } from '../utils/format';
import { zones } from '../weather/model';
import { WeatherPanel } from '../weather/WeatherPanel';
import { isGeoapifyConfigured } from '../config/geoapify';
import { MapErrorBoundary } from './map/MapErrorBoundary';
import { ExternalLinkAnchor } from './ExternalLinkAnchor';
import { PlaceDetail } from './map/PlaceDetail';
import './ecoActionPanel.css';

const DiscoveryMap = lazy(() => import('./map/DiscoveryMap'));

const screenRoutes = { favorites: '/favorites', collections: '/favorites', report: '/impact/reports', studio: '/impact/studio', cycling: '/' } as const;
const screenLabels = { favorites: 'Favoritos', collections: 'Colecciones', report: 'Informe mensual', studio: 'Estudio creativo', cycling: 'Capas ciclistas' } as const;
const periodLabels = { week: 'Esta semana', month: 'Este mes', year: 'Este año' } as const;

function actionTitle(action: EcoAction) {
  switch (action.kind) {
    case 'places': return categories[action.category];
    case 'itinerary': return 'Itinerario por tramos';
    case 'route': return 'Comparar caminata y bicicleta';
    case 'weather': return 'Pronóstico';
    case 'screen': return screenLabels[action.screen];
    case 'save': return 'Guardar lugar';
    case 'collection': return 'Crear colección';
    case 'addToCollection': return 'Añadir a una colección';
    case 'impact': return 'Actividad registrada';
    case 'goals': return 'Tus metas';
    case 'goal': return 'Meta de distancia';
  }
}

export function EcoActionPanel({ action, close }: { action: EcoAction; close(): void }) {
  const navigate = useNavigate();
  const data = useOptionalEcoRutaData();
  const saved = useSavedPlaces();
  const card = useRef<HTMLElement>(null);
  const request = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [notice, setNotice] = useState('');
  const [places, setPlaces] = useState<ExplorePlace[]>([]);
  const [origins, setOrigins] = useState<PlaceSelection[]>([]);
  const [originText, setOriginText] = useState(action.kind === 'route' ? action.origin ?? '' : '');
  const [origin, setOrigin] = useState<PlaceSelection>();
  const [destination, setDestination] = useState<ExplorePlace>();
  const [detail, setDetail] = useState<ExplorePlace>();
  const [position, setPosition] = useState<Coordinates | null>(null);
  const [stops, setStops] = useState<ExplorePlace[]>([]);
  const [showOverview, setShowOverview] = useState(false);
  const [legs, setLegs] = useState<ActionLeg[]>([]);
  const [collection, setCollection] = useState('');
  const [writeIntent, setWriteIntent] = useState<{ place: ExplorePlace; collection?: string }>();
  const [ranLookup, setRanLookup] = useState(false);

  useEffect(() => { card.current?.focus({ preventScroll: true }); return () => request.current?.abort(); }, []);

  async function perform(work: (signal: AbortSignal) => Promise<void>, fallback: string) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setNotice('');
    try { await work(controller.signal); }
    catch (error) {
      if (!controller.signal.aborted) setNotice(error instanceof GeoapifyError ? getGeoapifyErrorMessage(error) : fallback);
    } finally {
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }

  async function lookup() {
    await perform(async (signal) => {
      let matches: ExplorePlace[] = [];
      if (action.kind === 'places' || action.kind === 'itinerary') {
        matches = await discover(action.category, action.district, action.count, signal);
      } else if (action.kind === 'route' || action.kind === 'save' || action.kind === 'addToCollection') {
        matches = (await searchLimaPlaces(action.destination, signal)).map(place => ({ ...place, categories: [] }));
      }
      signal.throwIfAborted();
      setPlaces(matches);
      if (action.kind === 'itinerary') setStops(matches);
      setRanLookup(true);
      if (matches.length === 0) setNotice('No se encontraron lugares para esta búsqueda.');
    }, 'No se pudo buscar el lugar. Puedes volver a intentarlo.');
  }

  const plan = (place: PlaceSelection) => navigate('/', { state: { destination: toStoredPlace(place) } });
  const navigateLeg = (leg: ActionLeg, mode: RouteMode) => navigate('/', { state: {
    origin: toStoredPlace(leg.origin), destination: toStoredPlace(leg.destination), preferredMode: mode,
    alternatives: leg.options.flatMap(({ route }) => route ? [route] : []),
  } });

  function compare() {
    const points = action.kind === 'itinerary' ? stops : origin && destination ? [origin, destination] : [];
    void perform(async (signal) => {
      setLegs([]);
      setLegs(await compareItinerary(points, signal));
    }, 'No se pudieron calcular los tramos. Verifica los puntos y vuelve a intentar.');
  }

  function reorder(index: number, change: -1 | 1) {
    const next = [...stops];
    [next[index], next[index + change]] = [next[index + change]!, next[index]!];
    setStops(next);
    setLegs([]);
  }

  function selectDestination(place: ExplorePlace) {
    setDestination(place);
    setLegs([]);
  }

  function usePosition(asOrigin: boolean) {
    void perform(async (signal) => {
      const coords = await getExplorePosition();
      signal.throwIfAborted();
      setPosition(coords);
      if (asOrigin) {
        setOrigin({ id: 'current-gps', label: 'Mi ubicación', detail: 'Ubicación autorizada', coordinates: coords });
        setLegs([]);
      }
    }, 'No se pudo obtener tu ubicación. Puedes elegir un lugar manualmente.');
  }

  function searchOrigin() {
    void perform(async (signal) => {
      const matches = await searchLimaPlaces(originText, signal);
      signal.throwIfAborted();
      setOrigins(matches);
      if (!matches.length) setNotice('No encontramos ese origen.');
    }, 'No se pudo buscar el origen.');
  }

  function favoriteFor(place: ExplorePlace) {
    const favorite = createFavoritePlace(place);
    return { favorite, existing: data?.favorites.find(item => item.dedupeKey === favorite.dedupeKey) };
  }

  async function savePlace(place: ExplorePlace, target?: string) {
    await perform(async () => {
      if (!data?.ready) throw new Error('Storage unavailable');
      const { favorite } = favoriteFor(place);
      if (target && !saved.collections.some(item => item.id === target)) throw new Error('Collection unavailable');
      const { id, created } = await data.ensureFavorite(favorite);
      if (target) {
        await updateSavedPlaces(current => {
          if (!current.collections.some(item => item.id === target)) throw new Error('Collection unavailable');
          return {
            ...current, collections: current.collections.map(item => item.id === target
              ? { ...item, favoriteIds: [...new Set([...item.favoriteIds, id])] } : item),
          };
        });
      }
      setWriteIntent(undefined);
      setNotice(target ? 'Lugar añadido a la colección.' : created ? 'Lugar guardado.' : 'Este lugar ya está guardado.');
    }, 'No se pudo guardar la selección. Revisa la colección y vuelve a intentarlo.');
  }

  const placeCard = (place: ExplorePlace) => <article key={place.id} className="eco-action-result">
    <strong>{place.label}</strong><span>{place.detail}</span>
    {action.kind === 'places' && <small>{categories[action.category]}{position ? ` · ${formatDistance(distanceBetween(position, place.coordinates))} en línea recta` : ''}</small>}
    <div className="eco-action-buttons">
      <button type="button" className="button button--quiet button--small" onClick={() => setDetail(place)}>Ficha</button>
      <button type="button" className="button button--quiet button--small" onClick={() => plan(place)}>Ruta</button>
      {action.kind === 'route' && <button type="button" aria-pressed={destination?.id === place.id} className="button button--quiet button--small" onClick={() => selectDestination(place)}>Elegir destino</button>}
      {action.kind !== 'route' && action.kind !== 'addToCollection' && <button type="button" className="button button--quiet button--small" disabled={!data?.ready || busy} onClick={() => setWriteIntent({place})}>Guardar</button>}
      {action.kind === 'addToCollection' && <button type="button" className="button button--quiet button--small" disabled={!collection || busy} onClick={() => setWriteIntent({place, collection})}>Añadir</button>}
    </div>
  </article>;

  let content: ReactNode;
  switch (action.kind) {
    case 'weather':
      content = <><p>{zones[action.district].name} · Worker ambiental</p>{completed
        ? <WeatherPanel selectedZone={action.district}/>
        : <button className="button button--primary button--small" onClick={() => setCompleted(true)} type="button"><CloudSun size={18}/> Consultar pronóstico</button>}</>;
      break;
    case 'screen':
      content = <button type="button" className="button button--primary button--small" onClick={() => navigate(screenRoutes[action.screen], {
        state: action.screen === 'cycling' ? { showCycling: true }
          : action.screen === 'report' ? { period: 'month' }
          : action.screen === 'collections' ? { openCollections: true } : undefined,
      })}>Abrir {screenLabels[action.screen]}</button>;
      break;
    case 'impact': {
      const summary = data?.ready ? calculateImpact(data.trips, action.period, 0, 'all').summary : null;
      content = <><p>{periodLabels[action.period]} · Datos del dispositivo</p>
        {summary ? <><div className="eco-action-metrics"><strong>{formatDistance(summary.measured)}</strong><span>Distancia medida</span><strong>{summary.trips}</strong><span>Recorridos</span></div>
          {summary.measured > 0 && <div className="eco-action-distribution">
            <meter min={0} max={summary.measured} value={summary.walk} aria-label="Distancia a pie respecto del total"/>
            <small>Caminata {formatDistance(summary.walk)} · Bicicleta {formatDistance(summary.bicycle)}</small>
          </div>}</> : <p role="status">Datos locales no disponibles.</p>}
        <button type="button" className="button button--quiet button--small" onClick={() => navigate('/impact')}>Abrir Impacto</button></>;
      break;
    }
    case 'goals': {
      const goals = data?.ready ? goalProgress(data.goals, data.trips, action.period).goals : [];
      content = <><p>{periodLabels[action.period]} · Datos del dispositivo</p>{goals.length ? <ul>{goals.map(item =>
        <li key={item.id}>{item.kind === 'distance' ? 'Distancia' : item.kind === 'time' ? 'Tiempo' : 'Días'} · {Math.round(item.actual * 100) / 100} / {item.target}</li>
      )}</ul> : <p>{data?.ready ? 'Sin metas para este periodo.' : 'Datos locales no disponibles.'}</p>}</>;
      break;
    }
    case 'goal':
      content = <><p>{action.kilometers} km · {periodLabels[action.period]}</p><button type="button" className="button button--primary button--small"
        disabled={!data?.ready || completed || busy} onClick={() => void perform(async () => {
          if (!data?.ready) return;
          const status = await data.addDistanceGoal(action.period, action.kilometers);
          setCompleted(true);
          setNotice(status ? 'Meta guardada.' : 'Ya tienes una meta de distancia para este periodo. Puedes editarla en Impacto.');
        }, 'No se pudo guardar la meta.')}>Confirmar nueva meta</button></>;
      break;
    case 'collection':
      content = <><p>{action.name}</p><button type="button" className="button button--primary button--small"
        disabled={!saved.ready || busy || completed} onClick={() => void perform(async () => {
          let duplicate = false;
          await updateSavedPlaces(current => {
            const compareName = (name: string) => name.normalize('NFKC').trim().toLowerCase();
            duplicate = current.collections.some(item => compareName(item.name) === compareName(action.name));
            if (duplicate) return current;
            if (current.collections.length >= 50) throw new Error('Collection limit');
            return { ...current, collections: [...current.collections, { id: crypto.randomUUID(), name: action.name, favoriteIds: [] }] };
          });
          setCompleted(true);
          setNotice(duplicate ? 'Ya existe una colección con ese nombre.' : 'Colección creada.');
        }, 'No se pudo crear la colección. Revisa el límite de colecciones.')}>Confirmar creación</button></>;
      break;
    default:
      content = <>
        <p>{'district' in action ? zones[action.district].name : action.destination}</p>
        {!ranLookup && <button type="button" className="button button--primary button--small" disabled={busy} onClick={() => void lookup()}>Buscar con Geoapify</button>}
        {action.kind === 'places' && places.length > 0 && <button type="button" className="button button--quiet button--small" disabled={busy} onClick={() => usePosition(false)}>Usar ubicación para ver distancias</button>}
        {action.kind === 'addToCollection' && <label>Colección <select value={collection} onChange={event => setCollection(event.target.value)}>
          <option value="">Elige una colección</option>{saved.collections.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>}
        {action.kind !== 'itinerary' && <div className="eco-action-list">{places.map(placeCard)}</div>}
        {action.kind === 'route' && ranLookup && places.length > 0 && <div className="eco-action-controls">
          <label>Origen <input type="text" value={originText} maxLength={120} onChange={event => { setOriginText(event.target.value); setOrigin(undefined); setOrigins([]); setLegs([]); }}/></label>
          <div className="eco-action-buttons">
            <button type="button" className="button button--quiet button--small" disabled={busy || originText.trim().length < 3} onClick={searchOrigin}>Buscar origen</button>
            <button type="button" className="button button--quiet button--small" disabled={busy} onClick={() => usePosition(true)}>Usar mi ubicación</button>
          </div>
          {origins.length > 0 && <select aria-label="Selecciona un origen" value={origin?.id ?? ''} onChange={event => {
            setOrigin(origins.find(item => item.id === event.target.value)); setLegs([]);
          }}><option value="">Elige un resultado</option>{origins.map(item => <option key={item.id} value={item.id}>{item.label} · {item.detail}</option>)}</select>}
          <p>Origen: {origin?.label ?? 'Por elegir'} · Destino: {destination?.label ?? 'Por elegir'}</p>
          <button type="button" className="button button--primary button--small" disabled={busy || !origin || !destination || origin.id === destination.id} onClick={compare}>Comparar 2 modalidades</button>
        </div>}
        {action.kind === 'itinerary' && ranLookup && <div className="eco-action-controls">
          <ol className="eco-action-stops">{stops.map((stop, index) => <li key={stop.id}><span><strong>{stop.label}</strong><small>{stop.detail}</small></span>
            <div className="eco-action-buttons">
              <button type="button" aria-label={`Subir ${stop.label}`} disabled={busy || index === 0} onClick={() => reorder(index, -1)}><ArrowUp size={17}/></button>
              <button type="button" aria-label={`Bajar ${stop.label}`} disabled={busy || index === stops.length - 1} onClick={() => reorder(index, 1)}><ArrowDown size={17}/></button>
              <button type="button" aria-label={`Quitar ${stop.label}`} disabled={busy} onClick={() => { setStops(stops.filter(item => item.id !== stop.id)); setLegs([]); }}><X size={17}/></button>
            </div>
          </li>)}</ol>
          {places.filter(item => !stops.some(stop => item.id === stop.id)).map(place => <button type="button" key={place.id}
            className="button button--quiet button--small" disabled={busy || stops.length >= MAX_STOPS} onClick={() => {
              setStops([...stops, place]); setLegs([]);
            }}>Añadir {place.label}</button>)}
          {isGeoapifyConfigured && stops.length > 1 && <button type="button" className="button button--quiet button--small"
            aria-expanded={showOverview} onClick={() => setShowOverview(!showOverview)}>{showOverview ? 'Ocultar mapa de paradas' : 'Ver paradas en el mapa'}</button>}
          {showOverview && stops.length > 1 && <MapErrorBoundary><Suspense fallback={<p role="status">Cargando mapa…</p>}>
            <DiscoveryMap places={stops} palette={0} theme={document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'} location={null} onSelect={setDetail}/>
          </Suspense></MapErrorBoundary>}
          <p>Abre cada tramo en el planificador. EcoRuta permite navegar un tramo a la vez.</p>
          <button type="button" className="button button--primary button--small" disabled={busy || stops.length < 2} onClick={compare}>Calcular {2 * Math.max(0, stops.length - 1)} alternativas</button>
        </div>}
        {legs.map(leg => <article key={leg.origin.id + leg.destination.id} className="eco-action-result">
          <strong>{leg.origin.label} → {leg.destination.label}</strong>
          <div className="eco-action-buttons">{leg.options.map(({mode, route, error}) => {
            const label = mode === 'walk' ? 'Caminata' : 'Bicicleta';
            const Icon = mode === 'walk' ? Footprints : Bike;
            return route ? <button type="button" key={mode} className="button button--quiet button--small"
              onClick={() => navigateLeg(leg, mode)} aria-label={`Abrir tramo en mapa · ${label} · ${formatDistance(route.distanceMeters)} · ${formatDuration(route.durationSeconds)}`}>
              <Icon size={17} aria-hidden="true"/>{label} · {formatDistance(route.distanceMeters)} · {formatDuration(route.durationSeconds)}</button>
              : <small key={mode}>{label}: {getGeoapifyErrorMessage(error) || 'Sin estimación'}</small>;
          })}</div>
        </article>)}
      </>;
  }

  return <section ref={card} tabIndex={-1} className="eco-action" aria-label={actionTitle(action)}>
    <header><h3><MapPin size={18} aria-hidden="true"/>{actionTitle(action)}</h3>
      <button type="button" className="icon-button" aria-label="Cerrar acción" onClick={close}><X size={18} aria-hidden="true"/></button></header>
    {content}
    {(places.length > 0 || legs.length > 0) && <small>Datos de <ExternalLinkAnchor href="https://www.geoapify.com/">Geoapify</ExternalLinkAnchor> y <ExternalLinkAnchor href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</ExternalLinkAnchor>.</small>}
    {busy && <div className="eco-action-buttons"><span role="status">Procesando…</span></div>}
    {notice && <p role="status">{notice}</p>}
    {writeIntent && <div className="eco-action-result" role="group" aria-label="Confirmación de guardado">
      <strong>{writeIntent.collection ? '¿Añadir este lugar a la colección?' : '¿Guardar en Favoritos?'}</strong>
      <span>{writeIntent.place.label}{writeIntent.collection ? ` · ${saved.collections.find(item => item.id === writeIntent.collection)?.name ?? ''}` : ''}</span>
      <div className="eco-action-buttons">
        <button type="button" className="button button--primary button--small" disabled={busy} onClick={() => void savePlace(writeIntent.place, writeIntent.collection)}>Confirmar</button>
        <button type="button" className="button button--quiet button--small" disabled={busy} onClick={() => setWriteIntent(undefined)}>Cancelar</button>
      </div>
    </div>}
    {detail && <PlaceDetail place={detail} category={'category' in action ? categories[action.category] : 'Lugar'}
      position={position} theme={document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'} isPublic
      saved={Boolean(favoriteFor(detail).existing)} save={async () => { setDetail(undefined); setWriteIntent({place: detail}); }}
      close={() => setDetail(undefined)}/>}
  </section>;
}
