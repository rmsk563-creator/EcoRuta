import { useEffect, useRef } from 'react';
import { ExternalLinkAnchor } from '../ExternalLinkAnchor';
import { findTransit, transitDate, type TransitStation } from '../../data/transit/catalog';
import { formatDistance } from '../../utils/format';

export function TransitDetail({ station, close, plan }: {
  station: TransitStation; close: () => void; plan: (station: TransitStation) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal?.(); }, []);
  const nearby = findTransit('', 'all', station.coordinates)
    .filter(place => place.kind !== station.kind && place.distanceMeters !== undefined && place.distanceMeters <= 250)
    .slice(0, 3);
  return <dialog ref={dialog} className="cycling-layers-dialog" aria-label={station.label} onCancel={close}>
    <header><h2>{station.label}</h2><button type="button" className="button button--quiet" onClick={close}>Cerrar</button></header>
    <p>{station.detail}{station.distanceMeters !== undefined && ` · ${formatDistance(station.distanceMeters)} en línea recta`}</p>
    <p>Ubicación cartográfica aproximada. Verifica el acceso en el lugar.</p>
    <p>Datos estáticos del {transitDate} · <ExternalLinkAnchor href={`https://www.openstreetmap.org/${station.osm}`}>© OpenStreetMap contributors</ExternalLinkAnchor></p>
    {nearby.length > 0 && <><h3>Otras paradas cerca</h3>
      <ul>{nearby.map(place => <li key={place.id}>{place.label} · {place.detail} · {formatDistance(place.distanceMeters!)} en línea recta</li>)}</ul>
      <p>La cercanía no confirma una conexión de servicio.</p>
    </>}
    <button type="button" className="button button--primary" onClick={() => plan(station)}>Planificar caminata</button>
  </dialog>;
}
