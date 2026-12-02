import { licensedPlacePhoto } from '../../data/placePhoto';
import { ExternalLinkAnchor } from '../ExternalLinkAnchor';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toStoredPlace } from '../../data/factories';
import { distanceBetween } from '../../navigation/routeProgress';
import { calculateRoute } from '../../services/geoapify/client';
import { getGeoapifyErrorMessage } from '../../services/geoapify/errors';
import type { Coordinates, ExplorePlace, RouteResult } from '../../services/geoapify/types';
import { getExplorePosition } from '../../services/platform/explorePosition';
import { sharePublicPlace } from '../../services/platform/sharePlace';
import { formatDistance, formatDuration } from '../../utils/format';
import { MapErrorBoundary } from './MapErrorBoundary';
const DiscoveryMap = lazy(() => import('./DiscoveryMap'));

export function PlaceDetail({ place, category, position, theme, isPublic, saved, save, close }: {
  place: ExplorePlace; category: string; position: Coordinates | null; theme: 'light' | 'dark';
  isPublic: boolean; saved: boolean; save: () => Promise<void>; close: () => void;
}) {
  const navigate = useNavigate();
  const photo = licensedPlacePhoto(place);
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef<AbortController | null>(null);
  const [routes, setRoutes] = useState<RouteResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [origin, setOrigin] = useState(position);
  useEffect(() => {
    dialog.current?.showModal?.();
    return () => request.current?.abort();
  }, []);
  async function compare() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setNotice('');
    try {
      const from = origin ?? await getExplorePosition();
      if (controller.signal.aborted) return;
      setOrigin(from);
      const results = await Promise.allSettled((['walk', 'bicycle'] as const).map((mode) =>
        calculateRoute(from, place.coordinates, mode, controller.signal)));
      if (controller.signal.aborted) return;
      setRoutes(results.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []));
      const missing = results.find((result) => result.status === 'rejected');
      if (missing?.status === 'rejected') setNotice(getGeoapifyErrorMessage(missing.reason));
    } catch (error) {
      if (!controller.signal.aborted) setNotice(error instanceof Error ? error.message : 'No pudimos obtener tu ubicación.');
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return <dialog ref={dialog} className="place-detail" aria-labelledby="place-title" onCancel={close}>
    <header><div><p className="discovery__hint">{category}</p><h2 id="place-title">{place.label}</h2></div>
      <button className="button button--quiet" type="button" onClick={close}>Cerrar</button></header>
    <p>{[place.detail, place.district].filter(Boolean).join(' · ') || 'Dirección no disponible'}</p>
    {origin && <p>≈ {formatDistance(distanceBetween(origin, place.coordinates))} en línea recta</p>}
    {photo && <figure className="place-detail__photo">
      <img src={`${import.meta.env.BASE_URL}${photo.path}`} width={960} height={720} alt={photo.alt} loading="lazy" />
      <figcaption>Foto histórica · <ExternalLinkAnchor href={photo.source}>{photo.author}</ExternalLinkAnchor>
        {' · '}<ExternalLinkAnchor href={photo.license}>CC BY-SA 3.0</ExternalLinkAnchor></figcaption>
    </figure>}
    <MapErrorBoundary><Suspense fallback={<p>Cargando mapa…</p>}>
      <DiscoveryMap places={[place]} palette={0} theme={theme} location={null} onSelect={() => undefined} />
    </Suspense></MapErrorBoundary>
    <div className="place-detail__actions">
      <button className="button button--primary" type="button" onClick={() => navigate('/', { state: { destination: toStoredPlace(place) } })}>Cómo llegar</button>
      <button className="button button--quiet" type="button" disabled={saved} onClick={() => void save()}>{saved ? 'En Favoritos' : 'Guardar en Favoritos'}</button>
      <button className="button button--quiet" type="button" disabled={busy || routes.length === 2} onClick={() => void compare()}>{busy ? 'Calculando…' : 'Comparar a pie y en bicicleta'}</button>
      {isPublic && <><button className="button button--quiet" type="button" onClick={() => void sharePublicPlace(place, category)
        .then(() => setNotice('Tarjeta de ubicación preparada.')).catch((error) => {
          if (error?.name !== 'AbortError') setNotice('No se pudo compartir este lugar.');
        })}>Compartir lugar</button>
        <button className="button button--quiet" type="button" onClick={() => navigate('/eco-ai', { state: {
          publicPlaceDraft: `¿Qué medios sostenibles puedo considerar para visitar ${place.label} en Lima? Si no tienes datos verificados sobre el lugar, indica que deben comprobarse.`,
        } })}>Consultar con Eco IA</button></>}
    </div>
    {routes.map((route) => <p key={route.mode}>{route.mode === 'walk' ? 'A pie' : 'Bicicleta'} · {formatDistance(route.distanceMeters)} · {formatDuration(route.durationSeconds)} estimados por Geoapify</p>)}
    {notice && <p role="status">{notice}</p>}
  </dialog>;
}
