import { openDB } from 'idb';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createCompletedTrip, createFavoritePlace, createFavoriteRoute } from './factories';
import { deleteEcoRutaDatabase, IndexedDbEcoRutaRepository } from './indexedDbRepository';
import { parseDataExportText } from './validation';
import { DATA_SCHEMA_VERSION } from './types';
import type { PlaceSelection, RouteResult } from '../services/geoapify/types';

const ORIGIN: PlaceSelection = {
  id: 'origin',
  label: 'Plaza Mayor de Lima',
  detail: 'Centro Histórico, Lima',
  coordinates: { latitude: -12.0453, longitude: -77.0309 },
};

const DESTINATION: PlaceSelection = {
  id: 'destination',
  label: 'Parque Kennedy',
  detail: 'Miraflores, Lima',
  coordinates: { latitude: -12.1211, longitude: -77.0297 },
};

const ROUTE: RouteResult = {
  mode: 'bicycle',
  distanceMeters: 10_050,
  durationSeconds: 2_220,
  geometry: { type: 'LineString', coordinates: [[-77.0309, -12.0453], [-77.0297, -12.1211]] },
};

let databaseName = '';

beforeEach(() => {
  databaseName = `ecoruta-test-${crypto.randomUUID()}`;
});

afterEach(async () => {
  await deleteEcoRutaDatabase(databaseName);
});

describe('IndexedDbEcoRutaRepository', () => {
  it('saves, retrieves, edits and deletes favorites', async () => {
    const repository = new IndexedDbEcoRutaRepository(databaseName);
    const favorite = createFavoritePlace(DESTINATION);
    await repository.putFavorite(favorite);
    expect(await repository.listFavorites()).toEqual([favorite]);

    const renamed = { ...favorite, name: 'Parque favorito', updatedAt: new Date(Date.now() + 1000).toISOString() };
    await repository.putFavorite(renamed);
    expect((await repository.listFavorites())[0]?.name).toBe('Parque favorito');

    await repository.deleteFavorite(favorite.id);
    expect(await repository.listFavorites()).toEqual([]);
    await repository.close();
  });

  it('keeps favorites and completed trips after reopening the database', async () => {
    const first = new IndexedDbEcoRutaRepository(databaseName);
    const favorite = createFavoriteRoute(ORIGIN, DESTINATION, 'bicycle');
    const trip = createCompletedTrip(ORIGIN, DESTINATION, ROUTE, true, new Date('2026-11-17T12:00:00-05:00'));
    await first.putFavorite(favorite);
    await first.putTrip(trip);
    await first.close();

    const reopened = new IndexedDbEcoRutaRepository(databaseName);
    expect(await reopened.listFavorites()).toEqual([favorite]);
    expect(await reopened.listTrips()).toEqual([trip]);
    await reopened.close();
  });

  it('keeps consulted routes out of history until a completed trip is explicitly saved', async () => {
    const repository = new IndexedDbEcoRutaRepository(databaseName);
    expect(await repository.listTrips()).toEqual([]);
    const trip = createCompletedTrip(ORIGIN, DESTINATION, ROUTE, false);
    await repository.putTrip(trip);
    expect(await repository.listTrips()).toHaveLength(1);
    await repository.close();
  });

  it('clears favorites and trips together', async () => {
    const repository = new IndexedDbEcoRutaRepository(databaseName);
    await repository.putFavorite(createFavoritePlace(DESTINATION));
    await repository.putTrip(createCompletedTrip(ORIGIN, DESTINATION, ROUTE, true));
    await repository.clearAll();
    expect(await repository.listFavorites()).toEqual([]);
    expect(await repository.listTrips()).toEqual([]);
    await repository.close();
  });

  it('merges exports without duplicating favorites or trips', async () => {
    const repository = new IndexedDbEcoRutaRepository(databaseName);
    const favorite = createFavoriteRoute(ORIGIN, DESTINATION, 'bicycle');
    const trip = createCompletedTrip(ORIGIN, DESTINATION, ROUTE, true);
    await repository.putFavorite(favorite);
    await repository.putTrip(trip);
    const exported = await repository.exportData();
    const summary = await repository.importData(exported, 'merge');
    expect(summary).toEqual({ favorites: 0, trips: 0 });
    expect(await repository.listFavorites()).toHaveLength(1);
    expect(await repository.listTrips()).toHaveLength(1);
    await repository.close();
  });

  it('migrates a version 1 database to the current schema', async () => {
    const legacy = await openDB(databaseName, 1, {
      upgrade(database) {
        const favorites = database.createObjectStore('favorites', { keyPath: 'id' });
        favorites.createIndex('by-dedupe', 'dedupeKey', { unique: true });
        const trips = database.createObjectStore('trips', { keyPath: 'id' });
        trips.createIndex('by-completed-at', 'completedAt');
        database.createObjectStore('metadata', { keyPath: 'key' });
      },
    });
    legacy.close();

    const repository = new IndexedDbEcoRutaRepository(databaseName);
    await repository.initialize();
    const migrated = await openDB(databaseName);
    expect(migrated.version).toBe(DATA_SCHEMA_VERSION);
    expect(Array.from(migrated.transaction('favorites').store.indexNames)).toContain('by-kind');
    expect(Array.from(migrated.transaction('trips').store.indexNames)).toContain('by-mode');
    migrated.close();
    await repository.close();
  });

  it('rejects malformed imports instead of writing partial data', () => {
    expect(() => parseDataExportText('{"format":"ecoruta-local-data","exportVersion":1,"favorites":[{}]}')).toThrow(/favoritos no válidos|versión o fecha/i);
    expect(() => parseDataExportText('{broken')).toThrow(/mal formado/i);
  });
});


