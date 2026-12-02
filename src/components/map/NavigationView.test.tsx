import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { NavigationEngine, type NavigationSession } from '../../navigation/navigationEngine';
import { watchForegroundGps } from '../../navigation/foregroundGps';
import { NavigationView, type SessionView } from './NavigationView';

vi.mock('../../services/geoapify/client', () => ({ calculateRoute: vi.fn() }));
vi.mock('./MapCanvas', () => ({ MapCanvas: ({ navigation }: { navigation: { camera: string; tilted: boolean; onManualMove: () => void } }) =>
  <button type="button" onClick={navigation.onManualMove} data-camera={navigation.camera} data-tilted={navigation.tilted}>Mover mapa de prueba</button> }));
vi.mock('../../navigation/foregroundGps', async (original) => ({
  ...await original<typeof import('../../navigation/foregroundGps')>(), watchForegroundGps: vi.fn(),
}));

it('connects GPS and session controls, survives storage failure and recovers after reopening', async () => {
  vi.stubGlobal('HTMLDialogElement', window.HTMLDialogElement);
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.setAttribute('open', ''); } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.removeAttribute('open'); } },
  });
  const stop = vi.fn(async () => undefined);
  vi.mocked(watchForegroundGps).mockResolvedValue(stop);
  let saved: NavigationSession | null = null;
  const store = {
    load: async () => saved,
    save: vi.fn(async (session: NavigationSession) => { saved = session; }),
  };
  let time = Date.now();
  const create = () => new NavigationEngine(store, () => time, () => 'navigation-test');
  const engine = create();
  const initial = await engine.start({
    mode: 'walk', durationSeconds: 100, distanceMeters: 120,
    geometry: { type: 'LineString', coordinates: [[-77.03, -12.12], [-77.03, -12.119]] },
    maneuvers: [{ atMeters: 0, text: 'Sigue por la avenida', street: 'Avenida de prueba', type: 'straight' }],
  });
  if (!initial) throw new Error('Missing fixture');
  function Screen({ target, start, recovered = false }: { target: NavigationEngine; start: SessionView; recovered?: boolean }) {
    const [view, setView] = useState(start);
    return <NavigationView engine={target} view={view} update={setView} theme={recovered ? 'dark' : 'light'} recovered={recovered} onClose={() => undefined} />;
  }
  const first = render(<Screen target={engine} start={initial} />);
  await waitFor(() => expect(watchForegroundGps).toHaveBeenCalled());
  const [onFix, onError] = vi.mocked(watchForegroundGps).mock.calls.at(-1)!;
  onFix({ longitude: -77.03, latitude: -12.12, accuracy: 75, timestamp: time });
  expect(await screen.findByText(/GPS impreciso/)).toBeInTheDocument();
  time += 1000;
  onFix({ longitude: -77.03, latitude: -12.12, accuracy: 4, timestamp: time });
  expect(await screen.findByRole('heading', { name: 'Sigue por la avenida' })).toBeInTheDocument();
  expect(screen.getByText('Ahora')).toBeInTheDocument();
  const map = await screen.findByRole('button', { name: 'Mover mapa de prueba' });
  const perspective = screen.getByRole('button', { name: 'Perspectiva inclinada' });
  expect(map).toHaveAttribute('data-camera', 'follow');
  expect(perspective).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(perspective);
  expect(map).toHaveAttribute('data-tilted', 'false');
  fireEvent.click(map);
  expect(map).toHaveAttribute('data-camera', 'free');
  fireEvent.click(screen.getByRole('button', { name: 'Centrar' }));
  expect(map).toHaveAttribute('data-camera', 'follow');
  fireEvent.click(screen.getByRole('button', { name: 'Ruta completa' }));
  expect(map).toHaveAttribute('data-camera', 'overview');
  for (const name of ['Geoapify', /OpenMapTiles/, /OpenStreetMap contributors/]) {
    expect(screen.getByRole('link', { name })).toHaveAttribute('href', expect.stringMatching(/^https:\/\//));
  }
  act(() => onError({ code: 1 }));
  expect(await screen.findByText(/Permiso de ubicación rechazado/)).toBeInTheDocument();
  time += 1000;
  onFix({ longitude: -77.03, latitude: -12.12, accuracy: 4, timestamp: time });
  expect(await screen.findByRole('heading', { name: 'Sigue por la avenida' })).toBeInTheDocument();
  const connection = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  act(() => window.dispatchEvent(new Event('offline')));
  expect(screen.getByText(/Sin conexión. El trazado sigue disponible/)).toBeInTheDocument();
  connection.mockReturnValue(true);
  act(() => window.dispatchEvent(new Event('online')));
  expect(screen.queryByText(/Sin conexión. El trazado sigue disponible/)).not.toBeInTheDocument();
  connection.mockRestore();
  store.save.mockRejectedValueOnce(new Error('disk'));
  fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo guardar');
  fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
  expect(await screen.findByText('Sesión pausada')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Reanudar' }));
  await screen.findByRole('button', { name: 'Pausar' });
  first.unmount();
  const restored = create();
  const checkpoint = await restored.read();
  if (!checkpoint) throw new Error('Missing checkpoint');
  render(<Screen target={restored} start={checkpoint} recovered />);
  expect(screen.getByText('Sesión recuperada · Pausada')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Finalizar' }));
  const dialog = await screen.findByRole('dialog');
  expect(dialog).toHaveAttribute('open');
  fireEvent.click(screen.getByRole('button', { name: 'Sí, finalizar' }));
  expect(await screen.findByText('Recorrido finalizado')).toBeInTheDocument();
  expect((await restored.read())?.session.status).toBe('finished');
});

it('retains an offline route and GPS measurements, then recalculates with a fresh fix after reconnecting', async () => {
  const { calculateRoute } = await import('../../services/geoapify/client');
  const connection = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  const time = vi.spyOn(Date, 'now');
  let current = new Date().getTime();
  time.mockImplementation(() => current);
  const provider = vi.mocked(calculateRoute);
  vi.mocked(watchForegroundGps).mockResolvedValue(async () => undefined);

  let saved: NavigationSession | null = null;
  const engine = new NavigationEngine({ load: async () => saved, save: async (session) => { saved = session; } }, Date.now, () => 'offline');
  const origin = { id: 'a', label: 'Origen', detail: '', coordinates: { longitude: -77.03, latitude: -12.12 } };
  const destination = { id: 'b', label: 'Destino', detail: '', coordinates: { longitude: -77.03, latitude: -12.116 } };
  const route = {
    mode: 'bicycle' as const, durationSeconds: 130, distanceMeters: 445,
    geometry: { type: 'LineString' as const, coordinates: [[-77.03, -12.12], [-77.03, -12.116]] },
    maneuvers: [{ atMeters: 40, text: 'Sigue por la avenida', type: 'straight' }],
  };
  provider.mockResolvedValue({ ...route, distanceMeters: 480 });
  const initial = await engine.start(route, { origin, destination });
  if (!initial) throw new Error('Missing route fixture');
  function Screen() {
    const [view, update] = useState(initial!);
    return <NavigationView engine={engine} view={view} update={update} theme="dark" recovered={false} onClose={() => undefined} />;
  }
  const screenView = render(<Screen />);
  try {
    await waitFor(() => expect(watchForegroundGps).toHaveBeenCalled());
    const [onFix] = vi.mocked(watchForegroundGps).mock.calls.at(-1)!;
    const fix = async (longitude: number, latitude: number, accuracy = 5) => {
      current += 2000;
      await act(async () => { await onFix({ longitude, latitude, accuracy, timestamp: current }); });
    };
    await fix(-77.03, -12.12);
    expect(screen.getByText('Sigue por la avenida')).toBeInTheDocument();
    for (const longitude of [-77.0298, -77.0296, -77.0294, -77.0292, -77.029]) await fix(longitude, -12.12);
    expect(screen.getByText(/No se puede recalcular/)).toBeInTheDocument();
    expect(provider).not.toHaveBeenCalled();
    const previousDistance = (await engine.read())?.session.gpsDistanceMeters ?? 0;
    expect(previousDistance).toBeGreaterThan(0);
    connection.mockReturnValue(true);
    act(() => window.dispatchEvent(new Event('online')));
    expect(provider).not.toHaveBeenCalled();
    await fix(-77.029, -12.1199);
    await waitFor(() => expect(provider).toHaveBeenCalledTimes(1));
    expect((await engine.read())?.session.gpsDistanceMeters).toBeGreaterThanOrEqual(previousDistance);
    expect((await engine.read())?.session.routeRevision).toBe(1);
  } finally {
    screenView.unmount();
    connection.mockRestore();
    time.mockRestore();
    provider.mockReset();
  }
});
