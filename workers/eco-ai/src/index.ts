import { localImpactReply, resolveLocalImpact } from '../../../src/services/ecoAi/localImpact';
import { authenticateRequest, AuthenticationError, AuthenticationUnavailable } from './auth';
import { UserRateLimiter } from './rateLimiter';
import { parseChatRequest, RequestValidationError } from './request';
import type { Env, RateLimitResult } from './types';
import { askWorkersAi, ProviderError } from './workersAi';

export { UserRateLimiter };

const MAX_BODY_BYTES = 4_096;
const MAX_CONTEXT_BODY_BYTES = 8_192;
class BodyTooLarge extends Error {}

async function readBody(request: Request, max: number) {
  if (Number(request.headers.get('Content-Length')) > max) throw new BodyTooLarge();
  const reader = request.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder('utf-8',{fatal:true});
  let size = 0, text = '';
  try {
    while (true) {
      const { done,value } = await reader.read();
      if (done) {
        try { return text + decoder.decode(); }
        catch { throw new RequestValidationError('Codificación no válida.'); }
      }
      size += value.length;
      if (size > max) { void reader.cancel().catch(() => undefined); throw new BodyTooLarge(); }
      try { text += decoder.decode(value,{stream:true}); } catch { throw new RequestValidationError('Codificación no válida.'); }
    }
  } finally { reader.releaseLock(); }
}

function securityHeaders(origin?: string): HeadersInit {
  return {
    ...(origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}),
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  };
}

function json(body: unknown, status: number, origin?: string, extraHeaders?: HeadersInit): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...securityHeaders(origin), ...extraHeaders },
  });
}

export function allowedOrigin(request: Request, configuredOrigins: string): string | undefined {
  const origin = request.headers.get('Origin');
  if (!origin) return undefined;
  const allowed = configuredOrigins.split(',').map((item) => item.trim()).filter(Boolean);
  return allowed.includes(origin) ? origin : undefined;
}

function readPositiveInteger(value: string, fallback: number): number {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

async function hashUid(uid: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(uid));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function applyRateLimit(env: Env, uid: string): Promise<RateLimitResult> {
  const anonymizedUid = await hashUid(uid);
  const id = env.RATE_LIMITER.idFromName(anonymizedUid);
  const stub = env.RATE_LIMITER.get(id);
  const response = await stub.fetch('https://rate-limit.internal/consume', {
    method: 'POST',
    body: JSON.stringify({
      nowMs: Date.now(),
      perMinute: readPositiveInteger(env.RATE_LIMIT_PER_MINUTE, 6),
      perDay: readPositiveInteger(env.RATE_LIMIT_PER_DAY, 40),
    }),
  });
  return response.json<RateLimitResult>();
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const requestOrigin = request.headers.get('Origin') ?? undefined;
    const origin = allowedOrigin(request, env.ALLOWED_ORIGINS);

    if (requestOrigin && !origin) return json({ error: 'Origen no autorizado.' }, 403);

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          ...(origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}),
          'Access-Control-Allow-Headers': 'Authorization, Content-Type',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Max-Age': '600',
        },
      });
    }

    if (request.method === 'GET' && url.pathname === '/health') {
      return json({ status: 'ok', service: 'ecoruta-eco-ai' }, 200, origin);
    }

    const actions = url.pathname === '/v3/chat';
    const contextual = actions || url.pathname === '/v2/chat';
    if (request.method !== 'POST' || (!contextual && url.pathname !== '/v1/chat')) {
      return json({ error: 'Ruta no disponible.' }, 404, origin);
    }

    try {
      const rawBody = await readBody(request,contextual ? MAX_CONTEXT_BODY_BYTES : MAX_BODY_BYTES);
      const user = await authenticateRequest(request, env.FIREBASE_PROJECT_ID);
      const payload = parseChatRequest(JSON.parse(rawBody),contextual);
      const limit = await applyRateLimit(env, user.uid);

      const rateHeaders = {
        'X-RateLimit-Remaining-Minute': String(limit.remainingMinute),
        'X-RateLimit-Remaining-Day': String(limit.remainingDay),
      };
      if (!limit.allowed) {
        return json(
          { error: 'Has alcanzado el límite temporal de Eco IA. Inténtalo más tarde.' },
          429,
          origin,
          { ...rateHeaders, 'Retry-After': String(limit.retryAfterSeconds) },
        );
      }

      const impact = actions ? resolveLocalImpact(payload.message) : undefined;
      const answer = impact
        ? { reply: localImpactReply, intent: 'mobility_guidance', destinationQuery: null, requiresMapConfirmation: false, action: impact }
        : await askWorkersAi(payload.message, env.AI, payload.context, actions);
      return json({ answer }, 200, origin, rateHeaders);
    } catch (error) {
      if (error instanceof BodyTooLarge) return json({ error: 'La solicitud es demasiado grande.' }, 413, origin);
      if (error instanceof AuthenticationUnavailable) return json({ error: error.message }, 503, origin);
      if (error instanceof AuthenticationError) return json({ error: error.message }, 401, origin);
      if (error instanceof RequestValidationError) return json({ error: error.message }, 400, origin);
      if (error instanceof SyntaxError) return json({ error: 'La solicitud no contiene JSON válido.' }, 400, origin);
      if (error instanceof ProviderError) return json({ error: error.message }, error.status, origin);
      return json({ error: 'Eco IA no está disponible en este momento.' }, 500, origin);
    }
  },
};