it('isolates conversations by account across reopening and disables message retention independently of context', async () => {
  const { appendTurn, newThread, emptyChatStore } = await import('./ecoChats');
  const thread = appendTurn(newThread(), 'user', 'Parque Kennedy');
  const first = new IndexedDbEcoRutaRepository(databaseName);
  await first.writeChats('account-a', {keepHistory: true, context: false, threads: [thread]});
  await first.close();
  const reopened = new IndexedDbEcoRutaRepository(databaseName);
  expect(await reopened.readChats('account-a')).toEqual({keepHistory: true, context: false, threads: [thread]});
  expect(await reopened.readChats('account-b')).toBeUndefined();
  await reopened.writeChats('account-a', {...emptyChatStore, context: true, threads: [thread]});
  expect(await reopened.readChats('account-a')).toEqual({...emptyChatStore, context: true});
  await reopened.close();
});

it('upgrades v5 and keeps mobility settings and dismissals isolated and out of backups', async () => {
  const existing = await openDB(databaseName, 5, { upgrade(db) {
    const favorites = db.createObjectStore('favorites', {keyPath:'id'});
    favorites.createIndex('by-dedupe','dedupeKey',{unique:true});
    favorites.createIndex('by-kind','kind');
    favorites.createIndex('by-updated-at','updatedAt');
    const trips = db.createObjectStore('trips', {keyPath:'id'});
    trips.createIndex('by-completed-at','completedAt');
    trips.createIndex('by-mode','mode');
    db.createObjectStore('metadata',{keyPath:'key'});
  }});
  const place = createFavoritePlace(DESTINATION);
  await existing.put('favorites', place);
  existing.close();

  const { defaultMobilityProfile, dismissRecommendation } = await import('./personalization');
  const profile = dismissRecommendation({...defaultMobilityProfile,enabled:true,mode:'bicycle'},'plan:map');
  const first = new IndexedDbEcoRutaRepository(databaseName);
  await first.writeMobility('account-a',profile);
  await first.writeMobility('account-b',{...defaultMobilityProfile,mode:'walk'});
  await first.close();
  const reopened = new IndexedDbEcoRutaRepository(databaseName);
  expect(await reopened.readMobility('account-a')).toEqual(profile);
  expect(await reopened.readMobility('account-b')).toMatchObject({enabled:false,mode:'walk',dismissed:[]});
  expect(JSON.stringify(await reopened.exportData())).not.toContain('plan:map');
  await reopened.writeMobility('account-a',undefined);
  expect(await reopened.readMobility('account-a')).toBeUndefined();
  expect(await reopened.readMobility('account-b')).toMatchObject({mode:'walk'});
  expect(await reopened.listFavorites()).toEqual([place]);
  await reopened.close();
});
