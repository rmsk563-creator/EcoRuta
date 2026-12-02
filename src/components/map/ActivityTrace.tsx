import { tracePaths } from '../../data/gpsActivity';

export function ActivityTrace({ trace }: { trace: [number, number][][] }) {
  const paths = tracePaths(trace);
  if (!paths.length) return <p>Trazado GPS no disponible.</p>;
  return <svg className="activity-trace" viewBox="0 0 320 140" role="img" aria-label="Mapa esquemático del trazado GPS registrado">
    {paths.map((line, index) => line.length === 1
      ? <circle key={index} cx={line[0][0]} cy={line[0][1]} r="3" fill="currentColor" />
      : <polyline key={index} points={line.join(' ')} fill="none" stroke="currentColor"
        strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />)}
  </svg>;
}
