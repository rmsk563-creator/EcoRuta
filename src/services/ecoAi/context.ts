import { resolveLocalCommand } from './localCommands';
import { resolveLocalImpact } from './localImpact';

export type ContextTurn = { role: 'user' | 'assistant'; content: string };
export const MAX_CONTEXT_BYTES = 2400;
export const MAX_CONTEXT_TURNS = 6;
const bytes = (value: string) => new TextEncoder().encode(value).length;

export function recentContext(turns: (ContextTurn & { localOnly?: boolean })[]) {
  const result: ContextTurn[] = [];
  let total = 0;
  for (const turn of turns.filter(turn => !turn.localOnly && !(turn.role === 'user' && (resolveLocalImpact(turn.content) || resolveLocalCommand(turn.content)))).slice(-MAX_CONTEXT_TURNS).reverse()) {
    const content = turn.content.trim();
    const size = bytes(content);
    if (size + total > MAX_CONTEXT_BYTES || size > 1200) break;
    if (!content) continue;
    result.unshift({ role: turn.role, content });
    total += size;
  }
  return result;
}

export function validateContext(value: unknown): ContextTurn[] | undefined {
  if (!Array.isArray(value) || value.length > MAX_CONTEXT_TURNS) return undefined;
  let total = 0;
  for (const turn of value) {
    if (!turn || typeof turn !== 'object' || Object.keys(turn).length !== 2 ||
      !['user','assistant'].includes(turn.role) || typeof turn.content !== 'string' || !turn.content.trim()) return undefined;
    const size = bytes(turn.content);
    if (size > 1200 || (total += size) > MAX_CONTEXT_BYTES) return undefined;
  }
  return value.map(({role,content}) => ({ role, content: content.trim() }));
}
