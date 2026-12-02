import { useEffect, useRef, useState } from 'react';
import { createFavoritePlace } from '../../data/factories';
import { updateSavedPlaces, useSavedPlaces } from '../../data/savedPlaces';
import type { Coordinates, PlaceSelection } from '../../services/geoapify/types';
import { useEcoRutaData } from '../../state/DataContext';
import { ExternalLinkAnchor } from '../ExternalLinkAnchor';
import type { ParkingProperties } from './CyclingLayers';

export function ParkingDetail({ point, properties, close, plan }: {
  point: Coordinates; properties: ParkingProperties; close: () => void; plan: (place: PlaceSelection) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { favorites, saveFavorite } = useEcoRutaData();
  const { collections } = useSavedPlaces();
  const [collection, setCollection] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const lock = useRef(false);
  const kind = properties.kind === 'self-service' ? 'Estación de reparación de autoservicio'
    : properties.kind === 'workshop' ? 'Taller de bicicletas' : 'Estacionamiento para bicicletas';
  const label = properties.name?.trim() || kind;
  const place = { id: `osm:${properties.osm}`, label, detail: properties.zone, coordinates: point };
  const existing = favorites.find(item => item.kind === 'place' &&
    Math.abs(item.place.latitude - point.latitude) < 0.000005 &&
    Math.abs(item.place.longitude - point.longitude) < 0.000005);
  useEffect(() => { dialog.current?.showModal?.(); }, []);
  async function save(id?: string) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const favorite = existing ?? createFavoritePlace(place);
      if (!existing) await saveFavorite(favorite);
      if (id) await updateSavedPlaces(current => ({ ...current, collections: current.collections.map(row =>
        row.id === id ? { ...row, favoriteIds: [...new Set([...row.favoriteIds, favorite.id])] } : row) }));
      setNotice(id ? 'Lugar añadido a la colección.' : 'Lugar guardado en Favoritos.');
    } catch {
      setNotice('No se pudo completar la operación. Revisa Favoritos y vuelve a intentarlo.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return <dialog ref={dialog} className="cycling-layers-dialog" aria-label={label} onCancel={close}>
    <header><h2>{label}</h2><button type="button" className="button button--quiet" onClick={close}>Cerrar</button></header>
    <p>{kind} · {properties.zone}</p>
    {properties.kind && <p>Consulta la disponibilidad directamente con el lugar.</p>}
    <p>{point.latitude.toFixed(5)}, {point.longitude.toFixed(5)}</p>
    {properties.bicycle_parking && <p>Tipo registrado: {properties.bicycle_parking}</p>}
    {properties.capacity && /^\d+$/.test(properties.capacity) && <p>Capacidad registrada: {properties.capacity}</p>}
    {properties.access && <p>Acceso registrado: {properties.access}</p>}
    <p><ExternalLinkAnchor href={`https://www.openstreetmap.org/${properties.osm}`}>Fuente: OpenStreetMap</ExternalLinkAnchor></p>
    <div className="place-detail__actions">
      <button type="button" className="button button--primary" onClick={() => plan(place)}>Cómo llegar</button>
      <button type="button" className="button button--quiet" disabled={busy || Boolean(existing)} onClick={() => void save()}>
        {existing ? 'En Favoritos' : 'Guardar en Favoritos'}</button>
    </div>
    {collections.length > 0 && <label className="cycling-layer-option">Colección
      <select value={collection} onChange={event => setCollection(event.target.value)}>
        <option value="">Selecciona una colección</option>
        {collections.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
      </select>
      <button type="button" className="button button--quiet" disabled={!collection || busy} onClick={() => void save(collection)}>Añadir</button>
    </label>}
    {notice && <p role="status">{notice}</p>}
  </dialog>;
}
