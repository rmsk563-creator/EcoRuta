import { Preferences } from '@capacitor/preferences';
import type { Goal, GoalPeriod } from '../../data/goals';

export const categories = ['favorites', 'goals'] as const;
export type SyncCategory = typeof categories[number];
export type SyncValue = { alias: string } | ({ period: GoalPeriod; start: string } & Goal);

export interface RemoteRevision {
  id: string;
  version: number;
  operation: string;
  value: SyncValue | null;
}

export interface SyncCursor { seconds: number; nanos: number; id: string }
export interface SyncControl { epoch: number; phase: 'active' | 'purging' | 'closing' | 'closed' }

export interface SyncEntry {
  id: string;
  localKey: string;
  category: SyncCategory;
  value: SyncValue | null;
  version: number;
  operation: string | null;
  conflict?: boolean;
  remote?: RemoteRevision;
  epoch?: number;
}

export interface SyncState {
  enabled: boolean;
  allowed: Record<SyncCategory, boolean>;
  entries: SyncEntry[];
  lastSync: string | null;
  epoch: number | null;
  needsReview: boolean;
  cursors: Partial<Record<SyncCategory, SyncCursor>>;
}

export const emptySyncState = (): SyncState => ({
  enabled: false, allowed: { favorites: false, goals: false }, entries: [], lastSync: null, epoch: null, needsReview: false, cursors: {},
});

const storageKey = (uid: string) => `cloud-pilot.v2:${uid}`;
export const syncChanged = 'ecoruta:cloud-pilot';
const locks = new Map<string, Promise<unknown>>();

export async function readSync(uid: string): Promise<SyncState> {
  const { value } = await Preferences.get({ key: storageKey(uid) });
  return value === null ? emptySyncState() : JSON.parse(value) as SyncState;
}

export function updateSync(uid: string, change: (state: SyncState) => SyncState): Promise<SyncState> {
  const mutate = async () => {
    const state = change(await readSync(uid));
    await Preferences.set({ key: storageKey(uid), value: JSON.stringify(state) });
    window.dispatchEvent(new Event(syncChanged));
    return state;
  };
  const task = (locks.get(uid) ?? Promise.resolve()).catch(() => undefined).then(() =>
    navigator.locks ? navigator.locks.request(storageKey(uid), mutate) : mutate());
  locks.set(uid, task);
  void task.finally(() => { if (locks.get(uid) === task) locks.delete(uid); }).catch(() => undefined);
  return task;
}

export function setConsent(uid: string, enabled: boolean, allowed: SyncState['allowed']) {
  return updateSync(uid, (state) => ({ ...state, enabled, allowed }));
}

