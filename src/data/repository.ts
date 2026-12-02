import type { MobilityProfile } from './personalization';
import type { CompletedTrip, EcoRutaDataExport, Favorite, ImportStrategy, ImportSummary } from './types';
import type { GoalData } from './goals';
import type { AchievementData } from './achievements';

export interface EcoRutaRepository {
  readonly engine: 'indexeddb' | 'sqlite';
  initialize(): Promise<void>;
  listFavorites(): Promise<Favorite[]>;
  putFavorite(favorite: Favorite): Promise<void>;
  deleteFavorite(id: string): Promise<void>;
  clearFavorites(): Promise<void>;
  listTrips(): Promise<CompletedTrip[]>;
  putTrip(trip: CompletedTrip, insertOnly?: boolean): Promise<void>;
  deleteTrip(id: string): Promise<void>;
  clearTrips(): Promise<void>;
  clearAll(): Promise<void>;
  readGoals(): Promise<GoalData>;
  writeGoals(goals: GoalData): Promise<void>;
  readAchievements(): Promise<AchievementData>;
  writeAchievements(state: AchievementData): Promise<void>;
  exportData(): Promise<EcoRutaDataExport>;
  importData(data: EcoRutaDataExport, strategy: ImportStrategy): Promise<ImportSummary>;
  close(): Promise<void>;
  readMobility(uid: string): Promise<MobilityProfile | undefined>;
  writeMobility(uid: string, profile?: MobilityProfile): Promise<void>;
  readChats(uid: string): Promise<ChatStore | undefined>;
  writeChats(uid: string, state?: ChatStore): Promise<void>;
}

import type { ChatStore } from './ecoChats';
