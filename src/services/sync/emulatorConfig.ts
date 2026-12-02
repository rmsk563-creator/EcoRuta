export const syncEmulatorEnabled = import.meta.env.DEV && import.meta.env.VITE_ECORUTA_SYNC_EMULATOR === 'true';
export const demoProject = import.meta.env.DEV ? 'demo-ecoruta-13b' : '';
export const emulatorHost = import.meta.env.DEV ? '127.0.0.1' : '';
export const authEmulatorPort = import.meta.env.DEV ? 4399 : 0;
export const firestoreEmulatorPort = import.meta.env.DEV ? 8480 : 0;
export const syncAdminPort = import.meta.env.DEV ? 8481 : 0;
