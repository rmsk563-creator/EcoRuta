import { describe, expect, it, vi } from 'vitest';
import { parseEcoAction } from './actions';
import { compareItinerary, discover } from './actionExecution';
import { calculateRoute, exploreLimaPlaces } from '../geoapify/client';
import type { ExplorePlace } from '../geoapify/types';

vi.mock('../geoapify/client', () => ({ calculateRoute: vi.fn(), exploreLimaPlaces: vi.fn() }));

const stop = (id: string, district = 'Barranco'): ExplorePlace => ({
  id, label: 'Lugar ' + id, detail: district + ', Lima', district, coordinates: {latitude: -12.14, longitude: -77.02}, categories: [],
});

describe('catalogue contract', () => {
  it.each([
    {kind:'sql', sql:'SELECT 1'}, {kind:'screen', screen:'https://example.com'},
    {kind:'route',destination:'Parque Kennedy', latitude: -12},
    {kind:'route',destination:'Casa'}, {kind:'route', destination:'https://example.com'},
    {kind:'itinerary', category:'culture',district:'barranco',count:5},
    {kind:'places', category:'constructor',district:'lima',count:3},
    {kind:'goal', period:'week',kilometers: Infinity},
    {kind:'goal', period:'week',kilometers: 1.234},
    {kind:'addToCollection', destination:'Parque Kennedy', collectionId:'external-id'},
  ])('rejects invalid and unknown proposals: %j', (value) => {
    expect(parseEcoAction(value)).toBeUndefined();
  });
  it.each([
    {kind:'places',category:'parks',district:'miraflores',count:3},
    {kind:'itinerary',category:'culture',district:'barranco',count:4},
    {kind:'route',destination:'Parque Kennedy',origin:'Parque de la Exposición'},
    {kind:'goal',period:'month',kilometers:25},
    {kind:'weather',district:'lima'},
    {kind:'screen',screen:'report'},
    {kind:'collection',name:'Parques de Lima'},
    {kind:'addToCollection',destination:'Parque Kennedy'},
    {kind:'impact',period:'week'},
  ])('accepts permitted proposals: %j', (value) => {
    expect(parseEcoAction(value)).toEqual(value);
  });
});

it('filters provider places by verified district and respects the result ceiling', async () => {
  vi.mocked(exploreLimaPlaces).mockResolvedValue([stop('1','Miraflores'),stop('2'),stop('3'),stop('4')]);
  expect((await discover('culture','barranco',2,new AbortController().signal)).map(place => place.id)).toEqual(['2','3']);
  expect(exploreLimaPlaces).toHaveBeenCalledTimes(1);
});

it('limits itineraries to six calls, keeps each route and handles a missing modality', async () => {
  const geo = vi.mocked(calculateRoute);
  geo.mockReset();
  geo.mockImplementation(async (_from,_to,mode) => {
    if (mode === 'walk') throw new Error('Ruta no disponible');
    return {mode,distanceMeters:100,durationSeconds:30,geometry:{type:'LineString',coordinates:[[-77,-12],[-77.1,-12.1]]}};
  });
  const signal = new AbortController().signal;
  await expect(compareItinerary(['a','b','c','d','e'].map(x=>stop(x)),signal)).rejects.toThrow(/cuatro/);
  await expect(compareItinerary([stop('a'),stop('a')],signal)).rejects.toThrow(/distintos/);
  expect(geo).not.toHaveBeenCalled();
  const legs = await compareItinerary(['a','b','c','d'].map(x=>stop(x)),signal);
  expect(geo).toHaveBeenCalledTimes(6);
  expect(legs.map(leg=>leg.destination.id)).toEqual(['b','c','d']);
  expect(legs.at(0)?.options.map(option=>option.route?.mode)).toEqual([undefined,'bicycle']);
});

it('does not contact providers when a cancelled itinerary is executed', async () => {
  vi.mocked(calculateRoute).mockClear();
  await expect(compareItinerary([stop('a'),stop('b')],AbortSignal.abort())).rejects.toThrow();
  expect(calculateRoute).not.toHaveBeenCalled();
});
