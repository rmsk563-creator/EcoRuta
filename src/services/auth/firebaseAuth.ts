import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  indexedDBLocalPersistence,
  getAuth,
  initializeAuth,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  updatePassword,
  verifyBeforeUpdateEmail,
  type Auth,
  type User,
} from 'firebase/auth';
import { publicFirebaseConfig } from '../../config/firebase';
import { authEmulatorPort, demoProject, emulatorHost, syncEmulatorEnabled } from '../sync/emulatorConfig';
import { purgeSync, type SyncRemote } from '../sync/queue';
import type { AuthService, EcoRutaAuthUser } from './types';

let authInstance: Auth | null = null;

function normalizeUser(user: User): EcoRutaAuthUser {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    emailVerified: user.emailVerified,
  };
}

function getFirebaseAuth() {
  if (authInstance) return authInstance;
  const app = syncEmulatorEnabled
    ? (getApps().find((candidate) => candidate.name === demoProject) ?? initializeApp({ apiKey: 'demo-key', projectId: demoProject }, demoProject))
    : (getApps().some((candidate) => candidate.name === '[DEFAULT]') ? getApp() : initializeApp(publicFirebaseConfig));
  try {
    authInstance = initializeAuth(app, {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence],
    });
    if (syncEmulatorEnabled) connectAuthEmulator(authInstance, `http://${emulatorHost}:${authEmulatorPort}`, { disableWarnings: true });
  } catch (error) {
    if ((error as { code?: string }).code !== 'auth/already-initialized') throw error;
    authInstance = getAuth(app);
  }
  return authInstance;
}

export async function loadFirebaseAuthService(): Promise<AuthService> {
  return createFirebaseAuthService(getFirebaseAuth());
}

export async function openSyncEmulatorRemote(uid: string): Promise<SyncRemote> {
  if (!import.meta.env.DEV || !syncEmulatorEnabled) throw new Error('La nube permanece desactivada.');
  return (await import('../sync/emulatorRemote')).demoSyncRemote(getFirebaseAuth(), uid);
}

export function createFirebaseAuthService(auth: Auth): AuthService {
  function requireAccount(uid: string) {
    const user = auth.currentUser;
    if (!user || user.uid !== uid) throw { code: 'auth/account-changed' };
    return user;
  }

  return {
    async manageAccount(uid, change) {
      const user = requireAccount(uid);
      try {
        if (change.kind === 'name') {
          const name = change.name.trim();
          if (!name || name.length > 60) throw { code: 'auth/invalid-profile-name' };
          await updateProfile(user, { displayName: name });
        } else {
          if (!user.email) throw { code: 'auth/requires-recent-login' };
          const credential = EmailAuthProvider.credential(user.email, change.password);
          await reauthenticateWithCredential(user, credential);
          requireAccount(uid);
          if (change.kind === 'password') await updatePassword(user, change.nextPassword);
          else if (change.kind === 'email') {
            const email = change.nextEmail.trim();
            if (email.toLowerCase() === user.email.toLowerCase()) throw { code: 'auth/email-unchanged' };
            await verifyBeforeUpdateEmail(user, email);
          } else {
            if (import.meta.env.DEV && syncEmulatorEnabled && auth.app.options.projectId === demoProject && user.emailVerified) {
              const remote = (await import('../sync/emulatorRemote')).demoSyncRemote(auth, uid);
              await purgeSync(uid, remote, () => auth.currentUser?.uid === uid, true);
              requireAccount(uid);
            }
            await deleteUser(user);
            return null;
          }
        }
        return normalizeUser(requireAccount(uid));
      } catch (error) {
        const code = (error as { code?: string }).code;
        if (['auth/user-token-expired', 'auth/invalid-user-token', 'auth/user-disabled', 'auth/user-not-found'].includes(code ?? '')
            && auth.currentUser?.uid === uid) {
          await firebaseSignOut(auth).catch(() => undefined);
        }
        throw error;
      }
    },
    subscribe(listener) {
      return onAuthStateChanged(auth, (user) => listener(user ? normalizeUser(user) : null));
    },
    async register({ email, password, displayName }) {
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      const trimmedName = displayName?.trim();
      if (trimmedName) await updateProfile(credential.user, { displayName: trimmedName.slice(0, 60) });
      let verificationSent = true;
      try {
        await sendEmailVerification(credential.user);
      } catch {
        verificationSent = false;
      }
      return { user: normalizeUser(credential.user), verificationSent };
    },
    async signIn(email, password) {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      return normalizeUser(credential.user);
    },
    async resendEmailVerification() {
      const user = auth.currentUser;
      if (!user) throw { code: 'auth/requires-recent-login' };
      if (!user.emailVerified) await sendEmailVerification(user);
    },
    async refreshUser() {
      const user = auth.currentUser;
      if (!user) return null;
      const before = normalizeUser(user);
      await reload(user);
      requireAccount(before.uid);
      if (before.email !== user.email || before.emailVerified !== user.emailVerified) await user.getIdToken(true);
      return normalizeUser(user);
    },
    async getIdToken() {
      const user = auth.currentUser;
      if (!user) throw { code: 'auth/requires-recent-login' };
      return user.getIdToken();
    },
    async sendPasswordReset(email) {
      await sendPasswordResetEmail(auth, email);
    },
    async signOut() {
      await firebaseSignOut(auth);
    },
  };
}
