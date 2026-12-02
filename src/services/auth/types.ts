export interface EcoRutaAuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  emailVerified: boolean;
}

export interface RegisterInput {
  email: string;
  password: string;
  displayName?: string;
}

export interface RegisterResult {
  user: EcoRutaAuthUser;
  verificationSent: boolean;
}

export type AccountChange =
  | { kind: 'name'; name: string }
  | { kind: 'password'; password: string; nextPassword: string }
  | { kind: 'email'; password: string; nextEmail: string }
  | { kind: 'delete'; password: string };

export interface AuthService {
  manageAccount: (uid: string, change: AccountChange) => Promise<EcoRutaAuthUser | null>;
  subscribe: (listener: (user: EcoRutaAuthUser | null) => void) => () => void;
  register: (input: RegisterInput) => Promise<RegisterResult>;
  signIn: (email: string, password: string) => Promise<EcoRutaAuthUser>;
  resendEmailVerification: () => Promise<void>;
  refreshUser: () => Promise<EcoRutaAuthUser | null>;
  getIdToken: () => Promise<string>;
  sendPasswordReset: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export type AuthServiceLoader = () => Promise<AuthService>;
