import { Link } from 'react-router-dom';
import { weeklyChallenges } from '../data/challenges';
import type { CompletedTrip } from '../data/types';
import '../pages/rubric.css';

const distance = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 });

export function WeeklyChallenges({ trips }: { trips: CompletedTrip[] }) {
  return <section className="rubric-card" aria-labelledby="weekly-challenges">
    <h2 id="weekly-challenges">Retos de la semana</h2>
    <p>Cuenta la distancia GPS de los recorridos que guardes de lunes a domingo.</p>
    <div className="rubric-results">
      {weeklyChallenges(trips).map(({ label, progress, goal }) =>
        <div key={label}><strong>{label}</strong>
          <progress aria-label={label} value={Math.min(progress, goal)} max={goal} />
          <p>{distance.format(progress)} de {goal} km{progress >= goal ? ' · Completado' : ''}</p>
        </div>)}
    </div>
    <Link to="/impact/studio">Compartir logros en el Estudio creativo</Link>
  </section>;
}
