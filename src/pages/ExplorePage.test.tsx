import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { exploreLimaPlaces, searchLimaPlaces } from '../services/geoapify/client';
import { GeoapifyError } from '../services/geoapify/errors';
import { getExplorePosition } from '../services/platform/explorePosition';
import { ExplorePage } from './ExplorePage';

vi.mock('../services/geoapify/client', () => ({ exploreLimaPlaces: vi.fn(), searchLimaPlaces: vi.fn() }));
vi.mock('../services/platform/explorePosition', () => ({ getExplorePosition: vi.fn() }));
vi.mock('../state/DataContext', () => ({ useEcoRutaData: () => ({ favorites: [], saveFavorite: vi.fn() }) }));
vi.mock('../components/map/DiscoveryMap', () => ({ default: ({ places, onSelect, onZone }: {
  places: typeof fixtures; onSelect: (place: typeof fixtures[number]) => void; onZone?: (point: typeof coordinates) => void;
}) => <div>
  {places.slice(0, 1).map((place) => <button key={place.id} onClick={() => onSelect(place)}>Marcador {place.label}</button>)}
  {onZone && <button onClick={() => onZone({ latitude: -12.08, longitude: -77.045 })}>Buscar en esta zona</button>}
</div> }));

const coordinates = { latitude: -12.12, longitude: -77.03 };
const places = Array.from({ length: 8 }, (_, index) => ({
  id: String(index), label: `Lugar ${index + 1}`, detail: 'Miraflores, Lima', coordinates, categories: [],
}));
const fixtures = places;
const browse = vi.mocked(exploreLimaPlaces);
const search = vi.mocked(searchLimaPlaces);
const position = vi.mocked(getExplorePosition);

function Planner() {
  const location = useLocation();
  return <p>Mapa: {location.state?.destination?.label}{location.state?.stationAccess && ` · ${location.state.preferredMode}`}</p>;
}
function open() {
  render(<MemoryRouter initialEntries={['/explore']}><Routes>
    <Route path="/explore" element={<ExplorePage />} /><Route path="/" element={<Planner />} />
  </Routes></MemoryRouter>);
}
beforeEach(() => {
  vi.resetAllMocks();
  browse.mockResolvedValue(places);
});

it('progressively reveals cached results without a new request and opens the existing planner', async () => {
  open();
  expect(await screen.findByRole('heading', { name: 'Lugar 1' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Lugar 7' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Mostrar más lugares' }));
  expect(screen.getByRole('heading', { name: 'Lugar 7' })).toBeInTheDocument();
  expect(browse).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getAllByRole('button', { name: 'Cómo llegar' })[0]);
  expect(await screen.findByText('Mapa: Lugar 1')).toBeInTheDocument();
});

it('debounces search, cancels a stale response and clears back to the selected category', async () => {
  open();
  await screen.findByRole('heading', { name: 'Lugar 1' });
  const input = screen.getByRole('searchbox');
  fireEvent.change(input, { target: { value: 'Mu' } });
  expect(search).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: 'Muse' } });
  fireEvent.change(input, { target: { value: 'Museo' } });
  let resolve!: (result: typeof places) => void;
  search.mockImplementationOnce(() => new Promise((done) => { resolve = done; }));
  await waitFor(() => expect(search).toHaveBeenCalledTimes(1));
  expect(search.mock.calls[0][0]).toBe('Museo');
  const signal = search.mock.calls[0][1];
  fireEvent.click(screen.getByRole('button', { name: 'Cultura' }));
  expect(signal?.aborted).toBe(true);
  resolve([{ ...places[0], label: 'Respuesta tardía' }]);
  await waitFor(() => expect(browse).toHaveBeenLastCalledWith('culture', null, expect.any(AbortSignal), false));
  expect(screen.queryByText('Respuesta tardía')).toBeNull();
});

it('retains Lima on permission denial and reloads once when location is available', async () => {
  position.mockRejectedValueOnce(new Error('Permiso de ubicación rechazado. Puedes seguir explorando Lima.'));
  position.mockResolvedValueOnce(coordinates);
  open();
  await screen.findByRole('heading', { name: 'Lugar 1' });
  fireEvent.click(screen.getByRole('button', { name: 'Usar mi ubicación' }));
  expect(await screen.findByText(/Permiso de ubicación rechazado/)).toBeInTheDocument();
  expect(browse).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'Usar mi ubicación' }));
  await waitFor(() => expect(browse).toHaveBeenLastCalledWith('parks', coordinates, expect.any(AbortSignal), false));
  expect(browse).toHaveBeenCalledTimes(2);
});

it('reports quota errors, throttles manual refresh and shows empty results after recovery', async () => {
  browse.mockRejectedValueOnce(new GeoapifyError('quota', 'Se alcanzó la cuota de Geoapify.', 429));
  browse.mockResolvedValueOnce([]);
  open();
  expect(await screen.findByRole('alert')).toHaveTextContent('Se alcanzó la cuota');
  fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
  expect(await screen.findByText(/No encontramos lugares para esta selección/)).toBeInTheDocument();
  expect(browse).toHaveBeenLastCalledWith('parks', null, expect.any(AbortSignal), true);
  const refresh = screen.getByRole('button', { name: 'Actualizar lugares' });
  expect(refresh).toBeDisabled();
  fireEvent.click(refresh);
  expect(browse).toHaveBeenCalledTimes(2);
});

it('retains results across views, opens a marker detail and queries a zone only on demand', async () => {
  open();
  await screen.findByRole('heading', { name: 'Lugar 1' });
  fireEvent.click(screen.getByRole('button', { name: 'Mapa de lugares' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Marcador Lugar 1' }));
  fireEvent.click(screen.getByRole('button', { name: 'Ver ficha' }));
  expect(screen.getByRole('dialog', { hidden: true })).toHaveTextContent('Lugar 1');
  expect(screen.queryByText('Compartir lugar')).toBeNull();
  fireEvent.click(screen.getByText('Cerrar'));
  expect(screen.queryByRole('dialog', { hidden: true })).toBeNull();
  expect(browse).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'Buscar en esta zona' }));
  await waitFor(() => expect(browse).toHaveBeenLastCalledWith('parks', { latitude: -12.08, longitude: -77.045 }, expect.any(AbortSignal), false));
  fireEvent.click(screen.getByRole('button', { name: 'Lista' }));
  await screen.findByRole('heading', { name: 'Lugar 1' });
  expect(browse).toHaveBeenCalledTimes(2);
});

it('uses the bundled transit list without Geoapify and sends a walking-only destination to the planner', async () => {
  open();
  await screen.findByRole('heading', { name: 'Lugar 1' });
  fireEvent.click(screen.getByRole('button', { name: 'Transporte' }));
  fireEvent.change(screen.getByLabelText('Tipo de transporte'), { target: { value: 'metro' } });
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'bayovar' } });
  expect(await screen.findByRole('heading', { name: /bayóvar/i })).toBeInTheDocument();
  expect(browse).toHaveBeenCalledTimes(1);
  expect(search).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Ver ficha' }));
  expect(screen.getByRole('dialog', { hidden: true })).toHaveTextContent('Datos estáticos');
  fireEvent.click(screen.getByText('Planificar caminata'));
  expect(await screen.findByText(/Mapa:.*Bayóvar.*walk/i)).toBeInTheDocument();
});
