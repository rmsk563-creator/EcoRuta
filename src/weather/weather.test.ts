import { afterEach, describe, expect, it, vi } from 'vitest';
import worker, { ForecastCache } from '../../workers/environment/src/index';
import { forecastDays, isZone, normalizeForecast, weatherAdvice } from './model';

const start = Date.parse('2026-11-24T05:00:00Z');
const hour = 3_600_000;
const iso = (value: number) => new Date(value).toISOString();
const sample = {
  properties: {
    meta: { updated_at: iso(start) },
    timeseries: Array.from({ length: 48 }, (_, i) => ({
      time: iso(start + i * hour),
      data: { instant: { details: { air_temperature: i, ultraviolet_index_clear_sky: 5, wind_speed: 12 } },
        next_1_hours: { summary: { symbol_code: 'rain' }, details: { precipitation_amount: 0.5 } } },
    })),
  },
};

function createCache() {
  const rows = new Map<string, unknown>();
  const get = vi.fn();
  const env = {
    MET_CONTACT: 'test@example.invalid',
    ALLOWED_ORIGINS: 'capacitor://localhost',
    CACHE: { idFromName: () => 'id', get },
    WEATHER_LIMIT: { limit: vi.fn().mockResolvedValue({ success: true }) },
  };
  const cache = () => new ForecastCache({ storage: {
    async get<T>(key: string) { return rows.get(key) as T | undefined; },
    async put<T>(key: string, data: T) { rows.set(key, data); },
  } }, env);
  return { cache, env, get, request: new Request('https://cache.invalid/?zone=lima') };
}

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('environmental forecast', () => {
  it('preserves documented units, UTC steps and optional fields', () => {
    const { steps, updatedAt } = normalizeForecast(sample);
    expect(updatedAt).toBe(iso(start));
    expect(steps[0]).toMatchObject({ temperature: 0, uv: 5, rain1h: 0.5, wind: 12, feelsLike: undefined });
    expect(forecastDays(steps, iso(start))).toMatchObject([{ low: 24, high: 47 }]);
    expect(forecastDays(steps.slice(0, -1), iso(start))).toMatchObject([{ low: undefined, high: undefined }]);
    expect(weatherAdvice(steps[0], false)).toHaveLength(3);
    expect(weatherAdvice(steps[0], true)).toHaveLength(1);
    expect(isZone('constructor')).toBe(false);
  });

  it('shares in-flight requests and honors Expires and conditional 304s across instances', async () => {
    vi.useFakeTimers({ now: start });
    const modified = new Date(start).toUTCString();
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json(sample, { headers: { Expires: new Date(start + 2 * hour).toUTCString(), 'Last-Modified': modified } }))
      .mockResolvedValueOnce(new Response(null, { status: 304 }));
    vi.stubGlobal('fetch', fetch);
    const { cache, request } = createCache();
    const instance = cache();
    const results = await Promise.all([instance.fetch(request), instance.fetch(request)]);
    expect(results.map(response => response.status)).toEqual([200, 200]);
    expect(fetch).toHaveBeenCalledTimes(1);
    vi.setSystemTime(start + hour);
    expect((await cache().fetch(request)).status).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(1);
    vi.setSystemTime(start + 2 * hour);
    expect(await (await cache().fetch(request)).json()).toMatchObject({ checkedAt: start + 2 * hour, stale: false });
    expect(fetch.mock.calls[1][1].headers.get('If-Modified-Since')).toBe(modified);
  });

  it('returns stale data following 429 and preserves a shared retry window', async () => {
    vi.useFakeTimers({ now: start });
    const fetch = vi.fn().mockResolvedValueOnce(Response.json(sample))
      .mockResolvedValueOnce(new Response(null, { status: 429, headers: { 'Retry-After': '7200' } }));
    vi.stubGlobal('fetch', fetch);
    const { cache, request } = createCache();
    await cache().fetch(request);
    vi.setSystemTime(start + hour);
    expect(await (await cache().fetch(request)).json()).toMatchObject({ stale: true });
    vi.setSystemTime(start + 2 * hour);
    await cache().fetch(request);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('rejects client coordinates and unauthorized origins before touching the cache', async () => {
    const { env, get } = createCache();
    const endpoint = 'https://weather.invalid/v1/weather?zone=lima';
    expect((await worker.fetch(new Request(endpoint + '&lat=12'), env)).status).toBe(400);
    expect((await worker.fetch(new Request(endpoint, { headers: { Origin: 'https://unknown.invalid' } }), env)).status).toBe(403);
    expect(get).not.toHaveBeenCalled();
  });

  it('limits public traffic without identifiers and keeps CORS on throttled responses', async () => {
    const { env, get } = createCache();
    env.WEATHER_LIMIT.limit.mockResolvedValue({ success: false });
    const origin = 'capacitor://localhost';
    const response = await worker.fetch(new Request('https://weather.invalid/v1/weather?zone=barranco', {
      headers: { Origin: origin },
    }), env);
    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('60');
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(origin);
    expect(env.WEATHER_LIMIT.limit).toHaveBeenCalledWith({ key: 'weather' });
    expect(get).not.toHaveBeenCalled();
  });

  it('keeps MET disabled when the official contact is still a placeholder', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const { env, cache, request } = createCache();
    env.MET_CONTACT = '[ESCRIBIR CORREO O URL PÚBLICA AQUÍ]';
    expect((await cache().fetch(request)).status).toBe(503);
    expect(fetch).not.toHaveBeenCalled();
  });
});
