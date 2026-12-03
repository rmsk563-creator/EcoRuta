import './rubric.css';
import { CAR_CO2_KG_PER_KM, CAR_CO2_SOURCE_URL } from '../data/statistics';
import { isDistinctRoute, routeChoiceKey } from '../navigation/routeAlternatives';
import {
  AlertCircle,
  Bike,
  CheckCircle2,
  Footprints,
  Heart,
  KeyRound,
  LoaderCircle,
  LocateFixed,
  MapPinned,
  Navigation,
  RefreshCw,
  Route,
  Save,
  Square,
} from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation as useRouterLocation } from 'react-router-dom';
import { ExternalLinkAnchor } from '../components/ExternalLinkAnchor';
import { TransitDetail } from '../components/map/TransitDetail';
import { transitGeoJson, type TransitStation } from '../data/transit/catalog';
import { PlaceSearchField } from '../components/map/PlaceSearchField';
import { MapErrorBoundary } from '../components/map/MapErrorBoundary';
import { RouteSheet, type RouteSheetState } from '../components/map/RouteSheet';
import { isGeoapifyConfigured } from '../config/geoapify';
import { createFavoritePlace, createFavoriteRoute, toPlaceSelection } from '../data/factories';
import { useDeviceLocation } from '../hooks/useDeviceLocation';
import { getNavigationActiveEndpoint, isMapNavigationState } from '../navigation/mapState';
import { calculateRoute, reverseGeocodeLima } from '../services/geoapify/client';
import { getGeoapifyErrorMessage } from '../services/geoapify/errors';
import type { Coordinates, EndpointRole, PlaceSelection, RouteMode, RouteResult } from '../services/geoapify/types';
import { useEcoRutaData } from '../state/DataContext';
import { usePreferences } from '../state/PreferencesContext';
import { formatDistance, formatDuration } from '../utils/format';
import { NavigationView, type SessionView } from '../components/map/NavigationView';
import { ActivitySummary } from '../components/map/ActivitySummary';
import { frequentNames, useSavedPlaces } from '../data/savedPlaces';
import { recoverNativeNavigation, supportsNativeNavigation } from '../navigation/nativeNavigation';
import { localNavigation } from '../navigation/localNavigation';
import { distanceBetween } from '../navigation/routeProgress';

const MapCanvas = lazy(() => import('../components/map/MapCanvas').then((module) => ({ default: module.MapCanvas })));

function coordinatePlace(coordinates: Coordinates): PlaceSelection {
  const detail = `${coordinates.latitude.toFixed(5)}, ${coordinates.longitude.toFixed(5)}`;
  return { id: `coordinate:${detail}`, label: 'Punto seleccionado', detail, coordinates };
}

