import { MobilityRecommendations } from '../components/MobilityPersonalization';
import { ArrowRight, Mic, Pause, Play, Volume2, Bike, Clipboard, Leaf, LoaderCircle, LockKeyhole, MapPinned, Plus, Send, Square, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ecoAiActionsEnabled, ecoAiApiUrl } from '../config/ecoAi';
import { appendTurn, emptyChatStore, findThreads, newThread, storedChats, type ChatStore, type ChatThread } from '../data/ecoChats';
import { toStoredPlace } from '../data/factories';
import { sendEcoAiMessage } from '../services/ecoAi/client';
import { EcoActionPanel } from '../components/EcoActionPanel';
import { resolveLocalCommand, type LocalShortcut } from '../services/ecoAi/localCommands';
import { localImpactReply, resolveLocalImpact } from '../services/ecoAi/localImpact';
import type { EcoAction } from '../services/ecoAi/actions';
import { recentContext, type ContextTurn } from '../services/ecoAi/context';
import { searchLimaPlaces } from '../services/geoapify/client';
import { getGeoapifyErrorMessage } from '../services/geoapify/errors';
import { useAuth } from '../state/AuthContext';
import { useOptionalEcoRutaData } from '../state/DataContext';
import { useEcoVoice } from '../services/voice/useEcoVoice';
import './ecoAiConversation.css';

const legacyKey = 'ecoruta.eco-ai.messages';
const legacyOptIn = 'ecoruta.eco-ai.local-history';
const suggestions = [
  { icon: Bike, label: 'Viajes cortos', prompt: '¿Qué beneficios tiene caminar para viajes cortos?' },
  { icon: MapPinned, label: 'Parque Kennedy', prompt: 'Quiero ir al Parque Kennedy caminando' },
  { icon: Leaf, label: 'CO₂ evitado', prompt: '¿Cómo calcula EcoRuta el CO₂ evitado?' },
];

function readLegacy() {
  try {
    if (localStorage.getItem(legacyOptIn) !== 'true') return [];
    const records: unknown = JSON.parse(localStorage.getItem(legacyKey) ?? '[]');
    if (!Array.isArray(records)) return [];
    return records.slice(-20).filter(turn => (turn?.role === 'user' || turn?.role === 'assistant') && typeof turn.content === 'string')
      .map(turn => ({ id: crypto.randomUUID(), role: turn.role as ContextTurn['role'], content: turn.content.slice(0,1200) }));
  } catch { return []; }
}

export function EcoAiPage({ apiUrlOverride, actionsEnabled = ecoAiActionsEnabled }: { apiUrlOverride?: string; actionsEnabled?: boolean } = {}) {
  const { user } = useAuth();
  return <Conversation key={user?.uid ?? 'guest'} apiUrl={apiUrlOverride ?? ecoAiApiUrl} actionsEnabled={actionsEnabled} />;
}

