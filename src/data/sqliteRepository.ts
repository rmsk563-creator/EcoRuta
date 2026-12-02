import { decodeMobilityProfile, parseMobilityProfile, type MobilityProfile } from './personalization';
import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from '@capacitor-community/sqlite';
import { EcoRutaStorageError, toStorageError } from './errors';
import type { EcoRutaRepository } from './repository';
import {
  DATA_EXPORT_VERSION,
  DATA_SCHEMA_VERSION,
  type CompletedTrip,
  type EcoRutaDataExport,
  type Favorite,
  type ImportStrategy,
  type ImportSummary,
} from './types';
import { isCompletedTrip, isFavorite } from './validation';
import { emptyGoals, isGoalData, mergeGoals, type GoalData } from './goals';
import { emptyAchievements, isAchievementData, mergeAchievements, type AchievementData } from './achievements';

const DATABASE_NAME = 'ecoruta_local_data';

const upgrades = [
  {
    toVersion: 1,
    statements: [
      'CREATE TABLE IF NOT EXISTS favorites (id TEXT PRIMARY KEY NOT NULL, dedupe_key TEXT NOT NULL UNIQUE, kind TEXT NOT NULL, updated_at TEXT NOT NULL, payload TEXT NOT NULL);',
      'CREATE TABLE IF NOT EXISTS trips (id TEXT PRIMARY KEY NOT NULL, completed_at TEXT NOT NULL, mode TEXT NOT NULL, payload TEXT NOT NULL);',
    ],
  },
  {
    toVersion: 2,
    statements: [
      'CREATE INDEX IF NOT EXISTS favorites_kind_idx ON favorites(kind);',
      'CREATE INDEX IF NOT EXISTS favorites_updated_idx ON favorites(updated_at);',
      'CREATE INDEX IF NOT EXISTS trips_completed_idx ON trips(completed_at);',
      'CREATE INDEX IF NOT EXISTS trips_mode_idx ON trips(mode);',
    ],
  },
  { toVersion: 3, statements: ['CREATE TABLE IF NOT EXISTS goal_settings (id INTEGER PRIMARY KEY CHECK (id = 1), payload TEXT NOT NULL);'] },
  { toVersion: 4, statements: ['CREATE TABLE IF NOT EXISTS achievement_settings (id INTEGER PRIMARY KEY CHECK (id = 1), payload TEXT NOT NULL);'] },
  { toVersion: 5, statements: ['CREATE TABLE IF NOT EXISTS eco_ai_chats (account TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL);'] },
  { toVersion: 6, statements: ['CREATE TABLE IF NOT EXISTS eco_ai_mobility (account TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL);'] },
];

function parseRows<T>(rows: unknown[], guard: (value: unknown) => value is T, label: string) {
  return rows.map((row) => {
    const payload = typeof row === 'object' && row !== null ? (row as { payload?: unknown }).payload : undefined;
    if (typeof payload !== 'string') throw new EcoRutaStorageError('corrupt', `${label} contiene datos dañados.`);
    const value: unknown = JSON.parse(payload);
    if (!guard(value)) throw new EcoRutaStorageError('corrupt', `${label} contiene datos no válidos.`);
    return value;
  });
}

export class SQLiteEcoRutaRepository implements EcoRutaRepository {
  readonly engine = 'sqlite' as const;
  private readonly sqlite = new SQLiteConnection(CapacitorSQLite);
  private connection: SQLiteDBConnection | null = null;

  async initialize() {
    if (this.connection) return;
    try {
      await this.sqlite.addUpgradeStatement(DATABASE_NAME, upgrades);
      const existing = await this.sqlite.isConnection(DATABASE_NAME, false);
      this.connection = existing.result
        ? await this.sqlite.retrieveConnection(DATABASE_NAME, false)
        : await this.sqlite.createConnection(DATABASE_NAME, false, 'no-encryption', DATA_SCHEMA_VERSION, false);
      await this.connection.open();
    } catch (error) {
      throw toStorageError(error);
    }
  }

  private async db() {
    await this.initialize();
    return this.connection!;
  }

  async listFavorites() {
    try {
      const result = await (await this.db()).query('SELECT payload FROM favorites ORDER BY updated_at DESC;');
      return parseRows(result.values ?? [], isFavorite, 'Favoritos');
    } catch (error) {
      throw toStorageError(error);
    }
  }

  async putFavorite(favorite: Favorite) {
    if (!isFavorite(favorite)) throw new EcoRutaStorageError('validation', 'El favorito no contiene datos válidos.');
    try {
      const database = await this.db();
      const duplicate = await database.query('SELECT id FROM favorites WHERE dedupe_key = ? LIMIT 1;', [favorite.dedupeKey]);
      const duplicateId = (duplicate.values?.[0] as { id?: unknown } | undefined)?.id;
      if (typeof duplicateId === 'string' && duplicateId !== favorite.id) {
        throw new EcoRutaStorageError('duplicate', 'Este elemento ya está guardado.');
      }
      await database.run(
        `INSERT INTO favorites (id, dedupe_key, kind, updated_at, payload) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET dedupe_key = excluded.dedupe_key, kind = excluded.kind, updated_at = excluded.updated_at, payload = excluded.payload;`,
        [favorite.id, favorite.dedupeKey, favorite.kind, favorite.updatedAt, JSON.stringify(favorite)],
      );
    } catch (error) {
      throw toStorageError(error);
    }
  }

  async deleteFavorite(id: string) { await (await this.db()).run('DELETE FROM favorites WHERE id = ?;', [id]); }
  async clearFavorites() { await (await this.db()).run('DELETE FROM favorites;'); }

