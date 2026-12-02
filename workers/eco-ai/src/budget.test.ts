import { expect, it } from 'vitest';
import { BudgetLedger, proposedBudget } from './budget';
import { UserRateLimiter } from './rateLimiter';

/** Transaction fixture serializes callers and forces a yield between reads and writes. */
function transactionStorage() {
  const values = new Map<string, unknown>();
  let chain: Promise<unknown> = Promise.resolve();
  const transaction = <T,>(work: (tx: DurableObjectTransaction) => Promise<T>) => {
    const next = chain.then(() => work({
      async get(key: string) { await Promise.resolve(); return structuredClone(values.get(key)); },
      async put(key: string, data: unknown) { values.set(key, structuredClone(data)); },
    } as DurableObjectTransaction));
    chain = next.catch(() => undefined);
    return next;
  };
  return { transaction };
}

it('atomically enforces six admissions across concurrent requests for one user', async () => {
  const state = {storage:transactionStorage()} as DurableObjectState;
  const limiter = new UserRateLimiter(state);
  const requests = Array.from({length:15}, () => limiter.fetch(new Request('https://local.test/', {
    method:'POST', body:JSON.stringify({nowMs:1000,perMinute:6,perDay:40}),
  })).then(r=>r.json<{allowed:boolean}>()));
  expect((await Promise.all(requests)).filter(x=>x.allowed)).toHaveLength(6);
});

it('limits simultaneous leases and keeps reservations after a failure or cancellation', async () => {
  const ledger = new BudgetLedger(transactionStorage());
  const attempts = await Promise.all(['a','b','c'].map(id=>ledger.reserve(1000,id)));
  expect(attempts).toEqual([
    {allowed:true,reserved:450}, {allowed:true,reserved:900}, {allowed:false,reason:'concurrency',retryAfterSeconds:30},
  ]);
  await ledger.release(1000,'a');
  expect(await ledger.reserve(2000,'d')).toEqual({allowed:true,reserved:1350});
});

it('resets at UTC midnight, expires leases, and enforces the shared ceiling', async () => {
  const ledger = new BudgetLedger(transactionStorage());
  const day = 86_400_000;
  const capacity = Math.floor(proposedBudget.dailyNeurons/proposedBudget.estimatedCost);
  for(let i=0;i<capacity;i++)expect((await ledger.reserve(i*31000,String(i))).allowed).toBe(true);
  expect(await ledger.reserve(day-1000,'last')).toEqual({allowed:false,reason:'daily',retryAfterSeconds:1});
  expect(await ledger.reserve(day,'new')).toEqual({allowed:true,reserved:450});
});
