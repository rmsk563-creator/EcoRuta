import { Bike, CalendarDays, ChevronDown, Clock3, Footprints, Route, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { ActivityTrace } from '../components/map/ActivityTrace';
import '../components/map/activitySummary.css';
import type { CompletedTrip } from '../data/types';
import type { MapNavigationState } from '../navigation/mapState';
import { useEcoRutaData } from '../state/DataContext';
import { formatDateTime, formatDistance, formatDuration } from '../utils/format';

type ModeFilter = 'all' | 'walk' | 'bicycle';
type DateFilter = 'all' | '7' | '30' | '365';

export function filterTrips(trips: CompletedTrip[], mode: ModeFilter, days: DateFilter, now = Date.now()) {
  const cutoff = days === 'all' ? -Infinity : now - Number(days) * 86_400_000;
  return trips.filter((trip) => {
    const completed = Date.parse(trip.completedAt);
    return (mode === 'all' || trip.mode === mode) && completed >= cutoff && (days === 'all' || completed <= now);
  })
    .sort((left, right) => Date.parse(right.completedAt) - Date.parse(left.completedAt));
}

export function HistoryPage() {
  const navigate = useNavigate();
  const { trips, ready, error, clearError, deleteTrip, saveTrip } = useEcoRutaData();
  const [mode, setMode] = useState<ModeFilter>('all');
  const [days, setDays] = useState<DateFilter>('all');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState<{ id: string; name: string; notes: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const visibleTrips = useMemo(() => filterTrips(trips, mode, days), [days, mode, trips]);

  const recalculate = (trip: CompletedTrip) => {
    const state: MapNavigationState = {
      origin: trip.origin,
      destination: trip.destination,
      preferredMode: trip.mode,
      source: 'history',
    };
    navigate('/', { state });
  };

  const confirmDelete = async (id: string) => {
    setBusy(true);
    try {
      await deleteTrip(id);
      setDeleting(null);
      setMessage('Recorrido eliminado. Las estadísticas fueron actualizadas.');
    } catch { setMessage('No se pudo eliminar el recorrido. Inténtalo de nuevo.'); }
    finally { setBusy(false); }
  };

  async function saveDetails(trip: CompletedTrip) {
    if (!editing || editing.id !== trip.id) return;
    setBusy(true);
    try {
      await saveTrip({ ...trip, name: editing.name.trim(), notes: editing.notes.trim() });
      setEditing(null);
      setMessage('Detalles del recorrido actualizados.');
    } catch { setMessage('No se pudieron guardar los detalles.'); }
    finally { setBusy(false); }
  }

  return (
    <div className="page collection-page">
      <header className="page-header page-header--compact collection-header">
        <div><p className="eyebrow"><Clock3 aria-hidden="true" /> Historial</p><h1>Recorridos que confirmaste.</h1><p>Una ruta consultada no aparece aquí hasta que indiques explícitamente que la realizaste.</p></div>
        <span className="count-badge">{trips.length} realizados</span>
      </header>

      {(error || message) && <div className="inline-notice" role="status"><p>{error || message}</p><button type="button" onClick={() => { clearError(); setMessage(''); }}>Cerrar</button></div>}

      {!ready ? <div className="data-loading" role="status">Cargando historial local…</div> : trips.length === 0 ? (
        <EmptyState icon={Clock3} title="Todavía no hay recorridos realizados" description="Calcula una ruta y regístrala solo después de haberla realizado." actionLabel="Planificar una ruta" actionTo="/" />
      ) : (
        <>
          <div className="collection-toolbar collection-toolbar--filters">
            <label className="select-control"><span>Modalidad</span><select value={mode} onChange={(event) => setMode(event.target.value as ModeFilter)}><option value="all">Todas</option><option value="walk">Caminar</option><option value="bicycle">Bicicleta</option></select></label>
            <label className="select-control"><span>Fecha</span><select value={days} onChange={(event) => setDays(event.target.value as DateFilter)}><option value="all">Todo el historial</option><option value="7">Últimos 7 días</option><option value="30">Últimos 30 días</option><option value="365">Último año</option></select></label>
          </div>
          {visibleTrips.length === 0 ? <EmptyState icon={CalendarDays} title="No hay recorridos con estos filtros" description="Cambia el periodo o la modalidad para ampliar la búsqueda." /> : (
            <div className="collection-list history-list">
              {visibleTrips.map((trip) => {
                const ModeIcon = trip.mode === 'walk' ? Footprints : Bike;
                const isExpanded = expanded === trip.id;
                return (
                  <article className="collection-card history-card" key={trip.id}>
                    <span className="collection-card__icon"><ModeIcon aria-hidden="true" /></span>
                    <div className="collection-card__body">
                      <span className="type-label">{trip.provider === 'gps' ? (trip.gps?.arrived ? 'Llegada confirmada' : 'Terminó antes de la llegada') : 'Registro anterior · estimado'}</span>
                      <h2>{trip.name || `${trip.origin.label} → ${trip.destination.label}`}</h2>
                      <p>{formatDateTime(trip.completedAt)}</p>
                      <div className="trip-metrics"><span>{formatDistance(trip.distanceMeters)}</span><span>{formatDuration(trip.durationSeconds)}</span><span>{trip.mode === 'walk' ? 'Caminando' : 'Bicicleta'}</span></div>
                      {trip.gps?.trace.some((line) => line.length > 1) && <ActivityTrace trace={trip.gps.trace} />}
                    </div>
                    <div className="collection-card__actions">
                      <button type="button" className="button button--primary button--small" onClick={() => recalculate(trip)}><Route aria-hidden="true" /> Calcular de nuevo</button>
                      <button type="button" className="icon-button" aria-label={`${isExpanded ? 'Ocultar' : 'Ver'} detalles`} aria-expanded={isExpanded} onClick={() => setExpanded(isExpanded ? null : trip.id)}><ChevronDown className={isExpanded ? 'rotate-180' : ''} aria-hidden="true" /></button>
                      <button type="button" className="icon-button icon-button--danger" aria-label="Eliminar recorrido" onClick={() => setDeleting(trip.id)}><Trash2 aria-hidden="true" /></button>
                    </div>
                    {isExpanded && (
                      <div className="trip-details activity-summary__card">
                        <p>{trip.origin.label} → {trip.destination.label} · Ruta planificada</p>
                        <p>{trip.gps ? `Medición GPS · ${formatDuration(trip.gps.totalSeconds)} en total` : 'Distancia y duración estimadas por Geoapify'}</p>
                        {trip.gps && <p>Sustitución de automóvil: {trip.gps.substitution === 'yes' ? 'Sí' : trip.gps.substitution === 'no' ? 'No' : 'No estoy seguro'}</p>}
                        <Link className="button button--quiet" to={`/impact/studio?type=trip&item=${encodeURIComponent(trip.id)}`}>Crear tarjeta del recorrido</Link>
                        {editing?.id === trip.id ? <form className="activity-summary__card" onSubmit={(event) => { event.preventDefault(); void saveDetails(trip); }}>
                          <label>Nombre del recorrido<input maxLength={120} value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} /></label>
                          <label>Notas personales<textarea maxLength={1000} value={editing.notes} onChange={(event) => setEditing({ ...editing, notes: event.target.value })} /></label>
                          <button className="button button--primary" disabled={busy}>Guardar cambios</button>
                          <button className="button button--quiet" type="button" disabled={busy} onClick={() => setEditing(null)}>Cancelar edición</button>
                        </form> : <>
                          {trip.notes && <p>{trip.notes}</p>}
                          <button type="button" className="button button--quiet" disabled={busy} onClick={() => setEditing({ id: trip.id, name: trip.name ?? '', notes: trip.notes ?? '' })}>Editar nombre y notas</button>
                        </>}
                      </div>
                    )}
                    {deleting === trip.id && (
                      <div className="card-confirm" role="group" aria-label="Confirmar eliminación del recorrido"><p>¿Eliminar este recorrido realizado?</p><div><button className="button button--quiet button--small" type="button" disabled={busy} onClick={() => setDeleting(null)}>Cancelar</button><button className="button button--danger button--small" type="button" disabled={busy} onClick={() => void confirmDelete(trip.id)}>Eliminar</button></div></div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

