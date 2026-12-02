import {
  ArrowUpRight, Bike, Building2, Check, Coffee, Compass, Heart, Landmark, LocateFixed, MapPin,
  RefreshCw, Search, TrainFront, Trees, Volleyball, X,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ExternalLinkAnchor } from '../components/ExternalLinkAnchor';
import { createFavoritePlace, toStoredPlace } from '../data/factories';
import { updateSavedPlaces, useSavedPlaces } from '../data/savedPlaces';
import { TransitDetail } from '../components/map/TransitDetail';
import { findTransit, transitDownloadUrl, transitKinds, transitStationById, type TransitKind } from '../data/transit/catalog';
import { PlaceDetail } from '../components/map/PlaceDetail';
import { MapErrorBoundary } from '../components/map/MapErrorBoundary';
import { LIMA_BOUNDS } from '../config/geoapify';
import { distanceBetween } from '../navigation/routeProgress';
import { exploreLimaPlaces, searchLimaPlaces } from '../services/geoapify/client';
import { getGeoapifyErrorMessage } from '../services/geoapify/errors';
import type { Coordinates, ExploreCategory, ExplorePlace } from '../services/geoapify/types';
import { getExplorePosition } from '../services/platform/explorePosition';
import { useEcoRutaData } from '../state/DataContext';
import { formatDistance } from '../utils/format';
import './exploreDiscovery.css';
const DiscoveryMap = lazy(() => import('../components/map/DiscoveryMap'));

const PAGE_SIZE = 6;
const categories = [
  { id: 'parks', label: 'Parques', singular: 'Área verde', icon: Trees },
  { id: 'cycling', label: 'Ciclismo', singular: 'Tienda de bicicletas', icon: Bike },
  { id: 'food', label: 'Cafés y comida', singular: 'Gastronomía', icon: Coffee },
  { id: 'culture', label: 'Cultura', singular: 'Lugar cultural', icon: Landmark },
  { id: 'destinations', label: 'Turismo', singular: 'Sitio de interés', icon: Compass },
  { id: 'recreation', label: 'Recreación', singular: 'Recreación', icon: Volleyball },
  { id: 'services', label: 'Servicios', singular: 'Servicio', icon: Building2 },
  { id: 'transport', label: 'Transporte', singular: 'Parada o estación', icon: TrainFront },
] as const;