  async listTrips() {
    try {
      const result = await (await this.db()).query('SELECT payload FROM trips ORDER BY completed_at DESC;');
      return parseRows(result.values ?? [], isCompletedTrip, 'Historial');
    } catch (error) {
      throw toStorageError(error);
    }
  }

  async putTrip(trip: CompletedTrip, insertOnly = false) {
    if (!isCompletedTrip(trip)) throw new EcoRutaStorageError('validation', 'El recorrido no contiene datos válidos.');
    try {
      await (await this.db()).run(
        insertOnly
          ? 'INSERT OR IGNORE INTO trips (id, completed_at, mode, payload) VALUES (?, ?, ?, ?);'
          : 'INSERT OR REPLACE INTO trips (id, completed_at, mode, payload) VALUES (?, ?, ?, ?);',
        [trip.id, trip.completedAt, trip.mode, JSON.stringify(trip)],
      );
    } catch (error) {
      throw toStorageError(error);
    }
  }

  async deleteTrip(id: string) { await (await this.db()).run('DELETE FROM trips WHERE id = ?;', [id]); }
  async clearTrips() { await (await this.db()).run('DELETE FROM trips;'); }
  async clearAll() {
    const database = await this.db();
    await database.executeTransaction([
      { statement: 'DELETE FROM favorites;', values: [] },
      { statement: 'DELETE FROM trips;', values: [] },
    ]);
  }

  async readGoals() {
    const { values } = await (await this.db()).query('SELECT payload FROM goal_settings WHERE id = 1;');
    return parseRows(values ?? [], isGoalData, 'Metas')[0] ?? emptyGoals;
  }

  async writeGoals(goals: GoalData) {
    if (!isGoalData(goals)) throw new Error('Metas inválidas.');
    await (await this.db()).run('INSERT OR REPLACE INTO goal_settings(id, payload) VALUES (1, ?);', [JSON.stringify(goals)]);
  }

  async readAchievements() {
    const { values } = await (await this.db()).query('SELECT payload FROM achievement_settings WHERE id = 1;');
    return parseRows(values ?? [], isAchievementData, 'Logros')[0] ?? emptyAchievements;
  }

  async writeAchievements(state: AchievementData) {
    if (!isAchievementData(state)) throw new Error('Logros inválidos.');
    await (await this.db()).run('INSERT OR REPLACE INTO achievement_settings(id,payload) VALUES (1,?);', [JSON.stringify(state)]);
  }

  async exportData(): Promise<EcoRutaDataExport> {
    const [favorites, trips, goals, achievements] = await Promise.all([this.listFavorites(), this.listTrips(), this.readGoals(), this.readAchievements()]);
    return {
      format: 'ecoruta-local-data',
      exportVersion: DATA_EXPORT_VERSION,
      schemaVersion: DATA_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      favorites,
      trips,
      goals,
      achievements,
    };
  }

  async importData(data: EcoRutaDataExport, strategy: ImportStrategy): Promise<ImportSummary> {
    const database = await this.db();
    if (strategy === 'replace') await this.clearAll();
    let favorites = 0;
    let trips = 0;
    for (const favorite of data.favorites) {
      if (strategy === 'merge') {
        const duplicate = await database.query('SELECT id FROM favorites WHERE id = ? OR dedupe_key = ? LIMIT 1;', [favorite.id, favorite.dedupeKey]);
        if ((duplicate.values ?? []).length > 0) continue;
      }
      await this.putFavorite(favorite);
      favorites += 1;
    }
    for (const trip of data.trips) {
      if (strategy === 'merge') {
        const duplicate = await database.query('SELECT id FROM trips WHERE id = ? LIMIT 1;', [trip.id]);
        if ((duplicate.values ?? []).length > 0) continue;
      }
      await this.putTrip(trip);
      trips += 1;
    }
    if (data.goals) await this.writeGoals(strategy === 'merge' ? mergeGoals(await this.readGoals(), data.goals) : data.goals);
    if (data.achievements) await this.writeAchievements(strategy === 'merge' ? mergeAchievements(await this.readAchievements(),data.achievements) : data.achievements);
    return { favorites, trips };
  }

  async close() {
    if (!this.connection) return;
    await this.connection.close();
    await this.sqlite.closeConnection(DATABASE_NAME, false);
    this.connection = null;
  }

  async readMobility(uid: string) {
    const { values } = await (await this.db()).query('SELECT payload FROM eco_ai_mobility WHERE account = ?;', [uid]);
    return decodeMobilityProfile(values?.[0]?.payload);
  }

  async writeMobility(uid: string, profile?: MobilityProfile) {
    const db = await this.db();
    if (!profile) { await db.run('DELETE FROM eco_ai_mobility WHERE account = ?;', [uid]); return; }
    const normalized = parseMobilityProfile(profile);
    if (!normalized) throw new Error('Preferencias de movilidad inválidas.');
    await db.run('INSERT OR REPLACE INTO eco_ai_mobility(account,payload) VALUES (?,?);', [uid, JSON.stringify(normalized)]);
  }

  async readChats(uid: string) {
    const { values } = await (await this.db()).query('SELECT payload FROM eco_ai_chats WHERE account = ?;',[uid]);
    return parseChatStore(values?.[0]?.payload);
  }

  async writeChats(uid: string, state?: ChatStore) {
    if (!state) { await (await this.db()).run('DELETE FROM eco_ai_chats WHERE account = ?;', [uid]); return; }
    await (await this.db()).run('INSERT OR REPLACE INTO eco_ai_chats(account,payload) VALUES (?,?);',
      [uid,JSON.stringify(storedChats(state))]);
  }
}

import { parseChatStore, storedChats, type ChatStore } from './ecoChats';
