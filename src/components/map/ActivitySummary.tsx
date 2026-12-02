import { Bike, Check, Footprints, Share2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { activityFromSession, type CarSubstitution } from '../../data/gpsActivity';
import { CAR_CO2_KG_PER_KM, CAR_CO2_SOURCE_URL, eligibleCarMeters } from '../../data/statistics';
import type { NavigationEngine, NavigationSession } from '../../navigation/navigationEngine';
import { shareActivity } from '../../services/platform/shareActivity';
import { useEcoRutaData } from '../../state/DataContext';
import { usePreferences } from '../../state/PreferencesContext';
import { formatDateTime, formatDistance, formatMeasuredDuration } from '../../utils/format';
import { ExternalLinkAnchor } from '../ExternalLinkAnchor';
import { ActivityTrace } from './ActivityTrace';
import './activitySummary.css';

export function ActivitySummary({ session, engine, close }: { session: NavigationSession; engine: NavigationEngine; close: () => void }) {
  const { saveTrip, trips, ready } = useEcoRutaData();
  const { preferences } = usePreferences();
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [substitution, setSubstitution] = useState<CarSubstitution>('unknown');
  const [includeTrace, setIncludeTrace] = useState(false);
  const [includeImpact, setIncludeImpact] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [stored, setStored] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const trip = activityFromSession(session, name, notes, substitution);
  const alreadySaved = stored || trips.some((item) => item.id === session.id);

  async function perform(action: 'save' | 'discard' | 'share') {
    if (lock.current || (action === 'save' && (!trip || !ready || (!preferences.allowTripStorage && !alreadySaved)))
      || (action === 'discard' && (!ready || alreadySaved || !discard))) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      if (action === 'share') {
        if (trip) await shareActivity(trip, includeTrace, includeImpact);
        return;
      }
      if (action === 'save' && trip && !alreadySaved) {
        await saveTrip(trip, true);
        setStored(true);
      }
      await engine.resolveFinished(session.id, action === 'save' ? 'saved' : 'discarded');
      close();
    } catch {
      setError(action === 'share' ? 'No se pudo compartir la tarjeta.' : 'No se pudo completar la operación. Tu sesión sigue disponible.');
    } finally { lock.current = false; setBusy(false); }
  }

  const co2 = trip ? eligibleCarMeters(trip) * CAR_CO2_KG_PER_KM / 1000 : 0;
  const speed = trip?.gps && trip.durationSeconds >= 30 && trip.distanceMeters >= 30
    && trip.gps.reliableMeters >= trip.distanceMeters * 0.8
    ? trip.distanceMeters / trip.durationSeconds * 3.6 : null;
  const Mode = session.route.mode === 'walk' ? Footprints : Bike;
  return <section className="activity-summary" aria-labelledby="activity-summary-title">
    <div className="activity-summary__body">
      <header className="activity-summary__header">
        <span className="activity-summary__badge"><Check aria-hidden="true" /></span>
        <p className="eyebrow"><Mode aria-hidden="true" /> {session.route.mode === 'walk' ? 'A pie' : 'En bicicleta'}</p>
        <h1 id="activity-summary-title">{session.arrived ? 'Llegaste a tu destino' : 'Recorrido terminado antes de llegar'}</h1>
        {trip && <p>{formatDateTime(trip.completedAt)} · {trip.origin.label} → {trip.destination.label} (planificado)</p>}
      </header>
      {trip?.gps ? <>
        <section className="activity-summary__card" aria-label="Mediciones del recorrido">
          <h2>Trazado registrado</h2>
          <ActivityTrace trace={trip.gps.trace} />
          <p>Las interrupciones de GPS dejan cortes en el trazado.{trip.gps.traceLimited ? ' La vista muestra solo los primeros puntos registrados.' : ''}</p>
          <dl className="activity-summary__metrics">
            <div><dt>Distancia GPS</dt><dd>{formatDistance(trip.distanceMeters)}</dd></div>
            <div><dt>Tiempo activo</dt><dd>{formatMeasuredDuration(trip.durationSeconds)}</dd></div>
            <div><dt>Tiempo total</dt><dd>{formatMeasuredDuration(trip.gps.totalSeconds)}</dd></div>
            {speed !== null && <div><dt>Velocidad media aprox.</dt><dd>{speed.toLocaleString('es-PE', { maximumFractionDigits: 1 })} km/h</dd></div>}
          </dl>
        </section>
        <section className="activity-summary__card" aria-label="Detalles de la actividad">
          <label>Nombre del recorrido<input value={name} maxLength={120} onChange={(event) => setName(event.target.value)} placeholder="Mi recorrido" /></label>
          <label>Notas personales<textarea value={notes} maxLength={1000} onChange={(event) => setNotes(event.target.value)} rows={2} /></label>
          <label>¿Sustituyó un viaje en automóvil?<select value={substitution} onChange={(event) => setSubstitution(event.target.value as CarSubstitution)}>
            <option value="unknown">No estoy seguro</option><option value="yes">Sí</option><option value="no">No</option>
          </select></label>
          {co2 > 0 && <strong>{co2.toLocaleString('es-PE', { maximumFractionDigits: 3 })} kg de CO₂ potencialmente evitados</strong>}
          <p>Estimación: 0,2 kg de CO₂ por km con GPS fiable al sustituir un automóvil M1 moderno a gasolina. <ExternalLinkAnchor href={CAR_CO2_SOURCE_URL}>Metodología del MTC</ExternalLinkAnchor></p>
        </section>
        <section className="activity-summary__card">
          <h2>Compartir actividad</h2>
          <p>La tarjeta excluye direcciones, nombre personal, notas y fecha. El trazado puede revelar dónde te desplazaste.</p>
          {trip.gps.trace.some((line) => line.length > 1) && <label><input type="checkbox" checked={includeTrace} onChange={(event) => setIncludeTrace(event.target.checked)} /> Incluir trazado GPS</label>}
          <label><input type="checkbox" checked={includeImpact} onChange={(event) => setIncludeImpact(event.target.checked)} /> Incluir impacto estimado si corresponde</label>
          <button className="button button--quiet" type="button" disabled={busy} onClick={() => void perform('share')}><Share2 aria-hidden="true" /> Compartir tarjeta</button>
        </section>
      </> : <p>Esta sesión anterior no conserva el origen y destino necesarios para guardarla.</p>}
      {trip && !preferences.allowTripStorage && !alreadySaved && <p>El guardado de recorridos está desactivado en Ajustes.</p>}
      {error && <p role="alert">{error}</p>}
      <footer className="activity-summary__actions">
        {trip && <button className="button button--primary" type="button" disabled={busy || !ready || (!preferences.allowTripStorage && !alreadySaved)}
          onClick={() => void perform('save')}>{alreadySaved ? 'Cerrar resumen guardado' : 'Guardar recorrido'}</button>}
        {!alreadySaved && <button className="button button--quiet" type="button" disabled={busy || !ready} onClick={() => setDiscard(true)}>Descartar recorrido</button>}
      </footer>
      {discard && !alreadySaved && <div className="activity-summary__card" role="group" aria-label="Confirmar descarte">
        <p>¿Descartar el recorrido? No se añadirá al historial.</p>
        <button className="button button--quiet" type="button" disabled={busy} onClick={() => setDiscard(false)}>Conservar</button>
        <button className="button button--danger" type="button" disabled={busy} onClick={() => void perform('discard')}>Sí, descartar</button>
      </div>}
    </div>
  </section>;
}
