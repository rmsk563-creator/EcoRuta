import { acknowledgeNewGeneration, drainSync, mergeRemote, purgeSync, readSync, resolveSyncConflict, setConsent, stageSync, updateSync, type SyncRemote } from './queue';

const both = { favorites: true, goals: true };
const label = { alias: 'Parque público' };
const remote = (): SyncRemote => ({ write: vi.fn(async () => 1), count: vi.fn(async () => 0), purge: vi.fn(async () => 1) });

it('starts disabled and requires both category consent and explicit ownership', async () => {
  expect((await readSync('a')).enabled).toBe(false);
  await stageSync('a', 'favorites', 'place', label, true);
  await setConsent('a', true, { favorites: true, goals: false });
  await stageSync('a', 'favorites', 'without-review', label);
  await stageSync('a', 'goals', 'week', { period: 'week', start: '2026-11-23', kind: 'time', mode: 'walk', target: 20 }, true);
  expect((await readSync('a')).entries).toEqual([]);
  await stageSync('a', 'favorites', 'place', label, true);
  expect((await readSync('a')).entries).toHaveLength(1);
  expect((await readSync('b')).entries).toEqual([]);
});

it('persists offline, keeps stable identifiers, coalesces edits, and drains after reconnect', async () => {
  await setConsent('a', true, both);
  const added = await stageSync('a', 'favorites', 'place', label, true);
  await stageSync('a', 'favorites', 'place', { alias: 'Parque nacional' });
  const api = remote();
  await drainSync('a', api, () => false);
  expect(api.write).not.toHaveBeenCalled();
  const offline = (await readSync('a')).entries[0];
  expect(offline).toMatchObject({ id: added.entries[0].id, value: { alias: 'Parque nacional' }, version: 0 });
  await drainSync('a', api, () => true);
  expect((await readSync('a')).entries[0]).toMatchObject({ id: offline.id, operation: null, version: 1 });
  await drainSync('a', api, () => true);
  expect(api.write).toHaveBeenCalledTimes(1);
});

it('stops pending writes when consent is revoked or the session changes', async () => {
  await setConsent('a', true, both);
  await stageSync('a', 'favorites', 'place', label, true);
  await setConsent('a', true, { ...both, favorites: false });
  const api = remote();
  await drainSync('a', api, () => true);
  expect(api.write).not.toHaveBeenCalled();
  await setConsent('a', true, both);
  await drainSync('a', api, () => false);
  expect(api.write).not.toHaveBeenCalled();
  expect((await readSync('a')).entries[0].operation).toBeTruthy();
});

it('holds a conflict instead of overwriting and blocks repeated requests', async () => {
  await setConsent('a', true, both);
  await stageSync('a', 'favorites', 'place', label, true);
  const api = { ...remote(), write: vi.fn(async () => 'conflict' as const) };
  await drainSync('a', api, () => true);
  await drainSync('a', api, () => true);
  expect(api.write).toHaveBeenCalledTimes(1);
  expect((await readSync('a')).entries[0]).toMatchObject({ value: label, conflict: true });
});

it('persists tombstones and resets the cloud queue only after a confirmed purge', async () => {
  await setConsent('a', true, both);
  const initial = await stageSync('a', 'favorites', 'place', label, true);
  await stageSync('a', 'favorites', 'place', null);
  expect((await readSync('a')).entries[0]).toMatchObject({ id: initial.entries[0].id, value: null });
  const failed = { ...remote(), count: vi.fn(async () => 1) };
  await expect(purgeSync('a', failed, () => true)).rejects.toThrow(/vacía/);
  expect((await readSync('a')).entries).toHaveLength(1);
  expect((await readSync('a')).enabled).toBe(false);
  await purgeSync('a', remote(), () => true);
  expect((await readSync('a')).entries).toEqual([]);
});


it('compares both revisions and resolves a local edit against a remote deletion without overwriting silently', async () => {
  await setConsent('a', true, both);
  const selected = await stageSync('a', 'favorites', 'park', label, true);
  const { id } = selected.entries[0];
  await updateSync('a', (state) => mergeRemote(state, 'favorites', [{ id, version: 2, operation: 'remote', value: null }]));
  expect((await readSync('a')).entries[0]).toMatchObject({ value: label, conflict: true, remote: { value: null } });
  await updateSync('a', (state) => mergeRemote(state, 'favorites', [{ id, version: 1, operation: 'late', value: { alias: 'Anterior' } }]));
  expect((await readSync('a')).entries[0].remote?.version).toBe(2);
  await resolveSyncConflict('a', id, 'local');
  expect((await readSync('a')).entries[0]).toMatchObject({ value: label, version: 2, conflict: false });
  await updateSync('a', (state) => mergeRemote(state, 'favorites', [{ id, version: 3, operation: 'remote-again', value: null }]));
  await resolveSyncConflict('a', id, 'remote');
  expect((await readSync('a')).entries[0]).toMatchObject({ value: null, version: 3, operation: null });
});

it('quarantines pending changes from an old generation until the user reviews them', async () => {
  await setConsent('a', true, both);
  await stageSync('a', 'favorites', 'park', label, true);
  await updateSync('a', (state) => ({ ...state, epoch: 1 }));
  const api = { ...remote(), control: vi.fn(async () => ({ epoch: 2, phase: 'active' as const })) };
  await drainSync('a', api, () => true);
  expect(api.write).not.toHaveBeenCalled();
  expect(await readSync('a')).toMatchObject({ needsReview: true, entries: [{ value: label }] });
  await acknowledgeNewGeneration('a');
  expect(await readSync('a')).toMatchObject({ needsReview: false, entries: [], epoch: 2 });
});

it('skips incoming changes after consent is withdrawn while a network read is pending', async () => {
  await setConsent('a', true, both);
  const api = { ...remote(), pull: vi.fn(async (category) => {
    if (category === 'favorites') await setConsent('a', true, { favorites: false, goals: true });
    return { items: category === 'favorites' ? [{ id: 'park', operation: 'remote', version: 1, value: label }] : [] };
  }) };
  await drainSync('a', api, () => true);
  expect((await readSync('a')).entries).toEqual([]);
});

it('leaves pending operations untouched if the user signs out during the transport check', async () => {
  await setConsent('a', true, both);
  await stageSync('a', 'favorites', 'park', label, true);
  let active = true;
  const api = { ...remote(), write: vi.fn(async (_entry, allowed: () => Promise<boolean>) => {
    active = false;
    return await allowed() ? 1 : 'stopped' as const;
  }) };
  await drainSync('a', api, () => active);
  expect(api.write).toHaveBeenCalledTimes(1);
  expect((await readSync('a')).entries[0]).toMatchObject({ version: 0, operation: expect.any(String) });
  expect((await readSync('b')).entries).toEqual([]);
});