function Conversation({ apiUrl, actionsEnabled }: { apiUrl: string; actionsEnabled: boolean }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, ready, initializationError, getIdToken } = useAuth();
  const storage = useOptionalEcoRutaData();
  const storageRef = useRef(storage);
  storageRef.current = storage;
  const uid = user?.uid;
  const [initial] = useState(newThread);
  const [store,setStore] = useState<ChatStore>({ ...emptyChatStore, threads:[initial] });
  const [active,setActive] = useState(initial.id);
  const [loaded,setLoaded] = useState(false);
  const [loadSettled, setLoadSettled] = useState(false);
  const [online,setOnline] = useState(navigator.onLine);
  const [panel,setPanel] = useState(false);
  const [query,setQuery] = useState('');
  const [confirm,setConfirm] = useState<'all'|'disable'|string>();
  const [renaming,setRenaming] = useState<string>();
  const [title,setTitle] = useState('');
  const [notice,setNotice] = useState('');
  const [error,setError] = useState('');
  const [sending,setSending] = useState(false);
  const [geocoding,setGeocoding] = useState(false);
  const [action,setAction] = useState<{ id: string; proposal: EcoAction | LocalShortcut }>();
  const [pending,setPending] = useState<string|null>(null);
  const [retry,setRetry] = useState<{text:string; context?:ContextTurn[]}|null>(null);
  const [legacy,setLegacy] = useState(false);
  const [input,setInput] = useState(() => {
    const value = (location.state as { publicPlaceDraft?: unknown } | null)?.publicPlaceDraft;
    return typeof value==='string' ? value.slice(0,800) : '';
  });
  const voice = useEcoVoice(setInput, setNotice);
  const request = useRef<AbortController|null>(null);
  const geo = useRef<AbortController|null>(null);
  const writes = useRef<Promise<unknown>>(Promise.resolve());
  const scroll = useRef<HTMLDivElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const panelButton = useRef<HTMLButtonElement>(null);
  const follow = useRef(true);
  const thread = store.threads.find(row => row.id===active) ?? initial;
  const hydrating = Boolean(uid && storage && !loadSettled && !storage.error);
  const canDraft = Boolean(apiUrl && ready && !initializationError && user?.emailVerified && !hydrating);
  const canChat = canDraft && online;

  useEffect(() => {
    const check = () => setOnline(navigator.onLine);
    window.addEventListener('online',check);window.addEventListener('offline',check);
    return () => {window.removeEventListener('online',check);window.removeEventListener('offline',check);request.current?.abort();geo.current?.abort();};
  }, []);
  useEffect(() => {
    if (!uid || !storage?.ready) return;
    let valid=true;
    void storageRef.current?.readChats(uid).then(saved=>{
      if(!valid) return;
      if(saved) {
        setStore({...saved,threads:saved.threads.length?saved.threads:[initial]});
        setActive(saved.threads[0]?.id ?? initial.id);
      }
      setLegacy(readLegacy().length>0);
      setLoaded(true);
    }).catch(()=>{ if(valid)setNotice('El historial local no está disponible. Puedes seguir conversando temporalmente.'); })
      .finally(() => { if (valid) setLoadSettled(true); });
    return ()=>{valid=false;};
  },[uid,storage?.ready,initial]);
  useEffect(() => {
    if (!loaded || !uid) return;
    const snapshot = storedChats(store);
    writes.current = writes.current.catch(()=>undefined).then(()=>storageRef.current?.writeChats(uid,snapshot))
      .catch(()=>setNotice('No se pudieron guardar estos cambios en el historial local.'));
  },[store,uid,loaded]);
  useEffect(() => {
    if (follow.current && scroll.current) {
      scroll.current.scrollTop = thread.messages.length || sending || error || pending ? scroll.current.scrollHeight : 0;
    }
  }, [active, thread.messages, sending, error, pending]);
  useEffect(()=>{if(panel&&!dialog.current?.open)dialog.current?.showModal?.();},[panel]);
  useEffect(()=>{
    if(!textarea.current)return;
    textarea.current.style.height='auto';
    textarea.current.style.height=`${Math.min(textarea.current.scrollHeight,116)}px`;
  },[input]);
  useEffect(()=>{
    const viewport=window.visualViewport;
    if(!viewport)return;
    const update=()=> document.documentElement.style.setProperty('--eco-keyboard-offset',
      `${Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop)}px`);
    viewport.addEventListener('resize',update);
    viewport.addEventListener('scroll',update);
    return ()=>{viewport.removeEventListener('resize',update);viewport.removeEventListener('scroll',update);document.documentElement.style.removeProperty('--eco-keyboard-offset');};
  },[]);

  function updateThread(id:string,change:(row:ChatThread)=>ChatThread) {
    setStore(prev=>({...prev,threads:prev.threads.map(row=>row.id===id?change(row):row)}));
  }
  function stop() {
    request.current?.abort();request.current=null;setSending(false);
  }
  function resetSession() {
    stop();voice.stop();geo.current?.abort();setGeocoding(false);setPending(null);setAction(undefined);setRetry(null);setError('');setInput('');follow.current=true;
  }
  function switchThread(id:string) {
    resetSession();setActive(id);setPanel(false);panelButton.current?.focus();
  }
  function createThread() {
    const row=newThread();
    setStore(prev=>({...prev,threads:[row,...prev.threads.filter(item=>item.messages.length)].slice(0,50)}));
    switchThread(row.id);
  }
  function remove(id:string) {
    if(id==='disable') {
      setStore(prev=>({...prev,keepHistory:false,threads:[thread]}));
    } else {
      const next=id==='all'?[]:store.threads.filter(row=>row.id!==id);
      const selected=next.find(row=>row.id===active)??next[0]??newThread();
      setStore(prev=>({...prev,threads:next.length?next:[selected]}));
      if(selected.id!==active||id==='all'){resetSession();setActive(selected.id);}
    }
    setConfirm(undefined);
  }
  function resolveLocalAction(text: string) {
    return resolveLocalImpact(text) ?? (actionsEnabled ? resolveLocalCommand(text) : undefined);
  }

  async function send(message:string, previous?:{text:string;context?:ContextTurn[]}) {
    const text=message.trim();
    const localAction = resolveLocalAction(text);
    if (!(localAction ? canDraft : canChat) || !text || request.current || voice.state) return;
    const id=thread.id;
    if (localAction) {
      follow.current = true;
      const replyId = crypto.randomUUID();
      const reply = localAction.kind === 'impact' ? localImpactReply
        : localAction.kind === 'goals' ? 'Estas son tus metas guardadas en este dispositivo.'
        : 'Puedes abrir esta sección desde aquí.';
      setInput('');
      setError('');
      setNotice('');
      setRetry(null);
      setPending(null);
      geo.current?.abort();
      setGeocoding(false);
      updateThread(id, row => appendTurn(
        previous ? row : appendTurn(row, 'user', text, undefined, true),
        'assistant', reply, replyId, true,
      ));
      setAction({ id: replyId, proposal: localAction });
      if (voice.automatic) void voice.play(replyId, reply);
      return;
    }
    const controller=new AbortController();
    request.current=controller;follow.current=true;
    const context=store.context ? (previous ? previous.context : recentContext(thread.messages)) : undefined;
    setSending(true);setError('');setNotice('');setPending(null);setAction(undefined);setRetry(null);setInput('');
    if(!previous)updateThread(id,row=>appendTurn(row,'user',text));
    try {
      const token=await getIdToken();
      if(controller.signal.aborted)return;
      const answer=await sendEcoAiMessage(apiUrl,text,token,controller.signal,context,actionsEnabled);
      if(controller.signal.aborted)return;
      const replyId = crypto.randomUUID();
      updateThread(id,row=>appendTurn(row,'assistant',answer.reply,replyId));
      if (voice.automatic) void voice.play(replyId, answer.reply);
      if (actionsEnabled && answer.action) setAction({ id: replyId, proposal: answer.action });
      if(!answer.action && answer.requiresMapConfirmation&&answer.destinationQuery)setPending(answer.destinationQuery);
    } catch(reason) {
      if(!controller.signal.aborted){
        setError(reason instanceof Error?reason.message:'Eco IA no pudo responder.');
        setRetry({text,context});
      }
    } finally {
      if(request.current===controller){request.current=null;setSending(false);}
    }
  }
  async function openDestination() {
    if(!pending||geocoding)return;
    const controller=new AbortController();geo.current=controller;setGeocoding(true);setError('');
    try {
      const [place]=await searchLimaPlaces(pending,controller.signal);
      if(controller.signal.aborted)return;
      if(!place){setError('No encontramos el destino en Lima. Prueba con un distrito o una referencia.');return;}
      navigate('/',{state:{destination:toStoredPlace(place)}});
    } catch(reason){if(!controller.signal.aborted)setError(getGeoapifyErrorMessage(reason));}
    finally {if(!controller.signal.aborted)setGeocoding(false);}
  }
  async function importLegacy() {
    if(!uid||!loaded||!storageRef.current)return;
    const messages=readLegacy();
    if(!messages.length)return;
    const row={...newThread(),title:'Conversación anterior',messages};
    const next={...store,keepHistory:true,threads:[row,...store.threads].slice(0,50)};
    try {
      await writes.current;
      await storageRef.current.writeChats(uid,storedChats(next));
      localStorage.removeItem(legacyKey);localStorage.removeItem(legacyOptIn);
      setStore(next);setLegacy(false);switchThread(row.id);
    } catch {setNotice('No se pudo recuperar la conversación anterior. Sus datos siguen en este dispositivo.');}
  }
  async function copy(text:string) {
    try{await navigator.clipboard.writeText(text);setNotice('Respuesta copiada.');}
    catch{setNotice('No se pudo copiar. Puedes seleccionar el texto.');}
  }
  let status = 'Disponible';
  if (!apiUrl) status = 'Pendiente de despliegue seguro';
  else if (!ready) status = 'Comprobando sesión…';
  else if (initializationError) status = 'No se pudo comprobar tu sesión';
  else if (!online) status = 'Sin Internet';
  else if (!user) status = 'Inicia sesión para conversar';
  else if (!user.emailVerified) status = 'Verifica tu correo';
  else if (hydrating) status = 'Cargando conversación…';

  function composerKey(event:KeyboardEvent<HTMLTextAreaElement>) {
    if(event.key==='Enter'&&!event.shiftKey&&!event.nativeEvent.isComposing){event.preventDefault();void send(input);}
  }

  return <div className="page eco-ai-page eco-ai-v2">
    <section className="eco-chat" aria-labelledby="eco-chat-title">
      <header className="eco-chat__topbar">
        <div><span className="eco-chat__avatar" aria-hidden="true"><Leaf/></span><div><h1 id="eco-chat-title">Eco IA</h1>
          <p><strong role="status">{status}</strong> · {store.keepHistory?'Historial local':'Temporal'}</p></div></div>
        <div className="eco-chat-tools">
          <button type="button" className="icon-button" aria-label="Nueva conversación" onClick={createThread} disabled={hydrating}><Plus aria-hidden="true"/></button>
          <button type="button" className="icon-button" ref={panelButton} aria-label="Historial y privacidad" aria-haspopup="dialog" onClick={()=>setPanel(true)}><LockKeyhole aria-hidden="true"/></button>
        </div>
      </header>
      <div ref={scroll} className={`eco-chat__conversation${thread.messages.length?' has-messages':''}`}
        onScroll={event=>{const node=event.currentTarget;follow.current=node.scrollHeight-node.scrollTop-node.clientHeight<72;}}>
        {!thread.messages.length&&<div className="eco-chat-welcome">
          <h2>¿Cómo quieres moverte hoy?</h2>
          <p>{!online?'Puedes leer tu historial. Las respuestas nuevas necesitan Internet.':'Descubre formas de moverte por Lima.'}</p>
          {ready&&!initializationError&&!user&&apiUrl&&<Link className="button button--primary" to="/account/sign-in">Iniciar sesión</Link>}
          {ready&&user&&!user.emailVerified&&<Link className="button button--quiet" to="/account/verify">Verificar correo</Link>}
          {uid && user?.emailVerified && <MobilityRecommendations key={uid} uid={uid}/>}
          <div className="eco-chat-prompts" aria-label="Preguntas sugeridas">{suggestions.map(({icon:Icon,label,prompt})=>
            <button type="button" key={prompt} aria-label={prompt} disabled={!canChat||sending} onClick={()=>void send(prompt)}>
              <Icon aria-hidden="true"/><span>{label}</span><ArrowRight className="eco-prompt-arrow" aria-hidden="true"/></button>)}</div>
        </div>}
        <div className="eco-chat__messages" role="log" aria-label="Mensajes de la conversación" aria-live="polite">
          {thread.messages.map(msg=><article className={`eco-chat__message is-${msg.role}`} key={msg.id}>
            {msg.role==='assistant'&&<span aria-hidden="true"><Leaf/></span>}
            <div><p>{msg.content}</p>{msg.role==='assistant'&&<button className="eco-copy" aria-label="Copiar respuesta" type="button" onClick={()=>void copy(msg.content)}><Clipboard aria-hidden="true"/></button>}
              {msg.role === 'assistant' && voice.canRead && <span className="eco-reading-controls">
                {voice.playback?.message === msg.id ? <>
                  <button type="button" className="eco-copy" aria-label={voice.playback.paused ? 'Continuar lectura' : 'Pausar lectura'} onClick={voice.pauseOrResume}>
                    {voice.playback.paused ? <Play aria-hidden="true"/> : <Pause aria-hidden="true"/>}
                  </button>
                  <button type="button" className="eco-copy" aria-label="Detener lectura" onClick={voice.stop}><Square aria-hidden="true"/></button>
                </> : <button type="button" className="eco-copy" aria-label="Escuchar respuesta" disabled={Boolean(voice.state)} onClick={() => void voice.play(msg.id, msg.content)}><Volume2 aria-hidden="true"/></button>}
              </span>}
            </div>
          </article>)}
          {sending&&<div className="eco-chat__typing" role="status"><LoaderCircle className="spin" aria-hidden="true"/> Preparando respuesta…</div>}
        </div>
        {action && (action.proposal.kind === 'shortcut'
          ? <section className="eco-action" aria-label={action.proposal.label}>
              <header><h3>{action.proposal.label}</h3><button type="button" className="icon-button" aria-label="Cerrar acción" onClick={() => setAction(undefined)}><X aria-hidden="true"/></button></header>
              <Link className="button button--quiet button--small" to={action.proposal.to}>Abrir {action.proposal.label}</Link>
            </section>
          : <EcoActionPanel key={action.id} action={action.proposal} close={() => setAction(undefined)}/>)}
        {pending&&<div className="eco-chat__map-proposal"><MapPinned aria-hidden="true"/><div><b>¿Buscar este destino con Geoapify?</b><p>{pending}</p></div>
          <button className="button button--primary button--small" type="button" disabled={geocoding} onClick={()=>void openDestination()}>Ver en el mapa</button>
          <button className="eco-chat__dismiss" type="button" aria-label="Descartar propuesta de destino" onClick={()=>setPending(null)}><X aria-hidden="true"/></button></div>}
        {error&&<div className="eco-chat__error" role="alert">{error}{retry&&<button className="button button--quiet button--small" disabled={!canChat||sending} type="button" onClick={()=>void send(retry.text,retry)}>Reintentar</button>}</div>}
        {notice&&<p className="eco-chat-notice" role="status">{notice}</p>}
      </div>
      <div className="eco-chat__input-area">
      {voice.state && <section className="eco-dictation" aria-label="Dictado">
        <div className="eco-dictation__status"><span role="status">
          {voice.state === 'permission' ? 'Preparando micrófono…' : voice.state === 'processing' ? 'Transcribiendo…' : 'Escuchando'}
        </span>{voice.state === 'listening' && <><span className="eco-dictation__meter" aria-hidden="true"><i style={{ transform: `scaleX(${voice.level})` }}/></span><time>{voice.seconds} s</time></>}</div>
        {voice.partial && <p>{voice.partial}</p>}
        <div>
          {voice.state === 'listening' && <button type="button" className="button button--quiet button--small" onClick={voice.finish}>Terminar dictado</button>}
          <button type="button" className="button button--quiet button--small" onClick={voice.stop}>Cancelar dictado</button>
        </div>
      </section>}
      <form className="eco-chat__composer" onSubmit={(event:FormEvent)=>{event.preventDefault();void send(input);}}>
        <textarea ref={textarea} aria-label="Mensaje para Eco IA" placeholder="Escribe a Eco IA"
          disabled={!canDraft} value={input} onChange={event=>setInput(event.target.value.slice(0,800))} onKeyDown={composerKey} rows={1}/>
        {voice.canDictate && <button className="eco-mic" type="button" aria-label="Dictar mensaje" aria-pressed={Boolean(voice.state)} disabled={!canDraft || sending || Boolean(voice.state)} onClick={() => void voice.start()}><Mic aria-hidden="true"/></button>}
        {sending?<button type="button" aria-label="Detener recepción" onClick={()=>{stop();setNotice('Recepción detenida. No se guardó una respuesta parcial.');}}><Square aria-hidden="true"/></button>:
          <button type="submit" disabled={!(canChat || (canDraft && resolveLocalAction(input)))||!input.trim()||Boolean(voice.state)} aria-label="Enviar mensaje"><Send aria-hidden="true"/></button>}
      </form>
      </div>
    </section>
    {panel&&<dialog ref={dialog} className="eco-history-panel" aria-labelledby="eco-history-title" onCancel={event=>{event.preventDefault();setPanel(false);panelButton.current?.focus();}}>
      <header><h2 id="eco-history-title">Historial y privacidad</h2><button type="button" className="icon-button" aria-label="Cerrar historial" onClick={()=>{setPanel(false);panelButton.current?.focus();}}><X aria-hidden="true"/></button></header>
      <label className="eco-pref"><input type="checkbox" checked={store.keepHistory} disabled={!loaded}
        onChange={event=>event.target.checked?setStore({...store,keepHistory:true}):setConfirm('disable')}/> Guardar en este dispositivo</label>
      <label className="eco-pref"><input type="checkbox" checked={store.context}
        onChange={event=>setStore({...store,context:event.target.checked})}/> Usar contexto de esta conversación</label>
      <details><summary>Qué se comparte</summary><p>El contexto envía hasta seis mensajes recientes de este chat si lo activas. El texto que escribas puede incluir datos personales. EcoRuta no añade tu GPS, correo ni actividad. Los destinos se buscan en Geoapify solo con tu confirmación.</p></details>
      {legacy&&loaded&&<details><summary>Recuperar historial anterior</summary><p>La conversación anterior se guardó sin identificar una cuenta. Transfiérela solo si es tuya.</p>
        <button type="button" className="button button--quiet" onClick={()=>void importLegacy()}>Transferir a esta cuenta</button></details>}
      <label className="eco-history-search">Buscar conversaciones<input type="search" value={query} onChange={event=>setQuery(event.target.value)}/></label>
      <ul className="eco-thread-list">{findThreads(store.threads.filter(row=>row.messages.length),query).map(row=>
        <li key={row.id}>
          {renaming===row.id?<form onSubmit={event=>{event.preventDefault();const name=title.trim();if(name){updateThread(row.id,item=>({...item,title:name}));setRenaming(undefined);}}}>
            <input aria-label="Título de la conversación" maxLength={64} value={title} onChange={event=>setTitle(event.target.value)}/><button type="submit">Guardar</button><button type="button" onClick={()=>setRenaming(undefined)}>Cancelar</button>
          </form>:<><button type="button" aria-current={row.id===active?'true':undefined} onClick={()=>switchThread(row.id)}>{row.title}</button>
            <button type="button" onClick={()=>{setTitle(row.title);setRenaming(row.id);}}>Renombrar</button>
            <button type="button" className="icon-button" aria-label={`Eliminar ${row.title}`} onClick={()=>setConfirm(row.id)}><Trash2 aria-hidden="true"/></button></>}
        </li>)}</ul>
      {!store.threads.some(row=>row.messages.length)&&<p>Aún no hay conversaciones.</p>}
      {store.threads.some(row=>row.messages.length)&&<button type="button" className="button button--quiet" onClick={()=>setConfirm('all')}>Eliminar todo el historial</button>}
      {confirm&&<section className="eco-confirm" aria-label="Confirmar eliminación">
        <p>{confirm==='disable'?'Desactivar el guardado borra el historial persistente. La conversación actual seguirá temporalmente.':'¿Eliminar de este dispositivo?'}</p>
        <button type="button" className="button button--quiet" onClick={()=>setConfirm(undefined)}>Cancelar</button>
        <button type="button" className="button button--danger" onClick={()=>remove(confirm)}>Confirmar</button>
      </section>}
    </dialog>}
  </div>;
}