export function MapPage() {
  const { preferences } = usePreferences();
  const { saveFavorite } = useEcoRutaData();
  const routerLocation = useRouterLocation();
  const [compareCar, setCompareCar] = useState(false);
  const { frequent } = useSavedPlaces();
  const location = useDeviceLocation();
  const [origin, setOrigin] = useState<PlaceSelection | null>(null);
  const [destination, setDestination] = useState<PlaceSelection | null>(null);
  const [activeEndpoint, setActiveEndpoint] = useState<EndpointRole>('destination');
  const [routes, setRoutes] = useState<RouteResult[]>([]);
  const [selectedMode, setSelectedMode] = useState<RouteMode>(preferences.preferredMode);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [alternativeChecked, setAlternativeChecked] = useState<RouteMode[]>([]);
  const [alternativeLoading, setAlternativeLoading] = useState(false);
  const alternativeRequest = useRef<AbortController | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [pointLoading, setPointLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [sheetState, setSheetState] = useState<RouteSheetState>('compact');
  const request = useRef<AbortController | null>(null);
  const navigationApplied = useRef(false);
  const [session, setSession] = useState<SessionView | null>(null);
  const [recovered, setRecovered] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const cycling = useCyclingLayers(sessionReady && !session && isGeoapifyConfigured);
  const [parking, setParking] = useState<{ point: Coordinates; properties: ParkingProperties } | null>(null);
  const [station, setStation] = useState<TransitStation | null>(null);
  const [showTransit, setShowTransit] = useState(() => {
    try { return localStorage.getItem('ecoruta.transit-layer') === 'visible'; } catch { return false; }
  });
  const stationAccess = destination?.id.startsWith('transit:') === true;
  function toggleTransit() {
    try { localStorage.setItem('ecoruta.transit-layer', showTransit ? 'hidden' : 'visible'); } catch { /* Optional preference. */ }
    setShowTransit(!showTransit);
  }
  const [starting, setStarting] = useState(false);
  const startLock = useRef(false);

  useEffect(() => {
    let alive = true;
    void recoverNativeNavigation(localNavigation).then((saved) => {
      if (!alive) return;
      if (saved && !saved.session.disposition) {
        setRecovered(true);
        setSession(saved);
      }
      setSessionReady(true);
    }).catch(() => {
      if (alive) setMessage('No se pudo recuperar la sesión de navegación desde el almacenamiento.');
    });
    return () => { alive = false; };
  }, []);

  const selectedRoute = useMemo(
    () => routes.find((route) => routeChoiceKey(route) === selectedChoice)
      ?? routes.find((route) => route.mode === selectedMode) ?? routes[0] ?? null,
    [routes, selectedMode, selectedChoice],
  );

  const isDark = preferences.theme === 'dark' || (
    preferences.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  function selectRoute(route: RouteResult) {
    setSelectedMode(route.mode);
    setSelectedChoice(routeChoiceKey(route));
  }

  const resetAlternatives = useCallback(() => {
    alternativeRequest.current?.abort();
    alternativeRequest.current = null;
    setAlternativeLoading(false);
    setAlternativeChecked([]);
    setSelectedChoice(null);
  }, []);

  const changeEndpoint = useCallback((role: EndpointRole, place: PlaceSelection | null) => {
    if (role === 'origin') setOrigin(place);
    else setDestination(place);
    resetAlternatives();
    setRoutes([]);
    setMessage('');
  }, [resetAlternatives]);

  useEffect(() => {
    if (navigationApplied.current || routerLocation.state === null || routerLocation.state === undefined) return;
    navigationApplied.current = true;
    if (!isMapNavigationState(routerLocation.state)) {
      setMessage('No pudimos abrir este elemento guardado porque le faltan coordenadas válidas. Vuelve a seleccionarlo o edítalo desde Favoritos.');
      return;
    }
    const state = routerLocation.state;
    if (state.origin) setOrigin(toPlaceSelection(state.origin));
    if (state.destination) {
      const place = toPlaceSelection(state.destination);
      setDestination(state.stationAccess ? { ...place, id: `transit:${place.id}` } : place);
    }
    if (state.preferredMode) setSelectedMode(state.preferredMode);
    if (state.showCycling) cycling.enableAll();
    resetAlternatives();
    setRoutes(state.alternatives ?? []);
    setMessage('');
    setActiveEndpoint(getNavigationActiveEndpoint(state));
  }, [routerLocation.state, resetAlternatives]);

  useEffect(() => {
    if (!location.position || location.status !== 'tracking') return;
    const coordinates = location.position;
    setOrigin((current) => {
      if (current) return current;
      return {
        id: 'gps-current',
        label: 'Mi ubicación actual',
        detail: location.accuracy ? `Precisión aproximada: ${Math.round(location.accuracy)} m` : 'Ubicación obtenida por GPS',
        coordinates,
      };
    });
  }, [location.accuracy, location.position, location.status]);

  useEffect(() => () => { request.current?.abort(); alternativeRequest.current?.abort(); }, []);

  useEffect(() => {
    if (destination) setSheetState((current) => current === 'compact' ? 'medium' : current);
  }, [destination]);

  const selectFromMap = useCallback(async (coordinates: Coordinates) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    changeEndpoint(activeEndpoint, coordinatePlace(coordinates));
    setPointLoading(true);
    try {
      const place = await reverseGeocodeLima(coordinates, controller.signal);
      changeEndpoint(activeEndpoint, place);
      setActiveEndpoint(activeEndpoint === 'origin' ? 'destination' : 'origin');
    } catch (error) {
      const nextMessage = getGeoapifyErrorMessage(error);
      if (nextMessage) setMessage(`${nextMessage} Conservamos las coordenadas seleccionadas.`);
    } finally {
      setPointLoading(false);
    }
  }, [activeEndpoint, changeEndpoint]);

  const compareRoutes = async (from = origin) => {
    if (!from || !destination) {
      setMessage('Selecciona un origen y un destino antes de calcular las rutas.');
      return;
    }
    if (!navigator.onLine) {
      setMessage('Conéctate para calcular rutas.');
      return;
    }
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setRouteLoading(true);
    resetAlternatives();
    setRoutes([]);
    setMessage('');
    const modes: RouteMode[] = stationAccess ? ['walk'] : ['walk', 'bicycle'];
    const results = await Promise.allSettled(modes.map(mode =>
      calculateRoute(from.coordinates, destination.coordinates, mode, controller.signal)));
    if (controller.signal.aborted) {
      if (request.current === controller) setRouteLoading(false);
      return;
    }
    const available = results.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []);
    const failures = results.flatMap((result) => result.status === 'rejected' ? [getGeoapifyErrorMessage(result.reason)] : []);
    setRoutes(available);
    if (available.length > 0) setSheetState('expanded');
    if (available.length > 0 && !available.some((route) => route.mode === selectedMode)) setSelectedMode(available[0]!.mode);
    if (available.length === 0) setMessage(failures[0] || 'No se encontraron rutas sostenibles entre los puntos elegidos.');
    else if (failures.length > 0) setMessage(`Se calculó ${available.length === 1 ? 'una modalidad' : 'parte de la comparación'}. ${failures[0]}`);
    setRouteLoading(false);
  };

  async function searchAlternative() {
    if (!origin || !destination || !selectedRoute || alternativeRequest.current
        || alternativeChecked.includes(selectedRoute.mode)) return;
    if (!navigator.onLine) { setMessage('Conéctate para buscar otra ruta.'); return; }
    const reference = selectedRoute;
    const controller = new AbortController();
    alternativeRequest.current = controller;
    setAlternativeLoading(true);
    setMessage('');
    try {
      const candidate = await calculateRoute(origin.coordinates, destination.coordinates, reference.mode, controller.signal, 'short');
      if (controller.signal.aborted) return;
      setAlternativeChecked((checked) => [...checked, reference.mode]);
      if (isDistinctRoute(reference, candidate)) setRoutes((current) => [...current, candidate]);
      else setMessage('Geoapify no devolvió otro trazado suficientemente distinto.');
    } catch (error) {
      if (!controller.signal.aborted) setMessage(getGeoapifyErrorMessage(error));
    } finally {
      if (alternativeRequest.current === controller) {
        alternativeRequest.current = null;
        setAlternativeLoading(false);
      }
    }
  }

  const reliablePosition = location.status === 'tracking' && location.position && location.timestamp
    && Date.now() - location.timestamp <= 10_000 && location.accuracy !== null && location.accuracy <= 35
    ? location.position : null;
  const originMismatch = origin && reliablePosition && distanceBetween(origin.coordinates, reliablePosition) > 50;

  async function startNavigation() {
    if (startLock.current || !sessionReady || !selectedRoute || !origin || !destination) return;
    if (!reliablePosition || !location.timestamp || Date.now() - location.timestamp > 10_000) {
      setMessage('Necesitamos una ubicación GPS reciente y precisa para iniciar.');
      if (location.status !== 'tracking') void location.start();
      return;
    }
    if (originMismatch) return;
    startLock.current = true;
    setStarting(true);
    try {
      const next = await localNavigation.start(selectedRoute, { origin, destination });
      if (!next) return;
      alternativeRequest.current?.abort();
      await location.stop();
      setRecovered(false);
      setSession(next);
    } catch { setMessage('No se pudo iniciar el recorrido. Revisa el almacenamiento del dispositivo.'); }
    finally { startLock.current = false; setStarting(false); }
  }

  const persistFavorite = async (kind: 'place' | 'route') => {
    if (!destination || (kind === 'route' && (!origin || !selectedRoute))) return;
    setSaving(true);
    try {
      const favorite = kind === 'place'
        ? createFavoritePlace(destination)
        : createFavoriteRoute(origin!, destination, selectedRoute!.mode);
      await saveFavorite(favorite);
      setMessage(kind === 'place' ? 'Destino guardado en Favoritos.' : 'Ruta guardada. Se recalculará cuando vuelvas a utilizarla.');
    } catch {
      setMessage('No se pudo guardar. Es posible que este favorito ya exista o que el almacenamiento no esté disponible.');
    } finally {
      setSaving(false);
    }
  };

  if (session?.session.status === 'finished') return <ActivitySummary session={session.session}
    engine={localNavigation} close={() => setSession(null)} />;
  if (!isGeoapifyConfigured) {
    return (
      <div className="page map-page map-page--setup">
        <header className="page-header page-header--compact">
          <p className="eyebrow"><MapPinned aria-hidden="true" /> Mapa y rutas</p>
          <h1>Conecta Geoapify para activar rutas reales.</h1>
          <p>EcoRuta no carga mapas ni presenta resultados hasta encontrar una API key válida en tu entorno local.</p>
        </header>
        <section className="provider-setup" aria-labelledby="provider-setup-title">
          <div className="provider-setup__icon"><KeyRound aria-hidden="true" /></div>
          <div>
            <p className="kicker">Configuración pendiente</p>
            <h2 id="provider-setup-title">Añade tu clave sin publicarla</h2>
            <ol>
              <li>Crea una cuenta gratuita en <ExternalLinkAnchor href="https://myprojects.geoapify.com/">Geoapify MyProjects</ExternalLinkAnchor>.</li>
              <li>Crea un proyecto y copia la API key generada en la sección “API Keys”.</li>
              <li>Copia <code>.env.example</code> como <code>.env.local</code> y completa <code>VITE_GEOAPIFY_API_KEY</code>.</li>
              <li>Reinicia <code>npm run dev</code>. Vite lee variables de entorno solo al iniciar.</li>
            </ol>
            <div className="provider-setup__security">
              <CheckCircle2 aria-hidden="true" />
              <p>En web, restringe una clave dedicada por HTTP referrer/origin. En iOS, trata la clave compilada como pública, usa otra clave dedicada, controla su cuota y revisa su uso en Geoapify.</p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (session) return <NavigationView engine={localNavigation} view={session} update={setSession}
    onClose={() => setSession(null)} theme={isDark ? 'dark' : 'light'} recovered={recovered} />;

  return (
    <div className={`page map-page map-page--sheet-${sheetState}`}>
      <div className="route-planner">
        <section className="map-panel" aria-label="Selección sobre el mapa">
          <MapErrorBoundary canPlanWithoutMap>
            <Suspense fallback={<div className="map-loading" role="status"><LoaderCircle className="spin" aria-hidden="true" /> Cargando mapa de Lima…</div>}>
              <MapCanvas
                theme={isDark ? 'dark' : 'light'}
                origin={origin}
                destination={destination}
                userLocation={location.position}
                routes={routes}
                selectedMode={selectedMode}
                selectedChoice={selectedRoute ? routeChoiceKey(selectedRoute) : undefined}
                onRouteSelect={(key) => {
                  const match = routes.find((route) => routeChoiceKey(route) === key);
                  if (match) selectRoute(match);
                }}
                activeEndpoint={activeEndpoint}
                onMapSelect={(coordinates) => void selectFromMap(coordinates)}
                onError={setMessage}
                cycleways={cycling.cycleways === 'error' ? undefined : cycling.cycleways}
                parking={cycling.parking === 'error' ? undefined : cycling.parking}
                transit={showTransit ? transitGeoJson : undefined}
                onStation={setStation}
                services={cycling.services === 'error' ? undefined : cycling.services}
                onParking={(point, properties) => setParking({ point, properties })}
              />
            </Suspense>
          </MapErrorBoundary>

          <div className="map-floating-search">
            <PlaceSearchField
              label="Destino"
              placeholder="¿A dónde quieres ir?"
              selection={destination}
              onChange={(place) => { request.current?.abort(); changeEndpoint('destination', place); }}
              onError={setMessage}
            />
            {!destination && Object.keys(frequent).length > 0 && <div className="map-frequent" aria-label="Destinos frecuentes">
              {frequentNames.map((name) => {
                const place = frequent[name];
                return place && <button key={name} type="button" className="button button--quiet button--small" onClick={() => {
                  request.current?.abort();
                  changeEndpoint('destination', toPlaceSelection(place));
                  setActiveEndpoint('origin');
                }}>{name}</button>;
              })}
            </div>}
          </div>

          <button
            type="button"
            className={`map-gps-button${location.status === 'tracking' ? ' is-active' : ''}`}
            onClick={() => location.status === 'tracking' ? void location.stop() : void location.start()}
            disabled={location.status === 'requesting'}
            aria-label={location.status === 'tracking' ? 'Detener ubicación en tiempo real' : 'Usar mi ubicación actual'}
          >
            {location.status === 'requesting' ? <LoaderCircle className="spin" aria-hidden="true" /> : location.status === 'tracking' ? <Square aria-hidden="true" /> : <LocateFixed aria-hidden="true" />}
          </button>

          <WeatherPanel compact />
          <CyclingLayers state={cycling} date={pilot.timestamp.slice(0, 10)}
            transit={{ enabled: showTransit, toggle: toggleTransit }} />
          {station && <TransitDetail station={station} close={() => setStation(null)} plan={place => {
            request.current?.abort();
            changeEndpoint('destination', place);
            setSelectedMode('walk');
            setActiveEndpoint('origin');
            setStation(null);
          }} />}
          {parking && <ParkingDetail point={parking.point} properties={parking.properties} close={() => setParking(null)}
            plan={place => {
              request.current?.abort();
              changeEndpoint('destination', place);
              setActiveEndpoint('origin');
              setParking(null);
            }} />}
          {(location.error || message) && (
            <div className="map-alert" role="alert">
              <AlertCircle aria-hidden="true" />
              <p>{location.error || message}</p>
              {message && <button type="button" onClick={() => setMessage('')} aria-label="Cerrar aviso">Cerrar</button>}
            </div>
          )}

          {pointLoading && <div className="map-progress" role="status"><LoaderCircle className="spin" aria-hidden="true" /> Identificando el punto…</div>}
          {location.status === 'tracking' && (
            <div className="gps-status" role="status"><Navigation aria-hidden="true" /> GPS activo{location.accuracy ? ` · ±${Math.round(location.accuracy)} m` : ''}</div>
          )}
        </section>

        <RouteSheet
          state={sheetState}
          onStateChange={setSheetState}
          title={destination?.label ?? 'Planifica tu EcoRuta'}
          detail={origin
            ? `Desde ${origin.label}`
            : destination
              ? 'Elige un origen para comparar rutas'
              : 'Planea un viaje a pie o en bicicleta por Lima'}
        >
          {!destination && <div className="rubric-quick">
            <Link className="button button--quiet button--small" to="/explore">Explorar Lima</Link>
            <Link className="button button--quiet button--small" to="/help">Ayuda</Link>
          </div>}
          <div className="endpoint-selector" role="radiogroup" aria-label="Punto que se seleccionará en el mapa">
            <button type="button" role="radio" aria-checked={activeEndpoint === 'origin'} className={activeEndpoint === 'origin' ? 'is-active' : ''} onClick={() => setActiveEndpoint('origin')}>Origen</button>
            <button type="button" role="radio" aria-checked={activeEndpoint === 'destination'} className={activeEndpoint === 'destination' ? 'is-active' : ''} onClick={() => setActiveEndpoint('destination')}>Destino</button>
          </div>

          <PlaceSearchField label="Origen" placeholder="Calle, dirección o lugar" selection={origin} onChange={(place) => { request.current?.abort(); changeEndpoint('origin', place); }} onError={setMessage} />
          <div className={`route-sheet__destination${destination ? ' has-selection' : ''}`}>
            <MapPinned aria-hidden="true" />
            <span>
              <small>Destino</small>
              <strong>{destination?.label ?? 'Busca un destino en el mapa'}</strong>
            </span>
          </div>
          <button
            className="swap-button"
            type="button"
            disabled={!origin && !destination}
            onClick={() => {
              request.current?.abort();
              setOrigin(destination);
              setDestination(origin);
              setRoutes([]);
            }}
          >
            <RefreshCw aria-hidden="true" /> Intercambiar origen y destino
          </button>

          <button type="button" className="button button--primary calculate-button" disabled={!origin || !destination || routeLoading || pointLoading} onClick={() => void compareRoutes()}>
            {routeLoading ? <LoaderCircle className="spin" aria-hidden="true" /> : <Route aria-hidden="true" />}
            {routeLoading ? 'Consultando rutas reales' : stationAccess ? 'Calcular ruta a pie' : 'Comparar rutas'}
          </button>

          {routes.length > 0 && (
            <section className="route-results" aria-labelledby="route-results-title">
              <div className="route-results__heading">
                <div><p className="kicker">Comparación</p><h2 id="route-results-title">Rutas disponibles</h2></div>
                <span>Geoapify</span>
              </div>
              <div className="route-cards">
                {routes.map((route) => {
                  const active = selectedRoute === route;
                  const peers = routes.filter((item) => item.mode === route.mode && item !== route);
                  const fastest = peers.length > 0 && peers.every((item) => item.durationSeconds - route.durationSeconds >= 60);
                  const shortest = peers.length > 0 && peers.every((item) => item.distanceMeters - route.distanceMeters >= 10);
                  const title = route.mode === 'walk' ? 'Caminar' : 'Bicicleta';
                  const Icon = route.mode === 'walk' ? Footprints : Bike;
                  return (
                    <button key={routeChoiceKey(route)} type="button" className={`route-card route-card--${route.mode}${active ? ' is-selected' : ''}`} onClick={() => selectRoute(route)} aria-pressed={active}>
                      <span className="route-card__icon"><Icon aria-hidden="true" /></span>
                      <span><strong>{title}{peers.length > 0 && (route.optimization === 'short' ? ' · Alternativa' : ' · Principal')}</strong><small>{formatDistance(route.distanceMeters, preferences.distanceUnit === 'kilometers' ? 'kilometers' : 'metric')}{shortest && ' · Más corta'}{fastest && ' · Más rápida'}</small></span>
                      <b>{formatDuration(route.durationSeconds)}</b>
                    </button>
                  );
                })}
              </div>
              {selectedRoute && !alternativeChecked.includes(selectedRoute.mode) &&
                <button type="button" className="button button--quiet button--small" disabled={alternativeLoading}
                  onClick={() => void searchAlternative()}>
                  {alternativeLoading ? 'Buscando alternativa…' : selectedRoute.mode === 'walk' ? 'Buscar otra ruta a pie' : 'Buscar otra ruta en bicicleta'}
                </button>}
              {selectedRoute && origin && destination && (
                <section className="navigation-preview" aria-label="Vista previa del recorrido">
                  <strong>{origin.label} → {destination.label}</strong>
                  <p>{selectedRoute.mode === 'walk' ? 'A pie' : 'En bicicleta'} · {formatDistance(selectedRoute.distanceMeters, 'metric')} · {formatDuration(selectedRoute.durationSeconds)} estimados</p>
                  {supportsNativeNavigation && <p>El GPS sigue activo con la pantalla bloqueada hasta que pauses o finalices.</p>}
                  {originMismatch ? <>
                    <p role="status">El origen elegido está lejos de tu ubicación actual.</p>
                    <button type="button" className="button button--primary" disabled={routeLoading} onClick={() => {
                      if (!reliablePosition || !location.timestamp || Date.now() - location.timestamp > 10_000) {
                        setMessage('Espera una ubicación GPS reciente para recalcular.');
                        return;
                      }
                      const from = { ...coordinatePlace(reliablePosition), label: 'Mi ubicación actual' };
                      setOrigin(from);
                      void compareRoutes(from);
                    }}>Recalcular desde mi ubicación</button>
                  </> : <button type="button" className="button button--primary" disabled={starting || !sessionReady || location.status === 'requesting'} onClick={() => void startNavigation()}>
                    <Navigation aria-hidden="true" /> Iniciar recorrido
                  </button>}
                </section>
              )}
              <div className="route-result-actions">
                <button type="button" className="button button--quiet button--small" disabled={saving} onClick={() => void persistFavorite('place')}><Heart aria-hidden="true" /> Guardar destino</button>
                <button type="button" className="button button--quiet button--small" disabled={saving || !selectedRoute} onClick={() => void persistFavorite('route')}><Save aria-hidden="true" /> Guardar ruta</button>
              </div>
              <label className="rubric-check">
                <input type="checkbox" checked={compareCar} onChange={event => setCompareCar(event.target.checked)} />
                Comparar con un viaje en automóvil
              </label>
              {compareCar && selectedRoute && (
                <p className="route-disclaimer">
                  CO₂ evitado estimado: {((selectedRoute.distanceMeters / 1000) * CAR_CO2_KG_PER_KM).toLocaleString('es-PE', { maximumFractionDigits: 2 })} kg para la ruta seleccionada,
                  si sustituye un viaje en auto de igual distancia. <ExternalLinkAnchor href={CAR_CO2_SOURCE_URL}>Metodología</ExternalLinkAnchor>
                </p>
              )}
              <p className="route-disclaimer">Tarifa de transporte: no aplica a estas rutas. Costo total: no disponible.</p>
              <p className="route-disclaimer">Estimaciones de Geoapify según su red disponible; las condiciones reales pueden variar.</p>
            </section>
          )}
        </RouteSheet>
      </div>
    </div>
  );
}
import { WeatherPanel } from '../weather/WeatherPanel';
import { CyclingLayers, useCyclingLayers, type ParkingProperties } from '../components/map/CyclingLayers';
import { ParkingDetail } from '../components/map/ParkingDetail';
import pilot from '../../public/infrastructure/lima-pilot-v2/manifest.json';
