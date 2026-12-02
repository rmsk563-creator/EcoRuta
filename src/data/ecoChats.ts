import type { ContextTurn } from '../services/ecoAi/context';

export type ChatMessage = ContextTurn & { id: string; localOnly?: true };
export type ChatThread = { id: string; title: string; updated: number; messages: ChatMessage[] };
export type ChatStore = { keepHistory: boolean; context: boolean; threads: ChatThread[] };
export const emptyChatStore: ChatStore = { keepHistory: false, context: false, threads: [] };
export const chatKey = (uid: string) => `eco-ai.v2:${uid}`;
export const newThread = (): ChatThread => ({ id: crypto.randomUUID(), title: 'Nueva conversación', updated: Date.now(), messages: [] });

export function appendTurn(thread: ChatThread, role: ChatMessage['role'], content: string, id = crypto.randomUUID(), localOnly?: true): ChatThread {
  return { ...thread, updated: Date.now(),
    title: !thread.messages.length && role === 'user' ? content.replace(/\s+/g,' ').trim().slice(0,64) : thread.title,
    messages: [...thread.messages,{id,role,content, ...(localOnly ? {localOnly} : {})}].slice(-40) };
}

export function findThreads(threads: ChatThread[], search: string) {
  const query = search.trim().toLocaleLowerCase('es');
  return threads.filter(thread => !query || thread.title.toLocaleLowerCase('es').includes(query) ||
    thread.messages.some(turn=>turn.content.toLocaleLowerCase('es').includes(query))).sort((a,b)=>b.updated-a.updated);
}

export function storedChats(state: ChatStore): ChatStore {
  return { ...state, threads: state.keepHistory ? findThreads(state.threads,'').filter(thread=>thread.messages.length).slice(0,50) : [] };
}

export function parseChatStore(value?: string): ChatStore | undefined {
  if (!value) return undefined;
  const model = JSON.parse(value) as Partial<ChatStore>;
  if (!model || typeof model.keepHistory !== 'boolean' || typeof model.context !== 'boolean' || !Array.isArray(model.threads)) {
    throw new Error('No se pudo leer el historial local.');
  }
  const threads = model.threads.slice(0,50).filter(thread => thread && typeof thread.id==='string' &&
    typeof thread.title==='string' && Number.isFinite(thread.updated) && Array.isArray(thread.messages))
    .map(thread=>({...thread,title:thread.title.slice(0,64),messages:thread.messages.slice(-40).filter(turn =>
      turn && typeof turn.id==='string' && typeof turn.content==='string' && ['user','assistant'].includes(turn.role))}));
  return storedChats({keepHistory:model.keepHistory,context:model.context,threads});
}
