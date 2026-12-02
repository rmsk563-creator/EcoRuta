import { deleteApp, initializeApp } from 'firebase/app';
import { applyActionCode, connectAuthEmulator, getAuth } from 'firebase/auth';
import { createFirebaseAuthService } from './firebaseAuth';

const projectId = 'demo-ecoruta-13a';
const origin = 'http://127.0.0.1:4299';
const run = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.ECORUTA_TEST_AUTH_EMULATOR === '1';

it.runIf(run)('manages and deletes only isolated Firebase emulator accounts', async () => {
  const app = initializeApp({ projectId, apiKey: 'demo-key' }, 'ecoruta-13a-test');
  const auth = getAuth(app);
  connectAuthEmulator(auth, origin, { disableWarnings: true });
  const service = createFirebaseAuthService(auth);
  const prefix = crypto.randomUUID();
  const email = `${prefix}@example.test`;
  const newEmail = `${prefix}-new@example.test`;
  const otherEmail = `${prefix}-other@example.test`;
  const password = 'Ecoruta-test-13A-only!';
  const nextPassword = 'Ecoruta-test-13A-new!';
  try {
    const { user } = await service.register({ email, password });
    expect(await service.manageAccount(user.uid, { kind: 'name', name: 'Nombre de prueba' }))
      .toMatchObject({ uid: user.uid, displayName: 'Nombre de prueba' });
    await expect(service.manageAccount(user.uid, { kind: 'password', password: 'incorrecta', nextPassword })).rejects.toThrow();
    await service.manageAccount(user.uid, { kind: 'password', password, nextPassword });
    await service.signOut();
    await expect(service.signIn(email, password)).rejects.toThrow();
    await service.signIn(email, nextPassword);
    const waiting = await service.manageAccount(user.uid, { kind: 'email', password: nextPassword, nextEmail: newEmail });
    expect(waiting?.email).toBe(email);
    const response = await fetch(`${origin}/emulator/v1/projects/${projectId}/oobCodes`);
    const payload = await response.json() as { oobCodes: { email: string; newEmail?: string; requestType: string; oobCode: string }[] };
    const code = payload.oobCodes.find((item) => item.requestType === 'VERIFY_AND_CHANGE_EMAIL'
      && (item.email === newEmail || item.newEmail === newEmail));
    expect(code).toBeDefined();
    await applyActionCode(auth, code!.oobCode);
    expect(await service.refreshUser()).toMatchObject({ uid: user.uid, email: newEmail, emailVerified: true });
    await service.signOut();

    const { user: other } = await service.register({ email: otherEmail, password });
    await expect(service.manageAccount(user.uid, { kind: 'delete', password: nextPassword })).rejects.toMatchObject({ code: 'auth/account-changed' });
    expect(auth.currentUser?.uid).toBe(other.uid);
    await service.signOut();
    await service.signIn(newEmail, nextPassword);
    await expect(service.manageAccount(user.uid, { kind: 'delete', password: 'incorrecta' })).rejects.toThrow();
    expect(auth.currentUser?.uid).toBe(user.uid);
    await service.manageAccount(user.uid, { kind: 'delete', password: nextPassword });
    expect(auth.currentUser).toBeNull();
    await expect(service.signIn(newEmail, nextPassword)).rejects.toThrow();
    expect((await service.signIn(otherEmail, password)).uid).toBe(other.uid);
    await service.manageAccount(other.uid, { kind: 'delete', password });
  } finally {
    await deleteApp(app);
  }
}, 15_000);