export function normalizeAlias(value: string) {
  const alias = value.trim();
  if (!/^\p{L}[\p{L}\p{M} '-]{0,59}$/u.test(alias)) throw new Error('Usa un alias de hasta 60 letras, sin números ni direcciones.');
  return alias;
}

export function stageSync(uid: string, category: SyncCategory, localKey: string, value: SyncValue | null, selected = false, remoteId?: string) {
  return updateSync(uid, (state) => {
    if (!state.enabled || state.needsReview || !state.allowed[category]) return state;
    const stableId = stableGoalId(category, localKey);
    const existing = state.entries.find((row) => row.category === category &&
      (remoteId ? row.id === remoteId : row.localKey === localKey || (selected && row.id === stableId)));
    if (!existing && (!selected || value === null)) return state;
    if (existing && JSON.stringify(existing.value) === JSON.stringify(value)) {
      return selected && !existing.localKey ? {
        ...state, entries: state.entries.map((row) => row === existing ? { ...row, localKey } : row),
      } : state;
    }
    if (!existing && state.entries.length >= 200) throw new Error('El piloto admite hasta 200 elementos por cuenta.');
    const compareRestored = selected && existing && !existing.localKey && existing.version > 0 && !existing.operation;
    const next = { id: existing?.id ?? stableId ?? crypto.randomUUID(), version: existing?.version ?? 0,
      localKey: existing ? existing.localKey || (selected ? localKey : '') : localKey,
      category, value, operation: crypto.randomUUID(), conflict: compareRestored || existing?.conflict,
      remote: compareRestored ? { id: existing.id, version: existing.version, operation: '', value: existing.value } : existing?.remote,
      epoch: state.epoch ?? undefined };
    return { ...state, entries: [...state.entries.filter((row) => row !== existing), next] };
  });
}

function stableGoalId(category: SyncCategory, key: string) {
  if (category !== 'goals') return null;
  const match = /^(week|month|year):(\d{4})-(\d{2})-(\d{2}):(distance|days|time)$/.exec(key);
  if (!match) return null;
  const [, period, year, month, day, kind] = match;
  return `00000000-0000-4000-800${['week', 'month', 'year'].indexOf(period)}-${year}${month}${day}000${['distance', 'days', 'time'].indexOf(kind)}`;
}

export function mergeRemote(state: SyncState, category: SyncCategory, revisions: RemoteRevision[]): SyncState {
  const entries = new Map(state.entries.map((entry) => [entry.id, entry]));
  for (const incoming of revisions) {
    const current = entries.get(incoming.id);
    if (current && incoming.version < Math.max(current.version, current.remote?.version ?? 0)) continue;
    if (current?.operation && current.operation !== incoming.operation) {
      if (incoming.version > current.version) entries.set(incoming.id, { ...current, conflict: true, remote: incoming });
      continue;
    }
    entries.set(incoming.id, {
      id: incoming.id, version: incoming.version, value: incoming.value, operation: null,
      category, localKey: current?.localKey ?? '', epoch: state.epoch ?? undefined,
    });
  }
  return { ...state, entries: [...entries.values()] };
}

export function resolveSyncConflict(uid: string, id: string, keep: 'local' | 'remote') {
  return updateSync(uid, (state) => ({
    ...state,
    entries: state.entries.map((entry) => {
      if (entry.id !== id || !entry.conflict || !entry.remote || !state.enabled || state.needsReview || !state.allowed[entry.category]) return entry;
      return keep === 'local'
        ? { ...entry, version: entry.remote.version, remote: undefined, conflict: false, operation: crypto.randomUUID() }
        : { ...entry, value: entry.remote.value, version: entry.remote.version, remote: undefined, conflict: false, operation: null };
    }),
  }));
}

export function acknowledgeNewGeneration(uid: string) {
  return updateSync(uid, (state) => state.needsReview
    ? { ...state, entries: [], cursors: {}, lastSync: null, needsReview: false } : state);
}

export function linkSyncEntry(uid: string, id: string, localKey: string) {
  return updateSync(uid, (state) => {
    const linked = state.entries.find((entry) => entry.id === id);
    if (!linked || !state.enabled || state.needsReview || !state.allowed[linked.category]) throw new Error('Revisa el consentimiento antes de vincular.');
    if (state.entries.some((entry) => entry.id !== id && entry.category === linked.category && entry.localKey === localKey)) {
      throw new Error('El elemento local ya está vinculado a otra copia.');
    }
    return { ...state, entries: state.entries.map((entry) => entry.id === id ? { ...entry, localKey } : entry) };
  });
}

export interface SyncRemote {
  control?(): Promise<SyncControl>;
  pull?(category: SyncCategory, epoch: number, cursor?: SyncCursor): Promise<{ items: RemoteRevision[]; cursor?: SyncCursor }>;
  write(entry: SyncEntry, allowed: () => Promise<boolean>): Promise<number | 'conflict' | 'stale' | 'stopped'>;
  purge(allowed: () => boolean, close?: boolean): Promise<number>;
  count(): Promise<number>;
}

const running = new Set<string>();
const purging = new Set<string>();

export async function drainSync(uid: string, remote: SyncRemote, current: () => boolean) {
  if (running.has(uid) || purging.has(uid)) return;
  running.add(uid);
  try {
    if (!current()) return;
    const consent = await readSync(uid);
    if (!consent.enabled || !categories.some((category) => consent.allowed[category])) return;
    const stillAllowed = async (category?: SyncCategory) => {
      const state = await readSync(uid);
      return current() && state.enabled && !state.needsReview && (!category || state.allowed[category]);
    };
    const control = remote.control ? await remote.control() : { epoch: 1, phase: 'active' as const };
    if (!await stillAllowed()) return;
    if (control.phase !== 'active') throw new Error('La copia remota se está eliminando o ya se cerró.');
    const initial = await updateSync(uid, (state) => {
      if (!state.enabled) return state;
      if (state.epoch === control.epoch) return state;
      if (state.epoch !== null || (control.epoch !== 1 && state.entries.length > 0)) {
        return { ...state, epoch: control.epoch, needsReview: true, cursors: {} };
      }
      return { ...state, epoch: control.epoch, entries: state.entries.map((entry) => ({ ...entry, epoch: control.epoch })) };
    });
    if (!await stillAllowed()) return;
    let changed = false;
    for (const entry of initial.entries.filter((row) => row.operation && !row.conflict).slice(0, 50)) {
      const allowed = async () => {
        if (!current() || purging.has(uid)) return false;
        const snapshot = await readSync(uid);
        return current() && !purging.has(uid) && snapshot.enabled && !snapshot.needsReview
          && snapshot.allowed[entry.category] && snapshot.epoch === control.epoch
          && snapshot.entries.some((row) => row.id === entry.id && row.operation === entry.operation);
      };
      if (!await allowed()) continue;
      const result = await remote.write(entry, allowed);
      if (result === 'stopped') continue;
      if (result === 'stale') throw new Error('La generación remota cambió. Vuelve a sincronizar para revisarla.');
      changed ||= typeof result === 'number';
      await updateSync(uid, (state) => ({
        ...state,
        entries: state.entries.map((row) => row.id !== entry.id ? row
          : result === 'conflict' ? { ...row, conflict: true }
          : { ...row, version: result, operation: row.operation === entry.operation ? null : row.operation }),
      }));
    }
    if (remote.pull) {
      for (const category of categories) {
        if (!await stillAllowed(category)) continue;
        const before = await readSync(uid);
        const page = await remote.pull(category, control.epoch, before.cursors[category]);
        if (!await stillAllowed(category)) continue;
        await updateSync(uid, (state) => state.enabled && current() && state.allowed[category] && state.epoch === control.epoch
          ? { ...mergeRemote(state, category, page.items), cursors: { ...state.cursors, [category]: page.cursor ?? state.cursors[category] } } : state);
        changed = true;
      }
    }
    if (changed && await stillAllowed()) await updateSync(uid, (state) => ({ ...state, lastSync: new Date().toISOString() }));
  } finally {
    running.delete(uid);
  }
}

export async function purgeSync(uid: string, remote: SyncRemote, current: () => boolean, close = false) {
  if (running.has(uid) || purging.has(uid)) throw new Error('Espera a que termine la operación en curso y vuelve a intentarlo.');
  purging.add(uid);
  try {
    await updateSync(uid, (state) => ({ ...state, enabled: false }));
    const count = await remote.purge(current, close);
    if (!current() || await remote.count() !== 0) throw new Error('No se confirmó que la copia remota quedó vacía.');
    await updateSync(uid, () => emptySyncState());
    return count;
  } finally {
    purging.delete(uid);
  }
}
