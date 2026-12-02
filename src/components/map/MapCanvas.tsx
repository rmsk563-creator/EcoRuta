import * as maplibregl from 'maplibre-gl';
import type { ErrorEvent as MapLibreErrorEvent, GeoJSONSource, Map as MapLibreMap, MapMouseEvent, Marker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { useEffect, useMemo, useRef } from 'react';
import { getGeoapifyStyleUrl, LIMA_BOUNDS, LIMA_CENTER } from '../../config/geoapify';
import type { Coordinates, EndpointRole, PlaceSelection, RouteMode, RouteResult } from '../../services/geoapify/types';
import { angleDelta, interpolatePose, navigationPose, navigationZoom, type CameraPose } from '../../navigation/navigationCamera';
import { routeChoiceKey } from '../../navigation/routeAlternatives';
import { distanceBetween, prepareRoute } from '../../navigation/routeProgress';
import type { FeatureCollection, Point } from 'geojson';
import { transitStationById, type TransitStation } from '../../data/transit/catalog';
import { cyclingKinds, type CyclingData, type ParkingProperties } from './CyclingLayers';

interface MapCanvasProps {
  theme: 'light' | 'dark';
  origin: PlaceSelection | null;
  destination: PlaceSelection | null;
  userLocation: Coordinates | null;
  routes: RouteResult[];
  selectedMode: RouteMode;
  selectedChoice?: string;
  onRouteSelect?: (key: string) => void;
  routeOnly?: boolean;
  activeEndpoint: EndpointRole;
  onMapSelect: (coordinates: Coordinates) => void;
  onError: (message: string) => void;
  cycleways?: CyclingData;
  parking?: CyclingData;
  services?: CyclingData;
  transit?: FeatureCollection<Point>;
  onStation?: (station: TransitStation) => void;
  onParking?: (position: Coordinates, properties: ParkingProperties) => void;
  navigation?: { camera: 'follow' | 'overview' | 'free'; onManualMove: () => void; progress: number | null; heading: number | null; speed: number | null; nextMeters: number | null; tilted: boolean };
}

const ROUTE_STYLES: Record<RouteMode, { color: string; label: string }> = {
  walk: { color: '#087f5b', label: 'Ruta a pie' },
  bicycle: { color: '#1f78b4', label: 'Ruta en bicicleta' },
};

maplibregl.setWorkerUrl(workerUrl);

function createMarker(label: string, kind: 'origin' | 'destination' | 'user') {
  const element = document.createElement('div');
  const text = document.createElement('span');
  element.className = `map-marker map-marker--${kind}`;
  text.textContent = label;
  element.append(text);
  element.setAttribute('aria-label', kind === 'user' ? 'Tu ubicación' : kind === 'origin' ? 'Origen' : 'Destino');
  return element;
}

export function updateMarker(
  current: Marker | null,
  map: MapLibreMap,
  coordinates: Coordinates | null,
  label: string,
  kind: 'origin' | 'destination' | 'user',
) {
  if (!coordinates) {
    current?.remove();
    return null;
  }
  const position: [number, number] = [coordinates.longitude, coordinates.latitude];
  if (current) return current.setLngLat(position);
  return new maplibregl.Marker({ element: createMarker(label, kind), anchor: 'center' })
    .setLngLat(position)
    .addTo(map);
}

function routeFeature(route: RouteResult, selected: boolean) {
  return {
    type: 'Feature' as const,
    properties: { choice: routeChoiceKey(route), selected },
    geometry: route.geometry.type === 'LineString'
      ? { type: 'LineString' as const, coordinates: route.geometry.coordinates as number[][] }
      : { type: 'MultiLineString' as const, coordinates: route.geometry.coordinates as number[][][] },
  };
}

function ensureRouteLayers(map: MapLibreMap) {
  (Object.keys(ROUTE_STYLES) as RouteMode[]).forEach((mode) => {
    const sourceId = `ecoruta-${mode}`;
    if (!map.getSource(sourceId)) {
      map.addSource(sourceId, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
    }
    if (!map.getLayer(sourceId)) {
      map.addLayer({
        id: sourceId,
        type: 'line',
        source: sourceId,
        layout: { 'line-cap': 'round', 'line-join': 'round', 'line-sort-key': ['case', ['get', 'selected'], 1, 0] },
        paint: {
          'line-color': ROUTE_STYLES[mode].color,
          'line-width': 5,
          'line-opacity': 0.82,
        },
      });
    }
  });
}

function allRouteCoordinates(routes: RouteResult[]) {
  return routes.flatMap((route) => (
    route.geometry.type === 'LineString'
      ? route.geometry.coordinates as number[][]
      : (route.geometry.coordinates as number[][][]).flat()
  ));
}

export function getEndpointViewport(origin: PlaceSelection | null, destination: PlaceSelection | null) {
  const positions = [origin, destination].flatMap((place) => place
    ? [[place.coordinates.longitude, place.coordinates.latitude] as [number, number]]
    : []);
  if (positions.length === 0) return null;
  return {
    key: positions.map(([longitude, latitude]) => `${longitude.toFixed(6)},${latitude.toFixed(6)}`).join('|'),
    positions,
  };
}

export function MapCanvas(props: MapCanvasProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const loaded = useRef(false);
  const originMarker = useRef<Marker | null>(null);
  const destinationMarker = useRef<Marker | null>(null);
  const userMarker = useRef<Marker | null>(null);
  const selectHandler = useRef(props.onMapSelect);
  const errorHandler = useRef(props.onError);
  const routeSelectHandler = useRef(props.onRouteSelect);
  routeSelectHandler.current = props.onRouteSelect;
  const stationHandler = useRef(props.onStation);
  stationHandler.current = props.onStation;
  const parkingHandler = useRef(props.onParking);
  parkingHandler.current = props.onParking;
  const focusedEndpoints = useRef('');
  const fittedRoutes = useRef<RouteResult[] | null>(null);
  const overviewRoute = useRef<RouteResult | null>(null);
  const markerPose = useRef<CameraPose | null>(null);
  const markerTarget = useRef<CameraPose | null>(null);
  const lastCamera = useRef<{ tilted: boolean; position: Coordinates; zoom: number; bearing: number } | null>(null);
  const inNavigation = Boolean(props.navigation);
  const progress = props.navigation?.progress ?? 0;
  const navigationSegments = useMemo(() => inNavigation && props.routes[0]
    ? prepareRoute(props.routes[0].geometry).segments : [], [inNavigation, props.routes]);
  const manualMove = useRef(props.navigation?.onManualMove);
  manualMove.current = props.navigation?.onManualMove;

  selectHandler.current = props.onMapSelect;
  errorHandler.current = props.onError;

  useEffect(() => {
    if (!container.current) return undefined;
    const instance = new maplibregl.Map({
      container: container.current,
      style: props.routeOnly ? {
        version: 8, sources: {}, layers: [{ id: 'route-background', type: 'background',
          paint: { 'background-color': props.theme === 'dark' ? '#182924' : '#e7f0eb' } }],
      } : getGeoapifyStyleUrl(props.theme),
      center: [LIMA_CENTER.longitude, LIMA_CENTER.latitude],
      zoom: 11.2,
      minZoom: 9,
      maxZoom: 20,
      maxBounds: [[LIMA_BOUNDS.west, LIMA_BOUNDS.south], [LIMA_BOUNDS.east, LIMA_BOUNDS.north]],
      attributionControl: false,
    });
    map.current = instance;
    if (!manualMove.current) instance.addControl(new maplibregl.AttributionControl({ compact: true }), 'top-left');
    instance.addControl(new maplibregl.NavigationControl({ showCompass: true, showZoom: !manualMove.current }), 'top-right');
    if (manualMove.current) instance.on('movestart', (event) => {
      if (event.originalEvent) manualMove.current?.();
    });
    instance.on('load', () => {
      loaded.current = true;
      if (manualMove.current && props.theme === 'dark') {
        for (const [id, color] of Object.entries({
          highway_path: '#475852', highway_minor: '#4e625b',
          highway_major_inner: '#63786e', highway_motorway_inner: '#728a7d',
        })) {
          if (instance.getLayer(id)) instance.setPaintProperty(id, 'line-color', color);
        }
      }
      ensureRouteLayers(instance);
    });
    instance.on('click', (event: MapMouseEvent) => {
      if (instance.getLayer('transit-dot')) {
        const hit = instance.queryRenderedFeatures(event.point, { layers: ['transit-dot'] })[0];
        if (hit?.geometry.type === 'Point') {
          const [longitude, latitude] = hit.geometry.coordinates;
          if (hit.properties.cluster_id !== undefined) {
            const source = instance.getSource('transit') as GeoJSONSource;
            void source.getClusterExpansionZoom(hit.properties.cluster_id)
              .then(zoom => instance.easeTo({ center: [longitude, latitude], zoom })).catch(() => undefined);
          } else {
            const station = transitStationById(hit.properties.id);
            if (station) stationHandler.current?.(station);
          }
          return;
        }
      }
      const cyclingPoints = ['cycling-services', 'cycling-parking']
        .filter(source => instance.getLayer(`${source}-dot`));
      if (cyclingPoints.length) {
        const point = instance.queryRenderedFeatures(event.point, { layers: cyclingPoints.map(source => `${source}-dot`) })[0];
        if (point?.geometry.type === 'Point') {
          const [longitude, latitude] = point.geometry.coordinates;
          if (point.properties.cluster_id !== undefined) {
            const source = instance.getSource(point.source) as GeoJSONSource;
            void source.getClusterExpansionZoom(point.properties.cluster_id)
              .then(zoom => instance.easeTo({ center: [longitude, latitude], zoom })).catch(() => undefined);
          } else parkingHandler.current?.({ longitude, latitude }, point.properties as ParkingProperties);
          return;
        }
      }
      if (routeSelectHandler.current) {
        const layers = ['ecoruta-walk', 'ecoruta-bicycle'].filter((layer) => Boolean(instance.getLayer(layer)));
        const { x, y } = event.point;
        const hit = layers.length ? instance.queryRenderedFeatures([[x - 9, y - 9], [x + 9, y + 9]], { layers })[0] : undefined;
        if (typeof hit?.properties.choice === 'string') {
          routeSelectHandler.current(hit.properties.choice);
          return;
        }
      }
      selectHandler.current({ longitude: event.lngLat.lng, latitude: event.lngLat.lat });
    });
    instance.on('error', (event: MapLibreErrorEvent) => {
      if (manualMove.current && loaded.current && !navigator.onLine) return;
      if (event.error?.message) errorHandler.current('El mapa no pudo cargar todos sus datos. Revisa la API key, sus restricciones y tu conexión.');
    });
    return () => {
      loaded.current = false;
      markerPose.current = markerTarget.current = lastCamera.current = overviewRoute.current = fittedRoutes.current = null;
      originMarker.current?.remove();
      destinationMarker.current?.remove();
      userMarker.current?.remove();
      originMarker.current = null;
      destinationMarker.current = null;
      userMarker.current = null;
      instance.remove();
      map.current = null;
    };
  }, [props.theme]);

  useEffect(() => {
    const instance = map.current;
    if (!instance || props.navigation) return;
    const update = () => {
      ensureRouteLayers(instance);
      const before = 'ecoruta-walk';
      if (props.cycleways && !instance.getSource('cycling-lines')) {
        instance.addSource('cycling-lines', { type: 'geojson', data: props.cycleways,
          attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' });
        for (const [kind, , light, dark, dash] of cyclingKinds) {
          instance.addLayer({ id: `cycling-${kind}`, type: 'line', source: 'cycling-lines',
            filter: ['==', ['get', 'kind'], kind], minzoom: 10, paint: {
              'line-color': props.theme === 'dark' ? dark : light,
              'line-width': 3, 'line-dasharray': [...dash],
            } }, before);
        }
      }
      for (const [key, data, letter, color] of [
        ['parking', props.parking, 'P', '#245f62'], ['services', props.services, 'T', '#6b4484'],
      ] as const) {
        const source = `cycling-${key}`;
        if (data && !instance.getSource(source)) {
          instance.addSource(source, { type: 'geojson', cluster: true, clusterRadius: 42,
            clusterMaxZoom: 15, data,
            attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' });
          instance.addLayer({ id: `${source}-dot`, type: 'circle', source, minzoom: 11,
            paint: { 'circle-radius': ['case', ['has', 'point_count'], 14, 10],
              'circle-color': color, 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } }, before);
          instance.addLayer({ id: `${source}-label`, type: 'symbol', source, minzoom: 11,
            layout: { 'text-field': ['case', ['has', 'point_count'], ['to-string', ['get', 'point_count']], letter],
              'text-size': 11, 'text-allow-overlap': true }, paint: { 'text-color': '#fff' } }, before);
        }
        for (const id of [`${source}-dot`, `${source}-label`]) if (instance.getLayer(id))
          instance.setLayoutProperty(id, 'visibility', data ? 'visible' : 'none');
      }
      if (props.transit && !instance.getSource('transit')) {
        instance.addSource('transit', { type: 'geojson', data: props.transit, cluster: true, clusterRadius: 48,
          clusterMaxZoom: 15, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' });
        instance.addLayer({ id: 'transit-dot', type: 'circle', source: 'transit', paint: {
          'circle-radius': ['case', ['has', 'point_count'], 16, 11],
          'circle-color': ['match', ['get', 'kind'], 'metro', '#1154a0', 'brt', '#803b97', 'bus', '#345c4d', '#234b70'],
          'circle-stroke-color': '#fff', 'circle-stroke-width': 2,
        } });
        instance.addLayer({ id: 'transit-label', type: 'symbol', source: 'transit', layout: {
          'text-field': ['case', ['has', 'point_count'], ['to-string', ['get', 'point_count']],
            ['match', ['get', 'kind'], 'metro', 'M', 'brt', 'B', 'P']],
          'text-size': 11, 'text-allow-overlap': true, 'text-ignore-placement': true,
        }, paint: { 'text-color': '#fff' } });
      } else if (!props.transit && instance.getSource('transit')) {
        instance.removeLayer('transit-label');
        instance.removeLayer('transit-dot');
        instance.removeSource('transit');
      }
      for (const [kind] of cyclingKinds) if (instance.getLayer(`cycling-${kind}`))
        instance.setLayoutProperty(`cycling-${kind}`, 'visibility', props.cycleways ? 'visible' : 'none');
    };
    if (loaded.current) update();
    else instance.once('load', update);
    return () => { instance.off('load', update); };
  }, [props.cycleways, props.parking, props.services, props.transit, inNavigation, props.theme]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const update = () => {
      originMarker.current = updateMarker(originMarker.current, instance, props.origin?.coordinates ?? null, 'A', 'origin');
      destinationMarker.current = updateMarker(destinationMarker.current, instance, props.destination?.coordinates ?? null, 'B', 'destination');
      ensureRouteLayers(instance);
      (Object.keys(ROUTE_STYLES) as RouteMode[]).forEach((mode) => {
        const selectedChoice = props.selectedChoice ?? `${props.selectedMode}:balanced`;
        const choices = props.routes.filter((route) => route.mode === mode);
        const source = instance.getSource(`ecoruta-${mode}`) as GeoJSONSource | undefined;
        source?.setData({
          type: 'FeatureCollection',
          features: choices.map((route) => routeFeature(route, inNavigation || routeChoiceKey(route) === selectedChoice)),
        });
        instance.setPaintProperty(`ecoruta-${mode}`, 'line-width', ['case', ['get', 'selected'], 7, 4]);
        instance.setPaintProperty(`ecoruta-${mode}`, 'line-opacity', ['case', ['get', 'selected'], 0.96, 0.52]);
      });
      if (!inNavigation) instance.moveLayer(`ecoruta-${props.selectedMode}`);
      const coordinates = allRouteCoordinates(props.routes);
      if (inNavigation) {
        const route = props.routes[0];
        if (route) {
          const layer = `ecoruta-${route.mode}`;
          const casing = `${layer}-casing`;
          if (!instance.getLayer(casing)) instance.addLayer({
            id: casing, type: 'line', source: layer,
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: { 'line-color': props.theme === 'dark' ? '#102821' : '#f7fbf9', 'line-width': 12 },
          }, layer);
          instance.setPaintProperty(layer, 'line-color', props.theme === 'dark' ? '#64e3b5' : '#007657');
          instance.setPaintProperty(layer, 'line-width', 8);
        }
        if (!instance.getSource('ecoruta-traveled')) {
          instance.addSource('ecoruta-traveled', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          instance.addLayer({ id: 'ecoruta-traveled', type: 'line', source: 'ecoruta-traveled',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: { 'line-color': props.theme === 'dark' ? '#79928b' : '#647974', 'line-width': 8 } });
        }
        return;
      }
      if (coordinates.length > 1) {
        if (fittedRoutes.current === props.routes) return;
        fittedRoutes.current = props.routes;
        const bounds = coordinates.reduce(
          (value, coordinate) => value.extend(coordinate as [number, number]),
          new maplibregl.LngLatBounds(coordinates[0] as [number, number], coordinates[0] as [number, number]),
        );
        instance.fitBounds(bounds, { padding: 72, maxZoom: 15, duration: 650 });
      } else {
        fittedRoutes.current = null;
        const viewport = getEndpointViewport(props.origin, props.destination);
        if (!viewport) focusedEndpoints.current = '';
        else if (viewport.key !== focusedEndpoints.current) {
          focusedEndpoints.current = viewport.key;
          if (viewport.positions.length === 1) {
            instance.easeTo({ center: viewport.positions[0]!, zoom: Math.max(instance.getZoom(), 15), duration: 650 });
          } else {
            const bounds = new maplibregl.LngLatBounds(viewport.positions[0], viewport.positions[0]);
            viewport.positions.slice(1).forEach((position) => bounds.extend(position));
            instance.fitBounds(bounds, { padding: 72, maxZoom: 15, duration: 650 });
          }
        }
      }
    };
    if (loaded.current) update();
    else instance.once('load', update);
    return () => { instance.off('load', update); };
  }, [props.destination, props.origin, props.routes, props.selectedMode, props.selectedChoice, inNavigation, props.theme]);

  useEffect(() => {
    const instance = map.current;
    if (!instance || !inNavigation) return;
    const update = () => {
      const lines = [];
      for (const { start, end, meters, accumulated } of navigationSegments) {
        if (accumulated >= progress) break;
        const ratio = Math.min(1, (progress - accumulated) / meters);
        lines.push([[start.longitude, start.latitude], [
          start.longitude + (end.longitude - start.longitude) * ratio,
          start.latitude + (end.latitude - start.latitude) * ratio,
        ]]);
      }
      (instance.getSource('ecoruta-traveled') as GeoJSONSource | undefined)
        ?.setData({ type: 'MultiLineString', coordinates: lines });
    };
    if (loaded.current) update();
    else instance.once('load', update);
    return () => { instance.off('load', update); };
  }, [inNavigation, navigationSegments, progress, props.theme]);

  const heading = props.navigation?.heading ?? null;
  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    const position = props.userLocation;
    let frame = 0;
    const update = () => {
      if (!position || !inNavigation) {
        userMarker.current = updateMarker(userMarker.current, instance, position, '', 'user');
        markerPose.current = markerTarget.current = null;
        return;
      }
      const target = navigationPose(markerTarget.current, position, heading);
      markerTarget.current = target;
      const render = (pose: CameraPose) => {
        markerPose.current = pose;
        const marker = userMarker.current = updateMarker(userMarker.current, instance, pose.position, '', 'user');
        marker?.getElement().classList.toggle('has-heading', target.heading !== null);
        marker?.setRotationAlignment('map').setRotation(pose.heading ?? 0);
      };
      const previous = markerPose.current;
      if (previous?.position === target.position && previous.heading === target.heading) return;
      if (!previous || distanceBetween(previous.position, target.position) > 65 ||
          window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        render(target);
        return;
      }
      const start = performance.now();
      const animate = (now: number) => {
        const fraction = Math.min(1, (now - start) / 360);
        render(fraction === 1 ? target : interpolatePose(previous, target, fraction));
        if (fraction < 1) frame = requestAnimationFrame(animate);
      };
      frame = requestAnimationFrame(animate);
    };
    if (loaded.current) update();
    else instance.once('load', update);
    return () => { instance.off('load', update); cancelAnimationFrame(frame); };
  }, [props.userLocation, heading, inNavigation, props.theme]);

  const camera = props.navigation?.camera;
  const tilted = props.navigation?.tilted ?? false;
  const speed = props.navigation?.speed ?? null;
  const nextMeters = props.navigation?.nextMeters ?? null;
  useEffect(() => {
    const instance = map.current;
    if (!instance || !camera) return;
    const update = () => {
      if (camera !== 'overview') overviewRoute.current = null;
      if (camera === 'free') {
        lastCamera.current = null;
        return;
      }
      const position = props.userLocation;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (camera === 'overview') {
        const key = props.routes[0];
        if (!key || overviewRoute.current === key) return;
        overviewRoute.current = key;
        lastCamera.current = null;
        const points = allRouteCoordinates(props.routes) as [number, number][];
        if (points.length < 2) return;
        const bounds = points.slice(1).reduce((box, point) => box.extend(point), new maplibregl.LngLatBounds(points[0], points[0]));
        const height = instance.getContainer().clientHeight;
        instance.fitBounds(bounds, { bearing: 0, pitch: 0, linear: true,
          padding: { top: Math.min(110, height * 0.24), bottom: Math.min(155, height * 0.34), left: 32, right: 32 },
          maxZoom: 15, duration: reduced ? 0 : 500 });
        return;
      }
      focusedEndpoints.current = '';
      if (!position) return;
      const previous = lastCamera.current;
      const zoom = navigationZoom(props.selectedMode, speed, nextMeters, previous?.zoom ?? null);
      const bearing = tilted ? heading ?? previous?.bearing ?? instance.getBearing() : 0;
      if (previous && previous.tilted === tilted && zoom === previous.zoom
          && Math.abs(angleDelta(previous.bearing, bearing)) < 8 && distanceBetween(previous.position, position) < 4) return;
      lastCamera.current = { tilted, position, zoom, bearing };
      const height = instance.getContainer().clientHeight;
      instance.easeTo({ center: [position.longitude, position.latitude], zoom, pitch: tilted ? 42 : 0,
        bearing, offset: [0, height < 600 ? -12 : Math.min(45, height * 0.055)], duration: reduced ? 0 : 420 });
    };
    if (loaded.current) update();
    else instance.once('load', update);
    return () => { instance.off('load', update); };
  }, [camera, tilted, speed, heading, nextMeters, props.userLocation, props.selectedMode, props.routes, props.theme]);

  return (
    <div className="map-canvas-wrap">
      <div ref={container} className="map-canvas" aria-label="Mapa interactivo de Lima" />
      {!props.navigation && <p className="map-selection-hint" aria-live="polite">
        Toca el mapa para elegir {props.activeEndpoint === 'origin' ? 'el origen' : 'el destino'}.
      </p>}
    </div>
  );
}
