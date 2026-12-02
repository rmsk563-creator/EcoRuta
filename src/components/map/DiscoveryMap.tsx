import { useEffect, useRef } from 'react';
import * as maplibre from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import worker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { getGeoapifyStyleUrl, LIMA_CENTER } from '../../config/geoapify';
import type { Coordinates, ExplorePlace } from '../../services/geoapify/types';

maplibre.setWorkerUrl(worker);
const source = 'discovery-places';
const colors = ['#087c60', '#9a471f', '#7357b1', '#1473a0', '#426724', '#84506d', '#865b16'];
interface Props {
  places: ExplorePlace[];
  palette: number;
  theme: 'light' | 'dark';
  location: Coordinates | null;
  onSelect: (place: ExplorePlace) => void;
  onZone?: (center: Coordinates) => void;
}

export default function DiscoveryMap(props: Props) {
  const node = useRef<HTMLDivElement>(null);
  const map = useRef<maplibre.Map | null>(null);
  const latest = useRef(props);
  latest.current = props;
  const update = useRef<() => void>(() => undefined);
  useEffect(() => {
    if (!node.current) return;
    const instance = new maplibre.Map({
      container: node.current, style: getGeoapifyStyleUrl(props.theme),
      center: [LIMA_CENTER.longitude, LIMA_CENTER.latitude], zoom: 12,
    });
    map.current = instance;
    instance.addControl(new maplibre.AttributionControl({ compact: true }), 'bottom-left');
    update.current = () => {
      const points = instance.getSource(source) as maplibre.GeoJSONSource | undefined;
      if (!points) return;
      void points.setData({ type: 'FeatureCollection', features: latest.current.places.map((place) => ({
        type: 'Feature', properties: { id: place.id, color: colors[latest.current.palette] ?? colors[0] },
        geometry: { type: 'Point', coordinates: [place.coordinates.longitude, place.coordinates.latitude] },
      })) });
    };
    instance.on('load', () => {
      instance.addSource(source, { type: 'geojson', cluster: true, clusterRadius: 40, data: { type: 'FeatureCollection', features: [] } });
      instance.addLayer({ id: 'place-dots', source, type: 'circle', filter: ['!', ['has', 'point_count']],
        paint: { 'circle-color': ['get', 'color'], 'circle-radius': 9, 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
      instance.addLayer({ id: 'place-clusters', source, type: 'circle', filter: ['has', 'point_count'],
        paint: { 'circle-color': '#08664f', 'circle-radius': 17, 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
      instance.addLayer({ id: 'place-count', source, type: 'symbol', filter: ['has', 'point_count'],
        layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-size': 12 }, paint: { 'text-color': '#fff' } });
      instance.on('click', 'place-dots', (event) => {
        const found = latest.current.places.find((place) => place.id === event.features?.[0]?.properties.id);
        if (found) latest.current.onSelect(found);
      });
      instance.on('click', 'place-clusters', (event) => {
        const cluster = event.features?.[0];
        if (!cluster || cluster.geometry.type !== 'Point') return;
        const center = cluster.geometry.coordinates as [number, number];
        void (instance.getSource(source) as maplibre.GeoJSONSource).getClusterExpansionZoom(cluster.properties.cluster_id)
          .then((zoom) => { if (map.current === instance) instance.easeTo({ center, zoom }); }).catch(() => undefined);
      });
      update.current();
      const places = latest.current.places;
      if (places.length) {
        const bounds = new maplibre.LngLatBounds();
        places.forEach(({ coordinates }) => bounds.extend([coordinates.longitude, coordinates.latitude]));
        instance.fitBounds(bounds, { padding: 42, maxZoom: 16, duration: 0 });
      }
    });
    return () => { update.current = () => undefined; map.current = null; instance.remove(); };
  }, [props.theme]);
  useEffect(() => { update.current(); }, [props.places, props.palette]);
  return <div className="discovery-map">
    <div ref={node} className="discovery-map__canvas" aria-label="Mapa de lugares" />
    <div className="discovery-map__actions">
      {props.onZone && <button className="button button--quiet" type="button" onClick={() => {
        const center = map.current?.getCenter();
        if (center) props.onZone?.({ latitude: center.lat, longitude: center.lng });
      }}>Buscar en esta zona</button>}
      {props.location && <button className="button button--quiet" type="button" onClick={() => {
        if (props.location) map.current?.easeTo({ center: [props.location.longitude, props.location.latitude], zoom: 14 });
      }}>Centrar en mi ubicación</button>}
    </div>
  </div>;
}
