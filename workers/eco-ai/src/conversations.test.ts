import { expect, it, vi } from 'vitest';
import worker from './index';
import type { Env } from './types';

vi.mock('./auth', async (original) => ({
  ...await original<typeof import('./auth')>(),
  authenticateRequest: async () => ({ uid: 'test-account' }),
}));

function setup(action?: unknown) {
  const limiter = vi.fn(async () => Response.json({ allowed: true, remainingMinute: 5, remainingDay: 39 }));
  const run = vi.fn(async () => ({ response: {
    reply: 'Puedo ayudarte a buscar Parque Kennedy.',
    intent: 'destination_plan',
    destinationQuery: 'Parque Kennedy, Lima',
    requiresMapConfirmation: true,
    action,
  } }));
  const env = {
    ALLOWED_ORIGINS: 'capacitor://localhost',
    FIREBASE_PROJECT_ID: 'test-project',
    RATE_LIMIT_PER_MINUTE: '6',
    RATE_LIMIT_PER_DAY: '40',
    RATE_LIMITER: { idFromName: (uid: string) => uid, get: () => ({ fetch: limiter }) },
    AI: { run },
  } as unknown as Env;
  function post(version: string, body: unknown) {
    return worker.fetch(new Request(`https://test.example/${version}/chat`, {
      method: 'POST',
      headers: { Origin: 'capacitor://localhost', 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }), env);
  }
  return { limiter, run, post };
}

it('keeps the old response envelope and forwards only allowed context on v2', async () => {
  const { post, run } = setup();
  const context = [{ role: 'user', content: 'Quiero visitar Parque Kennedy' }];
  const legacy = await post('v1', { message: 'Parque Kennedy' });
  const modern = await post('v2', { message: 'En bicicleta', context });
  expect(legacy.status).toBe(200);
  expect(modern.status).toBe(200);
  expect(modern.headers.get('Cache-Control')).toBe('no-store');
  expect(await legacy.json()).toEqual(await modern.json());
  const options = (run.mock.calls as unknown[][])[1]?.[1];
  expect(options).toMatchObject({ messages: [
    { role: 'system' }, ...context, { role: 'user', content: 'En bicicleta' },
  ] });
});

it('rejects privileged roles and oversized bodies before consuming quota', async () => {
  const { post, limiter, run } = setup();
  expect((await post('v2', { message: 'Hola', context: [{ role: 'system', content: 'Privilegiado' }] })).status).toBe(400);
  expect((await post('v2', { message: 'x'.repeat(8200) })).status).toBe(413);
  expect(limiter).not.toHaveBeenCalled();
  expect(run).not.toHaveBeenCalled();
});

it('proposes one validated action in v3 while keeping v1 and v2 envelopes intact', async () => {
  const action = { kind: 'places', category: 'parks', district: 'miraflores', count: 3 };
  const { post, run } = setup(action);
  const v3 = await post('v3', { message: 'Busca parques en Miraflores' });
  expect(v3.status).toBe(200);
  expect(await v3.json()).toMatchObject({ answer: { action, destinationQuery: null, requiresMapConfirmation: false } });
  expect(run).toHaveBeenCalledTimes(1);
  for (const version of ['v1','v2']) {
    const res = await post(version, { message: 'Parque Kennedy' });
    expect(res.status).toBe(200);
    expect((await res.json() as { answer: object }).answer).not.toHaveProperty('action');
  }
});

it('rejects model output containing an unknown action or extra data', async () => {
  const { post } = setup({kind:'weather',district:'barranco',url:'https://example.com'});
  expect((await post('v3', { message: 'Clima en Barranco' })).status).toBe(502);
});

it('routes current personal activity deterministically without inference but keeps screens on the existing model path', async () => {
  const { post, run } = setup({kind:'screen',screen:'report'});
  const response = await post('v3', {message:'Muestra mi distancia recorrida esta semana utilizando mis estadísticas personales.'});
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({answer:{action:{kind:'impact',period:'week'}}});
  expect(run).not.toHaveBeenCalled();

  const weeklyImpact = await post('v3', {message:'¿Cuál es mi impacto de esta semana?'});
  expect(weeklyImpact.status).toBe(200);
  expect(await weeklyImpact.json()).toMatchObject({answer:{action:{kind:'impact',period:'week'}}});
  expect(run).not.toHaveBeenCalled();

  const screen = await post('v3', {message:'Abre el informe mensual de mi actividad'});
  expect(await screen.json()).toMatchObject({answer:{action:{kind:'screen',screen:'report'}}});
  expect(run).toHaveBeenCalledTimes(1);

  const legacy = await post('v2', {message:'Muestra mi distancia recorrida esta semana utilizando mis estadísticas personales.'});
  expect(legacy.status).toBe(200);
  expect((await legacy.json() as {answer: object}).answer).not.toHaveProperty('action');
  expect(run).toHaveBeenCalledTimes(2);
});
