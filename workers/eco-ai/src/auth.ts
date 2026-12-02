import { createRemoteJWKSet, decodeProtectedHeader, jwtVerify, type JWTPayload } from 'jose';
import type { AuthenticatedUser } from './types';

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
  { timeoutDuration: 4000 },
);

export class AuthenticationError extends Error {}
export class AuthenticationUnavailable extends Error {}

export function validateFirebaseClaims(payload: JWTPayload, projectId: string, nowSeconds = Math.floor(Date.now() / 1000)): AuthenticatedUser {
  if (typeof payload.sub !== 'string' || !payload.sub.trim() || payload.sub.length > 128) throw new AuthenticationError('La sesión de Firebase no es válida.');
  if (payload.aud !== projectId) throw new AuthenticationError('La sesión no pertenece a EcoRuta.');
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) throw new AuthenticationError('El emisor de la sesión no es válido.');
  if (!Number.isSafeInteger(payload.exp) || (payload.exp ?? 0) <= nowSeconds) throw new AuthenticationError('La sesión venció. Inicia sesión nuevamente.');
  if (!Number.isSafeInteger(payload.iat) || (payload.iat ?? 0) <= 0 || (payload.iat ?? 0) > nowSeconds + 60) throw new AuthenticationError('La fecha de la sesión no es válida.');
  if (!Number.isSafeInteger(payload.auth_time) || (payload.auth_time as number) <= 0 || (payload.auth_time as number) > Math.min(nowSeconds + 60, (payload.iat ?? 0) + 60)) throw new AuthenticationError('La autenticación no es válida.');
  if (payload.email_verified !== true) throw new AuthenticationError('Verifica tu correo antes de usar Eco IA.');
  return { uid: payload.sub };
}

export async function authenticateRequest(request: Request, projectId: string): Promise<AuthenticatedUser> {
  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) throw new AuthenticationError('Inicia sesión para usar Eco IA.');
  const token = authorization.slice('Bearer '.length).trim();
  if (token.length > 8192 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)) {
    throw new AuthenticationError('La sesión de Firebase no es válida.');
  }

  try {
    const header = decodeProtectedHeader(token);
    if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid || header.kid.length > 128) {
      throw new AuthenticationError('La sesión de Firebase no es válida.');
    }
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      algorithms: ['RS256'],
      audience: projectId,
      issuer: `https://securetoken.google.com/${projectId}`,
    });
    return validateFirebaseClaims(payload, projectId);
  } catch (error) {
    if (error instanceof AuthenticationError) throw error;
    if (error instanceof TypeError || (error && typeof error === 'object' && 'code' in error && error.code === 'ERR_JWKS_TIMEOUT')) {
      throw new AuthenticationUnavailable('La verificación de sesión no está disponible temporalmente.');
    }
    throw new AuthenticationError('La sesión no pudo verificarse. Inicia sesión nuevamente.');
  }
}
