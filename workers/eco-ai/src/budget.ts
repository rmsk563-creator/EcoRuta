/** Local policy candidate only. There is intentionally no binding or public integration. */
export const proposedBudget = { dailyNeurons: 8000, estimatedCost: 450, concurrent: 2 } as const;
const dayMs = 86_400_000;
const leaseMs = 30_000;

type BudgetDay = { used: number; leases: Record<string, number> };
type Decision = { allowed: true; reserved: number } | { allowed: false; reason: 'daily'|'concurrency'; retryAfterSeconds: number };

export class BudgetLedger {
  constructor(private readonly storage: Pick<DurableObjectStorage, 'transaction'>) {}

  reserve(now: number, id: string): Promise<Decision> {
    const day = Math.floor(now / dayMs);
    const key = `budget:${day}`;
    return this.storage.transaction(async tx => {
      const previous = await tx.get<BudgetDay>(key);
      const recent = Object.entries(previous?.leases ?? {}).filter(([, until]) => until > now);
      const used = previous?.used ?? 0;
      if (used + proposedBudget.estimatedCost > proposedBudget.dailyNeurons) {
        return { allowed:false, reason:'daily', retryAfterSeconds:Math.ceil(((day+1)*dayMs-now)/1000) };
      }
      if (recent.length >= proposedBudget.concurrent || recent.some(([lease]) => lease === id)) {
        return { allowed:false, reason:'concurrency', retryAfterSeconds:Math.max(1, Math.ceil((Math.min(...recent.map(([, until])=>until))-now)/1000)) };
      }
      const reserved = used + proposedBudget.estimatedCost;
      await tx.put(key,{used:reserved,leases:Object.fromEntries([...recent,[id,now+leaseMs]])});
      return { allowed:true, reserved };
    });
  }

  release(reservedAt: number, id: string) {
    const key = `budget:${Math.floor(reservedAt/dayMs)}`;
    return this.storage.transaction(async tx => {
      const day = await tx.get<BudgetDay>(key);
      if (!day || !Object.hasOwn(day.leases,id)) return;
      delete day.leases[id];
      await tx.put(key,day);
    });
  }
}
