import { Layers3 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { transitDate } from '../../data/transit/catalog';
import type { FeatureCollection, LineString, Point } from 'geojson';
import { ExternalLinkAnchor } from '../ExternalLinkAnchor';
import './cyclingLayers.css';

export type CyclingLayer = 'cycleways' | 'parking' | 'services';
export type ParkingProperties = { osm: string; zone: string; name?: string; kind?: 'workshop' | 'self-service'; capacity?: string; access?: string; bicycle_parking?: string };
export type CyclingData = FeatureCollection<LineString | Point>;
const storageKey = 'ecoruta.cycling-layers.v1';
const names: Record<CyclingLayer, string> = { cycleways: 'Ciclovías', parking: 'Cicloparqueaderos', services: 'Reparación de bicicletas' };
const cache = new Map<CyclingLayer, CyclingData>();

export function parseCyclingData(input: unknown, layer: CyclingLayer): CyclingData {
  const data = input as CyclingData;
  if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features)) throw new Error('Invalid data');
  const ids = new Set<string>();
  const position = (point: unknown) => Array.isArray(point) && point.length === 2 &&
    point.every(Number.isFinite) && point[0] >= -77.073 && point[0] <= -76.951 &&
    point[1] >= -12.173 && point[1] <= -12.033;
  return { type: 'FeatureCollection', features: data.features.filter(feature => {
    const { geometry, properties } = feature ?? {};
    if (!properties?.osm || typeof properties.zone !== 'string') return false;
    if (layer !== 'cycleways' ? geometry?.type !== 'Point' || !position(geometry.coordinates)
      : geometry?.type !== 'LineString' || geometry.coordinates.length < 2 || !geometry.coordinates.every(position)) return false;
    if (layer === 'services' && !['workshop', 'self-service'].includes(properties.kind)) return false;
    const key = JSON.stringify(geometry);
    if (ids.has(key)) return false;
    ids.add(key);
    return true;
  }) };
}

function savedLayers(): Record<CyclingLayer, boolean> {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    return { cycleways: data.cycleways === true, parking: data.parking === true, services: data.services === true };
  } catch { return { cycleways: false, parking: false, services: false }; }
}

export function useCyclingLayers(active: boolean) {
  const [enabled, setEnabled] = useState(savedLayers);
  const [results, setResults] = useState<Partial<Record<CyclingLayer, CyclingData | 'error'>>>({});
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    for (const layer of ['cycleways', 'parking', 'services'] as const) {
      if (!enabled[layer] || cache.has(layer)) continue;
      void fetch(`${import.meta.env.BASE_URL}infrastructure/lima-pilot-v2/${layer}.geojson`, { signal: controller.signal })
        .then(response => { if (!response.ok) throw new Error('Unavailable'); return response.json(); })
        .then(input => {
          if (controller.signal.aborted) return;
          const data = parseCyclingData(input, layer);
          cache.set(layer, data);
          setResults(previous => ({ ...previous, [layer]: data }));
        })
        .catch(() => {
          if (!controller.signal.aborted) setResults(previous => ({ ...previous, [layer]: 'error' }));
        });
    }
    return () => controller.abort();
  }, [active, enabled, retry]);
  const result = (layer: CyclingLayer) => active && enabled[layer] ? cache.get(layer) ?? results[layer] : undefined;
  function toggle(layer: CyclingLayer) {
    const next = { ...enabled, [layer]: !enabled[layer] };
    setEnabled(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Optional preference. */ }
  }
  function enableAll() {
    const next = { cycleways: true, parking: true, services: enabled.services };
    setEnabled(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Optional preference. */ }
  }
  return { enabled, toggle, enableAll, cycleways: result('cycleways'), parking: result('parking'), services: result('services'), retry: () => {
    setResults({});
    setRetry(n => n + 1);
  } };
}

export const cyclingKinds = [
  ['cycleway', 'Vía ciclista', '#8b35c7', '#d397ff', [1, 0]],
  ['track', 'Ciclovía segregada', '#007a61', '#53e6c0', [1, 0]],
  ['lane', 'Carril bici', '#005abb', '#8bc0ff', [4, 2]],
  ['shared_lane', 'Vía compartida', '#a04600', '#ffb477', [1, 2]],
  ['path', 'Sendero ciclable', '#776000', '#f1d36a', [2, 1]],
  ['unknown', 'Tipo sin confirmar', '#555d69', '#c5cbd2', [3, 2, 1, 2]],
] as const;

export function CyclingLayers({ state, date, transit }: { state: ReturnType<typeof useCyclingLayers>; date: string; transit?: { enabled: boolean; toggle(): void } }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  return <>
    <button ref={trigger} className="cycling-layers-trigger" aria-label="Capas del mapa" aria-haspopup="dialog"
      type="button" onClick={() => dialog.current?.showModal?.()}><Layers3 aria-hidden="true" /></button>
    <dialog ref={dialog} className="cycling-layers-dialog" aria-label="Capas del mapa" onClose={() => trigger.current?.focus()}>
      <header><h2>Capas del mapa</h2><button className="button button--quiet" type="button" onClick={() => dialog.current?.close()}>Cerrar</button></header>
      {(Object.keys(names) as CyclingLayer[]).map(layer => <label key={layer} className="cycling-layer-option">
        <input type="checkbox" checked={state.enabled[layer]} onChange={() => state.toggle(layer)} />{names[layer]}
        {state.enabled[layer] && state[layer] === undefined && <small role="status">Cargando…</small>}
        {state.enabled[layer] && state[layer] === 'error' && <small role="status">Capa no disponible</small>}
      </label>)}
      {(state.cycleways === 'error' || state.parking === 'error' || state.services === 'error') && <button className="button button--quiet" type="button" onClick={state.retry}>Reintentar</button>}
      {transit && <label className="cycling-layer-option">
        <input type="checkbox" checked={transit.enabled} onChange={transit.toggle} /> Transporte público
      </label>}
      {transit?.enabled && <p>Metro (M), Metropolitano (B) y paraderos (P). Datos estáticos del {transitDate}.</p>}
      <h3>Leyenda</h3>
      <ul>{cyclingKinds.map(([kind, label]) => <li key={kind}><i data-kind={kind} aria-hidden="true" />{label}</li>)}
        <li><span aria-hidden="true">Ⓟ</span> Estacionamiento para bicicletas</li>
        <li><span aria-hidden="true">Ⓣ</span> Taller o estación de reparación</li></ul>
      <p>Cobertura piloto en zonas de Lima Centro, Miraflores, Barranco, San Isidro y Surco. Verifica las condiciones en el lugar.</p>
      <p><ExternalLinkAnchor href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors, ODbL</ExternalLinkAnchor> · Extracto {date}</p>
    </dialog>
  </>;
}
