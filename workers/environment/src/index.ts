import { isZone, normalizeForecast, zones, type Forecast, type Zone } from '../../../src/weather/model';

const hour = 3_600_000;
const day = 24 * hour;
const json = (data: unknown, status = 200, headers?: HeadersInit) => Response.json(data, { status, headers });
type CacheEntry = { forecast?: Forecast; modified?: string; retryAt: number };
type Storage = { get<T>(key: string): Promise<T | undefined>; put<T>(key: string, value: T): Promise<void> };
type Env = {
  MET_CONTACT?: string;
  ALLOWED_ORIGINS: string;
  WEATHER_LIMIT: { limit(input: { key: string }): Promise<{ success: boolean }> };
  CACHE: { idFromName(name: string): unknown; get(id: unknown): { fetch(url: string): Promise<Response> } };
};

function validContact(value?: string) {
  const contact = value?.trim() ?? '';
  if (/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(contact)) return contact;
  try {
    const url = new URL(contact);
    if (url.protocol === 'https:' && !url.username && !url.password && !/\s/.test(contact)) return contact;
  } catch { /* Missing or malformed contact. */ }
}

function requestZone(url: URL): Zone | undefined {
  const entries = [...url.searchParams];
  const value = entries[0]?.[1] ?? '';
  return entries.length === 1 && entries[0][0] === 'zone' && isZone(value) ? value : undefined;
}

function retryDelay(value: string | null, now: number) {
  if (!value) return hour;
  const delay = /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - now;
  return Number.isFinite(delay) ? Math.max(hour, delay) : hour;
}

export class ForecastCache {
  private active = new Map<Zone, Promise<CacheEntry>>();
  constructor(private state: { storage: Storage }, private env: Env) {}

  async fetch(request: Request) {
    const zone = requestZone(new URL(request.url));
    if (!zone) return json({ error: 'invalid_zone' }, 400);
    let task = this.active.get(zone);
    if (!task) {
      task = this.load(zone).finally(() => this.active.delete(zone));
      this.active.set(zone, task);
    }
    const { forecast, retryAt } = await task;
    const now = Date.now();
    if (!forecast || now - forecast.expires > day) {
      return json({ error: 'weather_unavailable' }, 503, {
        'Retry-After': String(Math.max(60, Math.ceil((retryAt - now) / 1000))),
      });
    }
    return json({ ...forecast, stale: forecast.expires <= now }, 200, {
      'Cache-Control': 'no-store',
      'Retry-After': String(Math.max(0, Math.ceil((retryAt - now) / 1000))),
    });
  }

  private async load(zone: Zone): Promise<CacheEntry> {
    const storage = this.state.storage;
    const previous = await storage.get<CacheEntry>(zone);
    const now = Date.now();
    if (previous && now < Math.max(previous.retryAt, previous.forecast?.expires ?? 0)) return previous;
    const providerRetryAt = await storage.get<number>('providerRetryAt') ?? 0;
    if (providerRetryAt > now) return { ...previous, retryAt: providerRetryAt };
    let cooldown = hour;
    const contact = validContact(this.env.MET_CONTACT);
    if (!contact) return { retryAt: now + hour };
    try {
      const { lat, lon } = zones[zone];
      const headers = new Headers({ 'User-Agent': `EcoRuta/0.7 ${contact}`, Accept: 'application/json' });
      if (previous?.modified) headers.set('If-Modified-Since', previous.modified);
      const response = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${lat}&lon=${lon}`, {
        headers, signal: AbortSignal.timeout(10_000),
      });
      cooldown = retryDelay(response.headers.get('Retry-After'), now);
      if (response.status === 429) await storage.put('providerRetryAt', now + cooldown);
      const expires = Math.max(now + hour, Date.parse(response.headers.get('Expires') ?? '') || 0);
      const content = response.status === 304 ? previous?.forecast
        : response.ok ? normalizeForecast(await response.json()) : undefined;
      if (!content) throw new Error('Forecast unavailable');
      const entry = {
        forecast: { ...content, checkedAt: now, expires, stale: false },
        modified: response.headers.get('Last-Modified') ?? (response.status === 304 ? previous?.modified : undefined),
        retryAt: 0,
      };
      await storage.put(zone, entry);
      return entry;
    } catch {
      const entry = { ...previous, retryAt: now + cooldown };
      await storage.put(zone, entry);
      return entry;
    }
  }
}

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);
    if (url.pathname !== '/v1/weather') return json({ error: 'not_found' }, 404);
    if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
    const origin = request.headers.get('Origin');
    if (origin && !env.ALLOWED_ORIGINS.split(',').includes(origin)) return json({ error: 'origin_denied' }, 403);
    const zone = requestZone(url);
    if (!zone) return json({ error: 'invalid_zone' }, 400);
    const cors = new Headers({ Vary: 'Origin', 'Cache-Control': 'no-store' });
    if (origin) cors.set('Access-Control-Allow-Origin', origin);
    cors.set('Access-Control-Expose-Headers', 'Retry-After');
    try {
      const { success } = await env.WEATHER_LIMIT.limit({ key: 'weather' });
      if (!success) {
        cors.set('Retry-After', '60');
        return json({ error: 'weather_rate_limited' }, 429, cors);
      }
      const upstream = await env.CACHE.get(env.CACHE.idFromName('lima-weather')).fetch(`https://cache.invalid/?zone=${zone}`);
      upstream.headers.forEach((value, key) => cors.set(key, value));
      return new Response(upstream.body, { status: upstream.status, headers: cors });
    } catch {
      cors.set('Retry-After', '300');
      return json({ error: 'weather_unavailable' }, 503, cors);
    }
  },
};
