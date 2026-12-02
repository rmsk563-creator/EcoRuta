import { deleteApp, initializeApp } from 'firebase/app';
import { applyActionCode, connectAuthEmulator, getAuth } from 'firebase/auth';
import { deleteDoc, doc, getDocFromServer, getFirestore, serverTimestamp, setDoc } from 'firebase/firestore';
import { createFirebaseAuthService } from '../auth/firebaseAuth';
import { demoSyncRemote } from './emulatorRemote';
import { demoProject } from './emulatorConfig';
import { drainSync, readSync, setConsent, stageSync } from './queue';

const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
const authURL = 'http://127.0.0.1:4399';
const scopes = { favorites: true, goals: true };
const password = 'Synthetic-13B-only!';

it.runIf(env?.ECORUTA_TEST_SYNC_EMULATOR === '1')('enforces owner, schema, version and deletion rules on synthetic Firebase accounts', async () => {
  const appA = initializeApp({ projectId: demoProject, apiKey: 'demo-key' }, 'sync-a');
  const appB = initializeApp({ projectId: demoProject, apiKey: 'demo-key' }, 'sync-b');
  const authA = getAuth(appA);
  const authB = getAuth(appB);
  connectAuthEmulator(authA, authURL, { disableWarnings: true });
  connectAuthEmulator(authB, authURL, { disableWarnings: true });
  const a = createFirebaseAuthService(authA);
  const b = createFirebaseAuthService(authB);
  const suffix = crypto.randomUUID();
  const firstEmail = `sync-a-${suffix}@example.test`;
  const secondEmail = `sync-b-${suffix}@example.test`;
  async function verify(auth: typeof authA, email: string) {
    const response = await fetch(`${authURL}/emulator/v1/projects/${demoProject}/oobCodes`);
    const data = await response.json() as { oobCodes: { email: string; requestType: string; oobCode: string }[] };
    const code = data.oobCodes.find((entry) => entry.email === email && entry.requestType === 'VERIFY_EMAIL');
    await applyActionCode(auth, code!.oobCode);
  }

  try {
    const { user: first } = await a.register({ email: firstEmail, password });
    const { user: second } = await b.register({ email: secondEmail, password });
    const remoteA = demoSyncRemote(authA, first.uid);
    const remoteB = demoSyncRemote(authB, second.uid);
    const dbA = getFirestore(appA);
    const dbB = getFirestore(appB);
    const ref = (db: typeof dbA, uid: string, collection: string, id: string) => doc(db, 'syncAccounts', uid, collection, id);
    const data = (value: object | null, version = 1) => ({ epoch: 1, version, operation: crypto.randomUUID(), value, updatedAt: serverTimestamp() });

    await expect(setDoc(ref(dbA, first.uid, 'favorites', crypto.randomUUID()), data({ alias: 'Prueba' })))
      .rejects.toMatchObject({ code: 'permission-denied' });
    await verify(authA, firstEmail);
    await verify(authB, secondEmail);
    await a.refreshUser();
    await b.refreshUser();

    await setConsent(first.uid, true, scopes);
    await stageSync(first.uid, 'favorites', 'item', { alias: 'Parque Central' }, true);
    await stageSync(first.uid, 'goals', 'goal', { period: 'week', start: '2026-11-23', kind: 'days', mode: 'all', target: 4 }, true);
    const before = await readSync(first.uid);
    await drainSync(first.uid, remoteA, () => false);
    expect(await remoteA.count()).toBe(0);
    await drainSync(first.uid, remoteA, () => true);
    expect(await remoteA.count()).toBe(2);
    const selected = before.entries.find((item) => item.category === 'favorites')!;
    const stored = ref(dbA, first.uid, 'favorites', selected.id);
    expect(await remoteA.write(selected, async () => true)).toBe(1);
    expect((await getDocFromServer(stored)).data()).toMatchObject({ version: 1, value: { alias: 'Parque Central' } });

    await expect(getDocFromServer(ref(dbB, first.uid, 'favorites', selected.id))).rejects.toMatchObject({ code: 'permission-denied' });
    await expect(setDoc(ref(dbB, first.uid, 'favorites', selected.id), data({ alias: 'Intruso' }, 2)))
      .rejects.toMatchObject({ code: 'permission-denied' });
    await expect(setDoc(ref(dbA, first.uid, 'favorites', crypto.randomUUID()), data({ alias: 'Prueba', latitude: -12 })))
      .rejects.toMatchObject({ code: 'permission-denied' });
    await expect(setDoc(ref(dbA, first.uid, 'goals', crypto.randomUUID()), data({ period: 'week', start: '2026-11-23', kind: 'days', mode: 'all', target: 8 })))
      .rejects.toMatchObject({ code: 'permission-denied' });
    await expect(setDoc(stored, data({ alias: 'Prueba' }, 9))).rejects.toMatchObject({ code: 'permission-denied' });

    const stale = { ...selected, operation: crypto.randomUUID(), value: { alias: 'Versión incompatible' } };
    expect(await remoteA.write(stale, async () => true)).toBe('conflict');
    await stageSync(first.uid, 'favorites', 'item', null);
    await drainSync(first.uid, remoteA, () => true);
    expect((await getDocFromServer(stored)).data()).toMatchObject({ version: 2, value: null });

    await expect(a.manageAccount(first.uid, { kind: 'delete', password: 'incorrecta' })).rejects.toThrow();
    expect(await remoteA.count()).toBe(2);
    const token = await authA.currentUser!.getIdToken();
    await a.manageAccount(first.uid, { kind: 'delete', password });
    expect(authA.currentUser).toBeNull();
    expect((await readSync(first.uid)).entries).toEqual([]);
    await expect(a.signIn(firstEmail, password)).rejects.toThrow();
    const request = await fetch(`http://127.0.0.1:8480/v1/projects/${demoProject}/databases/(default)/documents/syncAccounts/${first.uid}/favorites/${selected.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(request.status).toBe(404);
    expect(await remoteB.count()).toBe(0);
    await b.manageAccount(second.uid, { kind: 'delete', password });
  } finally {
    await Promise.all([deleteApp(appA), deleteApp(appB)]);
  }
}, 30_000);

it.runIf(env?.ECORUTA_TEST_SYNC_EMULATOR === '1')('replicates between two clients and fences stale writes throughout purge and account closing', async () => {
  const appA = initializeApp({ projectId: demoProject, apiKey: 'demo-key' }, 'sync-13c-a');
  const appB = initializeApp({ projectId: demoProject, apiKey: 'demo-key' }, 'sync-13c-b');
  const authA = getAuth(appA);
  const authB = getAuth(appB);
  connectAuthEmulator(authA, authURL, { disableWarnings: true });
  connectAuthEmulator(authB, authURL, { disableWarnings: true });
  const a = createFirebaseAuthService(authA);
  const b = createFirebaseAuthService(authB);
  const email = `13c-${crypto.randomUUID()}@example.test`;
  try {
    const { user } = await a.register({ email, password });
    const response = await fetch(`${authURL}/emulator/v1/projects/${demoProject}/oobCodes`);
    const data = await response.json() as { oobCodes: { email: string; requestType: string; oobCode: string }[] };
    const code = data.oobCodes.find((entry) => entry.email === email && entry.requestType === 'VERIFY_EMAIL');
    await applyActionCode(authA, code!.oobCode);
    await a.refreshUser();
    expect((await b.signIn(email, password)).uid).toBe(user.uid);

    const first = demoSyncRemote(authA, user.uid);
    const second = demoSyncRemote(authB, user.uid);
    const gate = await first.control!();
    expect(await second.control!()).toEqual(gate);
    const allowed = async () => true;
    const original = { id: crypto.randomUUID(), localKey: 'a', category: 'favorites' as const,
      epoch: gate.epoch, version: 0, operation: crypto.randomUUID(), value: { alias: 'Parque' } };
    expect(await first.write(original, allowed)).toBe(1);
    const recovered = await second.pull!('favorites', gate.epoch);
    expect(recovered.items).toEqual([{ id: original.id, version: 1, operation: original.operation, value: original.value }]);
    expect((await second.pull!('favorites', gate.epoch, recovered.cursor)).items).toEqual([]);
    const goal = { id: crypto.randomUUID(), localKey: 'weekly', category: 'goals' as const, epoch: gate.epoch,
      version: 0, operation: crypto.randomUUID(), value: { period: 'week' as const, start: '2026-11-23',
        kind: 'days' as const, mode: 'walk' as const, target: 4 } };
    expect(await second.write(goal, allowed)).toBe(1);
    expect((await first.pull!('goals', gate.epoch)).items[0]).toMatchObject({ id: goal.id, version: 1, value: goal.value });


    const offlineA = { ...original, version: 1, operation: crypto.randomUUID(), value: { alias: 'Parque actualizado' } };
    const offlineB = { ...offlineA, localKey: 'b', operation: crypto.randomUUID(), value: null };
    const outcomes = await Promise.all([first.write(offlineA, allowed), second.write(offlineB, allowed)]);
    expect(outcomes).toEqual(expect.arrayContaining([2, 'conflict']));
    const winning = (await first.pull!('favorites', gate.epoch)).items[0];
    expect(winning.version).toBe(2);
    const repaired = winning.value === null ? { ...offlineA, version: 2 } : { ...offlineB, version: 2 };
    expect(await second.write(repaired, allowed)).toBe(3);
    expect((await first.pull!('favorites', gate.epoch, recovered.cursor)).items[0]).toMatchObject({ version: 3, value: repaired.value });

    // Simulate an interruption after the server has fenced writes, before any batch is deleted.
    let checkpoints = 0;
    await expect(first.purge(() => ++checkpoints === 1)).rejects.toThrow(/pendiente/);
    const locked = await second.control!();
    expect(locked).toEqual({ epoch: gate.epoch + 1, phase: 'purging' });
    const rejected = { ...original, id: crypto.randomUUID(), operation: crypto.randomUUID() };
    expect(await second.write(rejected, allowed)).toBe('stale');
    const dbB = getFirestore(appB);
    const writeDirectly = (epoch: number) => setDoc(doc(dbB, 'syncAccounts', user.uid, 'favorites', rejected.id), {
      epoch, version: 1, operation: rejected.operation, value: rejected.value, updatedAt: serverTimestamp(),
    });
    await expect(writeDirectly(gate.epoch)).rejects.toMatchObject({ code: 'permission-denied' });
    await expect(writeDirectly(locked.epoch)).rejects.toMatchObject({ code: 'permission-denied' });
    const root = doc(dbB, 'syncAccounts', user.uid);
    await expect(setDoc(root, { epoch: locked.epoch, phase: 'active' })).rejects.toMatchObject({ code: 'permission-denied' });
    await expect(deleteDoc(doc(dbB, 'syncAccounts', user.uid, 'favorites', original.id))).rejects.toMatchObject({ code: 'permission-denied' });
    const endpoint = 'http://127.0.0.1:8481/purge';
    const request = { method: 'POST', body: JSON.stringify(locked) };
    expect((await fetch(endpoint, request)).status).toBe(401);
    expect((await fetch(endpoint, { ...request, headers: { Authorization: 'Bearer invalid' } })).status).toBe(401);
    const tokenB = await authB.currentUser!.getIdToken();
    expect((await fetch(endpoint, { ...request, headers: { Authorization: `Bearer ${tokenB}` },
      body: JSON.stringify({ ...locked, uid: 'another-account' }) })).status).toBe(400);

    const complete = () => fetch(endpoint, { ...request, headers: { Authorization: `Bearer ${tokenB}` } });
    const [completed, concurrent] = await Promise.all([complete(), complete()]);
    expect(completed.status).toBe(200);
    expect(concurrent.status).toBe(200);
    expect((await completed.json()).deleted + (await concurrent.json()).deleted).toBe(2);
    expect(await first.count()).toBe(0);
    expect(await second.control!()).toEqual({ epoch: locked.epoch, phase: 'active' });
    await expect(writeDirectly(gate.epoch)).rejects.toMatchObject({ code: 'permission-denied' });
    const fresh = { ...rejected, epoch: locked.epoch };
    expect(await second.write(fresh, allowed)).toBe(1);
    const replay = await fetch(endpoint, { ...request, headers: { Authorization: `Bearer ${tokenB}` } });
    expect(replay.status).toBe(200);
    expect(await replay.json()).toEqual({ deleted: 0 });
    expect(await second.count()).toBe(1);
    await a.manageAccount(user.uid, { kind: 'delete', password });
    expect(await second.count()).toBe(0);
    expect(await second.control!()).toEqual({ epoch: locked.epoch + 1, phase: 'closed' });
    await expect(writeDirectly(locked.epoch + 1)).rejects.toMatchObject({ code: 'permission-denied' });
    await b.signOut();
    expect(await second.write(fresh, allowed)).toBe('stopped');
    await expect(b.signIn(email, password)).rejects.toThrow();
  } finally {
    await Promise.all([deleteApp(appA), deleteApp(appB)]);
  }
}, 30_000);
