import { useState } from 'react';
import { Link } from 'react-router-dom';
import { estimateMobility, estimatedSpeeds } from '../data/previewMobility';
import { CAR_CO2_KG_PER_KM, CAR_CO2_SOURCE_URL } from '../data/statistics';
import { usePreferences } from '../state/PreferencesContext';
import './rubric.css';

const names = { walk: 'Caminata', bicycle: 'Bicicleta' } as const;
const format = (n: number) => n.toLocaleString('es-PE', { maximumFractionDigits: 3 });

export function MobilityCalculatorPage() {
  const { preferences } = usePreferences();
  const [mode, setMode] = useState(preferences.preferredMode);
  const [distance, setDistance] = useState('');
  const [replacement, setReplacement] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const estimate = submitted ? estimateMobility(distance, replacement) : null;
  return <div className="page rubric-page">
    <header className="page-header"><Link to="/impact">Volver a Impacto</Link>
      <h1>Calculadora ambiental</h1><p>Compara una caminata y un viaje en bicicleta para la misma distancia.</p></header>
    <form className="rubric-card rubric-fields" noValidate onSubmit={(event) => {
      event.preventDefault(); setSubmitted(true);
    }}>
      <label>Modalidad preferida<select value={mode} onChange={event => setMode(event.target.value === 'bicycle' ? 'bicycle' : 'walk')}>
        <option value="walk">Caminata</option><option value="bicycle">Bicicleta</option>
      </select></label>
      <Link to="/profile/settings">Cambiar mi preferencia habitual</Link>
      <label>Distancia en kilómetros<input inputMode="decimal" value={distance} maxLength={6}
        aria-invalid={submitted && !estimate} aria-describedby={submitted && !estimate ? "mobility-distance-error" : undefined} onChange={event => { setDistance(event.target.value); setSubmitted(false); }} /></label>
      <label className="rubric-check"><input type="checkbox" checked={replacement} onChange={event => setReplacement(event.target.checked)} />
        Este viaje sustituiría un trayecto en automóvil</label>
      {submitted && !estimate && <p id="mobility-distance-error" role="alert">Introduce entre 0,01 y 200 km, con hasta dos decimales.</p>}
      <button className="button button--primary" type="submit">Calcular estimación</button>
    </form>
    {estimate && <section className="rubric-card" aria-live="polite">
      <h2>Comparación estimada</h2>
      <dl className="rubric-results">{([mode, mode === 'walk' ? 'bicycle' : 'walk'] as const).map(option =>
        <div key={option}><dt>{names[option]}</dt><dd>{estimate[option] < 1 ? '< 1' : Math.round(estimate[option])} min</dd>
          <small>Supuesto: {format(estimatedSpeeds[option])} km/h</small>
          <p>Tarifa de transporte: no aplica</p>
          <p>Costo total: no disponible</p></div>)}</dl>
      <p>{estimate.co2Kg === null ? 'CO₂ evitado sin estimación: no se confirmó sustitución de automóvil.'
        : `CO₂ evitado estimado: ${format(estimate.co2Kg)} kg en cualquiera de las dos modalidades.`}</p>
      <p><a href={CAR_CO2_SOURCE_URL} target="_blank" rel="noreferrer">Metodología ambiental</a> · {format(CAR_CO2_KG_PER_KM)} kg CO₂ por km de automóvil.</p>
    </section>}
    <p className="muted">Las estimaciones se calculan sin GPS y no se guardan en tu historial ni en Impacto.</p>
  </div>;
}
