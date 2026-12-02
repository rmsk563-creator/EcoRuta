import { initializeFirestore, connectFirestoreEmulator, memoryLocalCache, type Firestore } from 'firebase/firestore';
import type { Auth } from 'firebase/auth';
import { demoProject, emulatorHost, firestoreEmulatorPort, syncEmulatorEnabled } from './emulatorConfig';
import { firestoreSyncRemote } from './firestoreSync';

const databases = new WeakMap<Auth, Firestore>();

export function demoSyncRemote(auth: Auth, uid: string) {
  if (!syncEmulatorEnabled || auth.app.options.projectId !== demoProject || !auth.emulatorConfig) {
    throw new Error('La sincronización solo está disponible en el emulador.');
  }
  let db = databases.get(auth);
  if (!db) {
    db = initializeFirestore(auth.app, { localCache: memoryLocalCache() });
    connectFirestoreEmulator(db, emulatorHost, firestoreEmulatorPort);
    databases.set(auth, db);
  }
  return firestoreSyncRemote(db, auth, uid);
}