export function ExplorePage() {
  const navigate = useNavigate();
  const { favorites, saveFavorite } = useEcoRutaData();
  const requestedCategory = useLocation().state?.category;
  const [category, setCategory] = useState<ExploreCategory>(() =>
    categories.find(item => item.id === requestedCategory)?.id ?? 'parks');
  const transport = category === 'transport';
  const [transitKind, setTransitKind] = useState<TransitKind | 'all'>('all');
  const [places, setPlaces] = useState<ExplorePlace[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [position, setPosition] = useState<Coordinates | null>(null);
  const [locating, setLocating] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [refresh, setRefresh] = useState(0);
  const [cooling, setCooling] = useState(false);
  const [view, setView] = useState<'list' | 'map'>('list');
  const [selectedPlace, setSelectedPlace] = useState<ExplorePlace | null>(null);
  const [detail, setDetail] = useState<ExplorePlace | null>(null);
  const [zone, setZone] = useState<Coordinates | null>(null);
  const [radius, setRadius] = useState(0);
  const [sort, setSort] = useState<'provider' | 'nearby'>('provider');
  const savedPlaces = useSavedPlaces();
  const theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  const mounted = useRef(false);
  const lastRefresh = useRef(0);
  const handledRefresh = useRef(0);
  const searchText = query.trim();
  const searching = searchText.length >= 3;
  const selected = categories.find((item) => item.id === category)!;
  const Icon = searching ? MapPin : selected.icon;
  const discovery = selected.id === 'parks' ? 'Parques y áreas verdes'
    : selected.id === 'cycling' ? 'Tiendas de bicicletas' : selected.label;

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (transport) return;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setVisible(PAGE_SIZE);
    setPlaces([]);
    const timer = window.setTimeout(async () => {
      const force = refresh !== handledRefresh.current;
      handledRefresh.current = refresh;
      try {
        const rows = searching
          ? (await searchLimaPlaces(searchText, controller.signal)).map((item) => ({ ...item, categories: [] }))
          : await exploreLimaPlaces(category, zone ?? position, controller.signal, force);
        if (!controller.signal.aborted) {
          setPlaces([...new Map(rows.map((place) => [place.id, place])).values()]);
          if (searching && rows.length) void updateSavedPlaces((current) => ({
            ...current, recent: [searchText, ...current.recent.filter((term) => term.toLowerCase() !== searchText.toLowerCase())].slice(0, 8),
          })).catch(() => setNotice('No se pudieron guardar las búsquedas recientes.'));
        }
      } catch (failure) {
        if (!controller.signal.aborted) setError(getGeoapifyErrorMessage(failure));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, searching ? 420 : 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [category, transport, position, zone, refresh, searching, searching ? searchText : '']);

  useEffect(() => {
    if (!cooling) return;
    const timer = window.setTimeout(() => setCooling(false), 15_000);
    return () => window.clearTimeout(timer);
  }, [cooling]);

  function refreshResults() {
    if (loading || Date.now() - lastRefresh.current < 15_000) return;
    lastRefresh.current = Date.now();
    setCooling(true);
    setRefresh((value) => value + 1);
  }

  async function locate() {
    if (locating) return;
    if (position) { setPosition(null); setZone(null); setRadius(0); setSort('provider'); setNotice(''); return; }
    setLocating(true);
    setNotice('');
    try {
      const next = await getExplorePosition();
      if (mounted.current) { setPosition(next); setZone(null); setQuery(''); }
    } catch (failure) {
      if (mounted.current) setNotice(failure instanceof Error ? failure.message : 'No pudimos obtener tu ubicación.');
    } finally { if (mounted.current) setLocating(false); }
  }

  const favoriteCoordinates = useMemo(() => new Set(favorites.map((favorite) => {
    const place = favorite.kind === 'place' ? favorite.place : favorite.destination;
    return `${place.latitude.toFixed(5)},${place.longitude.toFixed(5)}`;
  })), [favorites]);

  async function save(place: ExplorePlace) {
    try { await saveFavorite(createFavoritePlace(place)); }
    catch { setNotice('No se pudo guardar este lugar en Favoritos.'); }
  }

  const results = useMemo(() => {
    if (transport) return findTransit(searchText, transitKind, zone ?? position)
      .map(place => ({ ...place, distanceMeters: position ? distanceBetween(position, place.coordinates) : undefined }))
      .filter(({ distanceMeters }) => !radius || distanceMeters === undefined || distanceMeters <= radius);
    const rows = places.map((place) => ({
      ...place, distanceMeters: position ? distanceBetween(position, place.coordinates) : undefined,
    })).filter(({ distanceMeters }) => !radius || distanceMeters === undefined || distanceMeters <= radius);
    if (sort === 'nearby' && position) rows.sort((a, b) => a.distanceMeters! - b.distanceMeters!);
    return rows;
  }, [places, position, radius, sort, transport, searchText, transitKind, zone]);
  function searchZone(center: Coordinates) {
    if (center.longitude < LIMA_BOUNDS.west || center.longitude > LIMA_BOUNDS.east
      || center.latitude < LIMA_BOUNDS.south || center.latitude > LIMA_BOUNDS.north) {
      setNotice('Mueve el mapa a una zona dentro de Lima.');
      return;
    }
    setNotice('');
    setSelectedPlace(null);
    const next = { latitude: Number(center.latitude.toFixed(3)), longitude: Number(center.longitude.toFixed(3)) };
    if (zone?.latitude !== next.latitude || zone?.longitude !== next.longitude) setZone(next);
  }
  const isSaved = (place: ExplorePlace) => favoriteCoordinates.has(`${place.coordinates.latitude.toFixed(5)},${place.coordinates.longitude.toFixed(5)}`);
  const removeRecent = (term?: string) => void updateSavedPlaces((current) => ({
    ...current, recent: term === undefined ? [] : current.recent.filter((item) => item !== term),
  })).catch(() => setNotice('No se pudieron actualizar las búsquedas recientes.'));

  const stationDetail = detail && transport ? transitStationById(detail.id) : undefined;
  const plan = (place: ExplorePlace) => navigate('/', { state: {
    destination: toStoredPlace(place), ...(transport ? { preferredMode: 'walk', stationAccess: true } : {}),
  } });

  return <div className="page discovery">
    <header className="discovery__hero">
      <div className="discovery__intro">
        <span className="discovery__region"><MapPin aria-hidden="true" /> Lima, Perú</span>
        <h1>Explorar</h1>
        <p>Encuentra un lugar para tu próxima salida.</p>
      </div>
      <div className="discovery__art" aria-hidden="true"><Compass /></div>
    </header>
    {!searchText && !transport && <WeatherPanel />}
    <div className="discovery__tools">
      <form className="discovery__search" role="search" onSubmit={(event) => event.preventDefault()}>
        <Search aria-hidden="true" />
        <input type="search" aria-label={transport ? 'Buscar estaciones y paraderos' : 'Buscar lugares en Lima'}
          placeholder={transport ? 'Busca una estación o paradero' : 'Busca un lugar en Lima'} value={query}
          maxLength={100} enterKeyHint="search" onChange={(event) => { setQuery(event.target.value); setVisible(PAGE_SIZE); setSelectedPlace(null); }} />
        {query && <button type="button" aria-label="Borrar búsqueda" onClick={() => setQuery('')}><X aria-hidden="true" /></button>}
      </form>
      <button className="discovery__location" type="button" disabled={locating} aria-pressed={Boolean(position)} onClick={() => void locate()}>
        <LocateFixed aria-hidden="true" /> {locating ? 'Buscando ubicación…' : position ? 'Cerca de mí' : 'Usar mi ubicación'}
      </button>
    </div>
    {searchText.length > 0 && !searching && <p className="discovery__hint">Escribe al menos tres caracteres para buscar.</p>}
    {notice && <p role="status" className="discovery__hint">{notice}</p>}
    {savedPlaces.error && <p role="status">{savedPlaces.error}</p>}
    {!searchText && savedPlaces.recent.length > 0 && <section aria-label="Búsquedas recientes">
      <div className="discovery__section-heading"><h2>Búsquedas recientes</h2><button type="button" className="button button--quiet" onClick={() => removeRecent()}>Borrar todas</button></div>
      {transport && <p className="discovery__hint">Cobertura cartográfica parcial. Salidas y llegadas en vivo no disponibles.</p>}
      <div className="discovery__filters">{savedPlaces.recent.map((term) => <span key={term} className="discovery__recent">
        <button type="button" onClick={() => setQuery(term)}>{term}</button><button type="button" aria-label={`Quitar búsqueda ${term}`} onClick={() => removeRecent(term)}>×</button>
      </span>)}</div>
    </section>}
    {!transport && searchText.length > 0 && !searching &&
      <p className="discovery__hint" role="status">Escribe al menos tres caracteres para buscar.</p>}
    <section aria-labelledby="discovery-categories">
      <h2 id="discovery-categories">Categorías</h2>
      <div className="discovery__categories" role="group" aria-label="Categorías de lugares">
        {categories.map(({ id, label, icon: CategoryIcon }) => <button key={id} type="button"
          aria-pressed={category === id && (!searching || transport)} onClick={() => { setCategory(id); setQuery(''); setSelectedPlace(null); setVisible(PAGE_SIZE); setZone(null); setDetail(null); }}>
          <span><CategoryIcon aria-hidden="true" /></span>{label}
        </button>)}
      </div>
    </section>
    <section aria-labelledby="discovery-results" aria-busy={!transport && loading}>
      <div className="discovery__section-heading">
        <div><p className="discovery__hint">{transport ? 'Datos estáticos · Lima y Callao' : searching ? 'Búsqueda en Lima' : zone ? 'Zona del mapa' : position ? 'Cerca de tu última ubicación' : 'Descubre Lima'}</p>
          <h2 id="discovery-results">{searching ? `Resultados para “${searchText}”` : discovery}</h2></div>
        {!transport && !searching && <button type="button" className="discovery__refresh" disabled={loading || cooling}
          aria-label="Actualizar lugares" onClick={refreshResults}><RefreshCw aria-hidden="true" /></button>}
      </div>
      {transport && <p className="discovery__hint">Cobertura cartográfica parcial. Salidas y llegadas en vivo no disponibles.</p>}
      <div className="discovery__filters">
        <div role="group" aria-label="Vista de resultados">
          <button type="button" className="button button--quiet" aria-pressed={view === 'list'} onClick={() => setView('list')}>Lista</button>
          <button type="button" className="button button--quiet" aria-pressed={view === 'map'} onClick={() => setView('map')}>Mapa de lugares</button>
        </div>
        {transport && <label>Tipo de transporte <select value={transitKind} onChange={(event) => {
          setTransitKind(event.target.value as TransitKind | 'all'); setVisible(PAGE_SIZE); setSelectedPlace(null);
        }}>
          <option value="all">Todos</option>
          {Object.entries(transitKinds).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select></label>}
        {position && <>
          <label>Radio <select value={radius} onChange={(event) => { setRadius(Number(event.target.value)); setSelectedPlace(null); }}>
            <option value={0}>Sin límite</option><option value={1000}>1 km</option><option value={3000}>3 km</option><option value={5000}>5 km</option>
          </select></label>
          {!transport && <label>Orden <select value={sort} onChange={(event) => setSort(event.target.value === 'nearby' ? 'nearby' : 'provider')}>
            <option value="provider">{searching ? 'Relevancia de Geoapify' : 'Orden de Geoapify'}</option><option value="nearby">Cercanía</option>
          </select></label>}
        </>}
      </div>
      {view === 'map' && <MapErrorBoundary><Suspense fallback={<p>Cargando mapa…</p>}>
        <DiscoveryMap places={results} palette={categories.indexOf(selected)} theme={theme} location={position}
          onSelect={setSelectedPlace} onZone={searching ? undefined : searchZone} />
      </Suspense></MapErrorBoundary>}
      {view === 'map' && selectedPlace && results.some((place) => place.id === selectedPlace.id) &&
        <div className="discovery__selection"><div><strong>{selectedPlace.label}</strong><p>{selectedPlace.detail}</p></div>
          <button type="button" className="button button--primary" onClick={() => setDetail(selectedPlace)}>Ver ficha</button></div>}
      {!transport && loading ? <div role="status" aria-label="Cargando lugares" className="discovery__grid">
        {[0, 1, 2].map((index) => <div className="discovery__skeleton" key={index} aria-hidden="true"><i /><i /><i /></div>)}
      </div> : !transport && error ? <div className="discovery__empty" role="alert"><p>{error}</p>
        <button type="button" className="button button--quiet" disabled={cooling} onClick={refreshResults}>Reintentar</button></div>
        : results.length === 0 ? <div className="discovery__empty" role="status"><MapPin aria-hidden="true" /><p>{searching
          ? 'No encontramos coincidencias en Lima. Prueba con otro nombre o dirección.'
          : 'No encontramos lugares para esta selección. Prueba otra categoría.'}</p></div>
        : view === 'list' && <>
          <div className="discovery__grid">
            {results.slice(0, visible).map((place) => {
              const saved = isSaved(place);
              return <article className="discovery__card" key={place.id}>
                <div className="discovery__card-art"><Icon aria-hidden="true" />
                  <button type="button" aria-label={saved ? `${place.label} guardado` : `Guardar ${place.label}`}
                    disabled={saved} onClick={() => void save(place)}>{saved ? <Check aria-hidden="true" /> : <Heart aria-hidden="true" />}</button></div>
                <div className="discovery__card-copy">
                  <p className="discovery__hint">{transport ? 'Parada o estación' : searching ? 'Resultado de búsqueda' : selected.singular}
                    {typeof place.distanceMeters === 'number' && ` · ≈ ${formatDistance(place.distanceMeters)} en línea recta`}</p>
                  <h3>{place.label}</h3><p>{place.detail}</p>
                  <button type="button" className="discovery__directions" onClick={() => setDetail(place)}>Ver ficha</button>{' '}
                  <button type="button" className="discovery__directions"
                    onClick={() => plan(place)}>{transport ? 'Cómo llegar a pie' : 'Cómo llegar'} <ArrowUpRight aria-hidden="true" /></button>
                </div>
              </article>;
            })}
          </div>
          {visible < results.length && <button type="button" className="button button--quiet discovery__more"
            onClick={() => setVisible((limit) => limit + PAGE_SIZE)}>Mostrar más lugares</button>}
        </>}
    </section>
    {stationDetail && <TransitDetail station={{ ...stationDetail, distanceMeters: detail?.distanceMeters }} close={() => setDetail(null)} plan={plan} />}
    {detail && !transport && <PlaceDetail key={detail.id} place={detail} category={searching ? 'Resultado de búsqueda' : selected.singular}
      position={position} theme={theme} saved={isSaved(detail)} save={() => save(detail)} close={() => setDetail(null)}
      isPublic={savedPlaces.ready && !savedPlaces.error && detail.categories.length > 0 && !Object.values(savedPlaces.frequent).some((personal) =>
        distanceBetween(personal, detail.coordinates) < 40)} />}
    <footer className="discovery__hint">{!transport && <>Datos de <ExternalLinkAnchor href="https://www.geoapify.com/">Geoapify</ExternalLinkAnchor> y </>}<ExternalLinkAnchor href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</ExternalLinkAnchor>.
      {transport && <> Transporte bajo ODbL · <a href={transitDownloadUrl} download="ecoruta-transporte-lima.json">Descargar datos</a>.</>}
    </footer>
  </div>;
}
import { WeatherPanel } from '../weather/WeatherPanel';
