import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { EcoActionPanel } from './EcoActionPanel';
import type { EcoAction } from '../services/ecoAi/actions';
import { searchLimaPlaces } from '../services/geoapify/client';
import { updateSavedPlaces } from '../data/savedPlaces';

const local = vi.hoisted(() => ({
  ensureFavorite: vi.fn(async () => ({id:'favorite-existing', created:false})),
  addDistanceGoal: vi.fn(async () => false),
}));
const selectedPlace = {
  id:'geo-result', label:'Parque Kennedy', detail:'Miraflores, Lima',
  coordinates: { latitude:-12.12, longitude:-77.03 },
};
const localPlaces = {
  collections: [{id:'collection-1',name:'Parques',favoriteIds:['favorite-existing']}],
  frequent:{},recent:[],
};
vi.mock('../state/DataContext', () => ({
  useOptionalEcoRutaData: () => ({ready:true, favorites:[], trips:[], goals:{revisions:[],celebrated:[]}, ...local}),
}));
vi.mock('../data/savedPlaces', () => ({
  useSavedPlaces: () => ({...localPlaces,ready:true}),
  updateSavedPlaces: vi.fn(async () => undefined),
}));
vi.mock('../services/geoapify/client', () => ({
  searchLimaPlaces: vi.fn(async () => [selectedPlace]), calculateRoute: vi.fn(), exploreLimaPlaces: vi.fn(),
}));

beforeEach(() => { vi.clearAllMocks(); });
function show(action: EcoAction) {
  return render(<MemoryRouter><EcoActionPanel action={action} close={()=>undefined}/></MemoryRouter>);
}

it('keeps collection selection local and deduplicates membership after confirmation', async () => {
  const user = userEvent.setup();
  show({kind:'addToCollection',destination:'Parque Kennedy'});
  await user.selectOptions(screen.getByRole('combobox',{name:'Colección'}),'collection-1');
  await user.click(screen.getByRole('button',{name:'Buscar con Geoapify'}));
  await user.click(await screen.findByRole('button',{name:'Añadir'}));
  expect(local.ensureFavorite).not.toHaveBeenCalled();
  expect(updateSavedPlaces).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button',{name:'Confirmar'}));
  await waitFor(() => expect(updateSavedPlaces).toHaveBeenCalledTimes(1));
  const update = vi.mocked(updateSavedPlaces).mock.calls[0]?.[0];
  expect(update?.(localPlaces).collections[0]?.favoriteIds).toEqual(['favorite-existing']);
});

it('does not overwrite a distance goal and prevents duplicate confirmation', async () => {
  const user = userEvent.setup();
  show({kind:'goal', period:'month', kilometers:30});
  const confirm = screen.getByRole('button',{name:'Confirmar nueva meta'});
  expect(local.addDistanceGoal).not.toHaveBeenCalled();
  await user.click(confirm);
  expect(local.addDistanceGoal).toHaveBeenCalledOnce();
  expect(local.addDistanceGoal).toHaveBeenCalledWith('month',30);
  expect(await screen.findByText(/ya tienes una meta/i)).toBeInTheDocument();
  expect(confirm).toBeDisabled();
});

it('renders local stats without consulting a network provider', () => {
  show({kind:'impact',period:'week'});
  expect(screen.getByText(/Datos del dispositivo/)).toBeInTheDocument();
  expect(screen.getByText('Distancia medida')).toBeInTheDocument();
  expect(searchLimaPlaces).not.toHaveBeenCalled();
});
