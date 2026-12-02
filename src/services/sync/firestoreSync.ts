import type { Auth } from 'firebase/auth';
import { collection, doc, documentId, getDocFromServer, getDocsFromServer, limit, orderBy, query,
  runTransaction, serverTimestamp, startAfter, Timestamp, type Firestore } from 'firebase/firestore';
import { categories, type RemoteRevision, type SyncControl, type SyncRemote } from './queue';
import { demoProject, emulatorHost, syncAdminPort } from './emulatorConfig';

export function firestoreSyncRemote(db: Firestore, auth: Auth, uid: string): SyncRemote {
  if (db.app.options.projectId !== demoProject || auth.app.options.projectId !== demoProject) throw new Error('El piloto requiere el proyecto demo.');
  const identity = () => auth.currentUser?.uid === uid && auth.currentUser.emailVerified;
  const paths = categories.map((category) => collection(db, 'syncAccounts', uid, category));
  const root = doc(db, 'syncAccounts', uid);
  const requireIdentity = () => { if (!identity()) throw new Error('Se requiere la misma cuenta verificada.'); };

  async function control(): Promise<SyncControl> {
    requireIdentity();
    const existing = (await getDocFromServer(root)).data() as SyncControl | undefined;
    if (existing) return existing;
    return runTransaction(db, async (tx) => {
      const stored = (await tx.get(root)).data() as SyncControl | undefined;
      requireIdentity();
      if (stored) return stored;
      const initial: SyncControl = { epoch: 1, phase: 'active' };
      tx.set(root, initial);
      return initial;
    });
  }

  async function count() {
    requireIdentity();
    const sizes = await Promise.all(paths.map(async (path) => (await getDocsFromServer(query(path, limit(201)))).size));
    return sizes.reduce((a, b) => a + b, 0);
  }

  return {
    control,
    count,
    async pull(category, epoch, cursor) {
      requireIdentity();
      const path = collection(db, 'syncAccounts', uid, category);
      const order = [orderBy('updatedAt'), orderBy(documentId())];
      const page = await getDocsFromServer(cursor
        ? query(path, ...order, startAfter(new Timestamp(cursor.seconds, cursor.nanos), cursor.id), limit(50))
        : query(path, ...order, limit(50)));
      const gate = (await getDocFromServer(root)).data() as SyncControl | undefined;
      requireIdentity();
      if (gate?.phase !== 'active' || gate.epoch !== epoch) throw new Error('La generación remota cambió durante la lectura.');
      const items = page.docs.flatMap((row) => {
        const { epoch: revision, version, operation, value } = row.data();
        return revision === epoch ? [{ id: row.id, version, operation, value } as RemoteRevision] : [];
      });
      const last = page.docs.at(-1);
      const timestamp = last?.data().updatedAt as Timestamp | undefined;
      return { items, cursor: last && timestamp ? { seconds: timestamp.seconds, nanos: timestamp.nanoseconds, id: last.id } : cursor };
    },
    async write(entry, allowed) {
      if (!identity() || !await allowed()) return 'stopped';
      const ref = doc(db, 'syncAccounts', uid, entry.category, entry.id);
      const epoch = entry.epoch ?? 1;
      try {
        return await runTransaction(db, async (tx) => {
          const gate = (await tx.get(root)).data() as SyncControl | undefined;
          if (gate?.phase !== 'active' || gate.epoch !== epoch) return 'stale';
          const stored = (await tx.get(ref)).data();
          if (!identity() || !await allowed()) return 'stopped';
          if (stored?.operation === entry.operation) return stored.version as number;
          const version = (stored?.version ?? 0) as number;
          if (version !== entry.version) return 'conflict';
          tx.set(ref, { epoch, version: version + 1, operation: entry.operation, value: entry.value, updatedAt: serverTimestamp() });
          return version + 1;
        }, { maxAttempts: 2 });
      } catch (error) {
        if (!['permission-denied', 'aborted'].includes((error as { code?: string }).code ?? '')) throw error;
        if (!identity() || !await allowed()) return 'stopped';
        // Rules may reject a concurrent commit before the SDK classifies its precondition.
        const gate = (await getDocFromServer(root)).data() as SyncControl | undefined;
        if (gate?.phase !== 'active' || gate.epoch !== epoch) return 'stale';
        const stored = (await getDocFromServer(ref)).data();
        if (stored?.operation === entry.operation) return stored.version as number;
        if ((stored?.version ?? 0) !== entry.version) return 'conflict';
        throw error;
      }
    },
    async purge(allowed, close = false) {
      const observed = await control();
      const locked = await runTransaction(db, async (tx) => {
        const gate = (await tx.get(root)).data() as SyncControl;
        requireIdentity();
        if (!allowed()) throw new Error('La sesión cambió.');
        if (gate.phase === 'closed') return gate;
        if (!close && gate.phase === 'active' && (gate.epoch !== observed.epoch || observed.phase !== 'active')) return gate;
        const phase = close || gate.phase === 'closing' ? 'closing' : 'purging';
        const next: SyncControl = { epoch: gate.epoch + (gate.phase === 'active' ? 1 : 0), phase };
        if (gate.phase !== phase) tx.set(root, next);
        return next;
      }, { maxAttempts: 2 });
      if (locked.phase === 'closed' || locked.phase === 'active') return 0;

      if (!allowed()) throw new Error('La limpieza remota quedó pendiente. Reintenta con esta cuenta.');
      requireIdentity();
      const token = await auth.currentUser!.getIdToken();
      requireIdentity();
      if (!allowed()) throw new Error('La limpieza remota quedó pendiente. Reintenta con esta cuenta.');
      const response = await fetch(`http://${emulatorHost}:${syncAdminPort}/purge`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(locked),
        signal: AbortSignal.timeout(20_000),
      }).catch(() => null);
      if (!response?.ok) throw new Error('La limpieza remota quedó pendiente. Reintenta con esta cuenta.');
      const result = await response.json() as { deleted: number };
      if (!Number.isSafeInteger(result.deleted) || result.deleted < 0) throw new Error('El servidor no confirmó el borrado.');
      return result.deleted;
    },
  };
}
