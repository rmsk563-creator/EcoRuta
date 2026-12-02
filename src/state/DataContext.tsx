import { useOptionalAuth } from './AuthContext';
import { syncEmulatorEnabled } from '../services/sync/emulatorConfig';
import { stageSync, type SyncValue } from '../services/sync/queue';
import { mobilityChanged, type MobilityProfile } from '../data/personalization';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createEcoRutaRepository } from '../data/createRepository';
import { toStorageError } from '../data/errors';
import type { EcoRutaRepository } from '../data/repository';
import type { CompletedTrip, EcoRutaDataExport, Favorite, ImportStrategy, ImportSummary } from '../data/types';
import { isGoalData, configureGoals, crossedGoals, emptyGoals, goalBounds, goalConfiguration, type Goal, type GoalData, type GoalPeriod } from '../data/goals';
import { navigationFeedback } from '../navigation/navigationPlatform';
import { calculateAchievements, eligibleMeters, emptyAchievements, evidenceId, newMilestones, type AchievementData, type GoalEvidence } from '../data/achievements';

interface DataContextValue {
  favorites: Favorite[];
  trips: CompletedTrip[];
  goals: GoalData;
  achievements: AchievementData;
  setAchievementCelebrations: (enabled: boolean) => Promise<void>;
  addDistanceGoal: (period: GoalPeriod, kilometers: number) => Promise<boolean>;
  restoreCloudGoal: (goal: Exclude<SyncValue, { alias: string }>) => Promise<void>;
  saveGoals: (period: GoalPeriod, goals: Goal[]) => Promise<void>;
  ready: boolean;
  engine: EcoRutaRepository['engine'] | null;
  error: string;
  clearError: () => void;
  readMobility: (uid: string) => Promise<MobilityProfile | undefined>;
  writeMobility: (uid: string, profile?: MobilityProfile) => Promise<void>;
  readChats: (uid: string) => Promise<ChatStore | undefined>;
  writeChats: (uid: string, state?: ChatStore) => Promise<void>;
  ensureFavorite: (favorite: Favorite) => Promise<{ id: string; created: boolean }>;
  saveFavorite: (favorite: Favorite) => Promise<void>;
  renameFavorite: (id: string, name: string) => Promise<void>;
  deleteFavorite: (id: string) => Promise<void>;
  clearFavorites: () => Promise<void>;
  saveTrip: (trip: CompletedTrip, insertOnly?: boolean) => Promise<void>;
  deleteTrip: (id: string) => Promise<void>;
  clearTrips: () => Promise<void>;
  clearAll: () => Promise<void>;
  exportData: () => Promise<EcoRutaDataExport>;
  importData: (data: EcoRutaDataExport, strategy: ImportStrategy) => Promise<ImportSummary>;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const syncUid = useOptionalAuth()?.user?.uid;
  const repository = useRef<EcoRutaRepository | null>(null);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [trips, setTrips] = useState<CompletedTrip[]>([]);
  const [goals, setGoals] = useState<GoalData>(emptyGoals);
  const [achievements, setAchievements] = useState<AchievementData>(emptyAchievements);
  const goalWrites = useRef<Promise<unknown>>(Promise.resolve());
  const [engine, setEngine] = useState<EcoRutaRepository['engine'] | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async (source = repository.current) => {
    if (!source) return;
    const [nextFavorites, nextTrips, nextGoals, nextAchievements] = await Promise.all([
      source.listFavorites(), source.listTrips(), source.readGoals(), source.readAchievements(),
    ]);
    setFavorites(nextFavorites);
    setTrips(nextTrips);
    setGoals(nextGoals);
    setAchievements(nextAchievements);
  }, []);

  useEffect(() => {
    let active = true;
    let opened: EcoRutaRepository | null = null;
    createEcoRutaRepository()
      .then(async (source) => {
        opened = source;
        await source.initialize();
        if (!active) {
          await source.close();
          return;
        }
        repository.current = source;
        setEngine(source.engine);
        await refresh(source);
      })
      .catch((reason) => {
        if (active) setError(toStorageError(reason).message);
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
      if (opened) void opened.close();
    };
  }, [refresh]);

  const requireRepository = useCallback(() => {
    if (!repository.current) throw new Error('El almacenamiento local todavía no está listo.');
    return repository.current;
  }, []);

  const run = useCallback(async <T,>(action: (source: EcoRutaRepository) => Promise<T>, shouldRefresh = true) => {
    try {
      setError('');
      const result = await action(requireRepository());
      if (shouldRefresh) await refresh();
      return result;
    } catch (reason) {
      const storageError = toStorageError(reason);
      setError(storageError.message);
      throw storageError;
    }
  }, [refresh, requireRepository]);

  const queue = useCallback(<T,>(action: (source: EcoRutaRepository) => Promise<T>, shouldRefresh = true) => {
    const pending = goalWrites.current.then(() => run(action, shouldRefresh));
    goalWrites.current = pending.catch(() => undefined);
    return pending;
  }, [run]);

  const value = useMemo<DataContextValue>(() => ({
    favorites,
    trips,
    goals,
    achievements,
    setAchievementCelebrations: enabled => queue(async source =>
      source.writeAchievements({ ...await source.readAchievements(), celebrations: enabled })),
    restoreCloudGoal: (incoming) => queue(async source => {
      const current = await source.readGoals();
      const { period, start, kind, mode, target } = incoming;
      const revision = current.revisions.find((row) => row.period === period && row.start === start);
      const existing = revision?.goals.find((goal) => goal.kind === kind);
      if (existing) {
        if (existing.mode !== mode || existing.target !== target) throw new Error('Ya existe una meta local diferente. Se conservó sin cambios.');
        return;
      }
      const next = { ...current, revisions: [
        ...current.revisions.filter((row) => row !== revision),
        { period, start, goals: [...(revision?.goals ?? []), { kind, mode, target }] },
      ] };
      if (!isGoalData(next)) throw new Error('La meta remota no es válida para este dispositivo.');
      await source.writeGoals(next);
    }),
    saveGoals: (period, next) => queue(async source => {
      const current = await source.readGoals();
      const updated = configureGoals(current, period, next);
      await source.writeGoals(updated);
      if (syncEmulatorEnabled && syncUid) {
        const revision = updated.revisions.at(-1)!;
        for (const kind of ['distance', 'time', 'days'] as const) {
          const goal = revision.goals.find((item) => item.kind === kind);
          await stageSync(syncUid, 'goals', `${period}:${revision.start}:${kind}`,
            goal ? { ...goal, period, start: revision.start } : null).catch(() => {
              setError('La meta quedó guardada en el dispositivo. Revisa su copia en Sincronización.');
            });
        }
      }
    }),
    addDistanceGoal: async (period, kilometers) => {
      let added = false;
      await queue(async source => {
        const now = new Date();
        const previous = await source.readGoals();
        const current = goalConfiguration(previous, period, goalBounds(period, now)[0]);
        if (current.some(goal => goal.kind === 'distance')) return;
        await source.writeGoals(configureGoals(previous, period, [...current, { kind: 'distance', mode: 'all', target: kilometers }], now));
        added = true;
      });
      return added;
    },
    ready,
    engine,
    error,
    clearError: () => setError(''),
    readMobility: uid => requireRepository().readMobility(uid),
    writeMobility: (uid, profile) => queue(async database => {
      await database.writeMobility(uid, profile);
      window.dispatchEvent(new Event(mobilityChanged));
    }, false),
    readChats: uid => requireRepository().readChats(uid),
    writeChats: (uid, state) => requireRepository().writeChats(uid,state),
    saveFavorite: (favorite) => run((source) => source.putFavorite(favorite)).then(() => undefined),
    ensureFavorite: (favorite) => queue(async source => {
      const find = async () => (await source.listFavorites()).find(item => item.dedupeKey === favorite.dedupeKey);
      const saved = await find();
      if (saved) return { id: saved.id, created: false };
      try {
        await source.putFavorite(favorite);
        return { id: favorite.id, created: true };
      } catch (error) {
        const duplicate = await find();
        if (duplicate) return { id: duplicate.id, created: false };
        throw error;
      }
    }),
    renameFavorite: (id, name) => run(async (source) => {
      const favorite = favorites.find((item) => item.id === id);
      if (!favorite) throw new Error('El favorito ya no existe.');
      await source.putFavorite({ ...favorite, name: name.trim(), updatedAt: new Date().toISOString() });
    }).then(() => undefined),
    deleteFavorite: (id) => run(async (source) => {
      await source.deleteFavorite(id);
      if (syncEmulatorEnabled && syncUid) await stageSync(syncUid, 'favorites', id, null).catch(() => {
        setError('El favorito se retiró del dispositivo. Revisa su copia en Sincronización.');
      });
    }).then(() => undefined),
    clearFavorites: () => run((source) => source.clearFavorites()).then(() => undefined),
    saveTrip: (trip, insertOnly) => queue(async source => {
      const settings = await source.readGoals().catch(() => emptyGoals);
      const before = trip.provider === 'gps' ? await source.listTrips() : [];
      await source.putTrip(trip, insertOnly);
      if (trip.provider !== 'gps' || before.some(row => row.id === trip.id)) return;
      try {
        const now = new Date();
        const next = [...before, trip];
        const reached = crossedGoals(settings, before, next, now);
        if (reached.length) await source.writeGoals({ ...settings, celebrated: [...settings.celebrated, ...reached.map(goal => goal.id)] });
        if (eligibleMeters(trip)) {
          const state = await source.readAchievements();
          const previous = calculateAchievements(before,state,now);
          const eligibleBefore = before.filter(row => eligibleMeters(row));
          const claims = crossedGoals(settings,eligibleBefore,[...eligibleBefore,trip],now).filter(goal => reached.some(item => item.id === goal.id));
          const evidence = [...state.evidence];
          for (const claim of claims) {
            const [period,start] = claim.id.split(':');
            const row: GoalEvidence = { period: period as GoalPeriod, start, trip: trip.id, recordedAt: now.toISOString(),
              timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              goal: { kind: claim.kind, mode: claim.mode, target: claim.target } };
            if (!evidence.some(old => evidenceId(old) === claim.id)) evidence.push(row);
          }
          const updated = calculateAchievements(next,{ ...state,evidence },now);
          const milestones = newMilestones(previous,updated,state.seen);
          if (milestones.length || evidence.length !== state.evidence.length) {
            await source.writeAchievements({ ...state,evidence,seen: [...state.seen,...milestones.map(item => item.id)] });
          }
          if (milestones.length && state.celebrations) {
            window.dispatchEvent(new CustomEvent('ecoruta:achievement-reached', {
              detail: { names: milestones.map(item => item.name), xp: updated.xp-previous.xp },
            }));
            navigationFeedback();
            return;
          }
        }
        if (reached.length) {
          window.dispatchEvent(new CustomEvent('ecoruta:goal-reached', { detail: reached.length }));
          navigationFeedback();
        }
      } catch { /* Celebration must not invalidate a saved trip. */ }
    }),
    deleteTrip: (id) => run((source) => source.deleteTrip(id)).then(() => undefined),
    clearTrips: () => run((source) => source.clearTrips()).then(() => undefined),
    clearAll: () => run((source) => source.clearAll()).then(() => undefined),
    exportData: () => run((source) => source.exportData(), false),
    importData: (data, strategy) => queue((source) => source.importData(data, strategy)),
  }), [achievements, engine, error, favorites, goals, queue, ready, requireRepository, run, syncUid, trips]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useEcoRutaData() {
  const context = useContext(DataContext);
  if (!context) throw new Error('useEcoRutaData must be used inside DataProvider');
  return context;
}

export function useOptionalEcoRutaData() {
  return useContext(DataContext);
}

import type { ChatStore } from '../data/ecoChats';
