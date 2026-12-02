import { ArrowLeft, Cloud, CloudOff, RefreshCw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../state/AuthContext';
import { useEcoRutaData } from '../state/DataContext';
import { syncEmulatorEnabled } from '../services/sync/emulatorConfig';
import { acknowledgeNewGeneration, categories, drainSync, emptySyncState, linkSyncEntry, normalizeAlias, purgeSync, readSync, resolveSyncConflict, setConsent, stageSync, syncChanged, type SyncValue, type SyncCategory } from '../services/sync/queue';
import './accountManagement.css';

const labels = { favorites: 'Favoritos', goals: 'Metas personales' };
const periods = { week: 'Semana', month: 'Mes', year: 'Año' };
const units = { distance: 'km', days: 'días', time: 'min' };

function copyLabel(value: SyncValue | null) {
  if (!value) return 'Copia eliminada';
  if ('alias' in value) return value.alias;
  const mode = value.mode === 'walk' ? 'A pie' : value.mode === 'bicycle' ? 'Bicicleta' : 'Todas';
  return `${periods[value.period]} · ${value.start} · ${value.target} ${units[value.kind]} · ${mode}`;
}

export function CloudSyncPage() {
  const { user, ready } = useAuth();
  return <div className="page account-management">
    <header className="account-management__header">
      <Link className="button button--quiet" to="/profile#account"><ArrowLeft aria-hidden="true" /> Perfil</Link>
      <h1>Sincronización en la nube</h1>
    </header>
    {!syncEmulatorEnabled ? <section className="account-management__card">
      <h2><CloudOff aria-hidden="true" /> Sincronización desactivada</h2>
      <p>Tus datos de movilidad se guardan en este dispositivo. La sincronización entre dispositivos todavía no está disponible.</p>
    </section> : !ready ? <p role="status">Comprobando sesión…</p>
      : user?.emailVerified ? <Pilot key={user.uid} uid={user.uid} />
      : <section className="account-management__card"><h2>Cuenta verificada requerida</h2>
        <Link to={user ? '/account/verify' : '/account'}>{user ? 'Verificar correo' : 'Acceder al emulador'}</Link>
      </section>}
  </div>;
}

function Pilot({ uid }: { uid: string }) {
  const { favorites, goals, ready, restoreCloudGoal } = useEcoRutaData();
  const [state, setState] = useState(emptySyncState);
  const [loaded, setLoaded] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const [category, setCategory] = useState<SyncCategory>('favorites');
  const [choice, setChoice] = useState('');
  const [favoriteToLink, setFavoriteToLink] = useState<string | null>(null);
  const [remoteCount, setRemoteCount] = useState<number | null>(null);
  const active = useRef(false);
  const busyRef = useRef(false);
  const armed = useRef(false);
  const canSend = useRef(false);

  const refresh = useCallback(async () => {
    const next = await readSync(uid);
    if (active.current) { setState(next); setLoaded(true); }
  }, [uid]);

  const run = useCallback(async (work: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setFailed(false);
    setMessage('');
    try { await work(); await refresh(); }
    catch (error) {
      if (active.current) {
        setFailed(true);
        setMessage(error instanceof Error && !('code' in error) ? error.message : 'No se pudo completar. Conservamos los cambios locales.');
      }
    } finally {
      busyRef.current = false;
      if (active.current) setBusy(false);
    }
  }, [refresh]);

  const sync = useCallback(() => run(async () => {
    armed.current = true;
    canSend.current = true;
    if (!navigator.onLine) { setMessage('Los cambios quedan pendientes hasta volver a tener conexión.'); return; }
    const { openSyncEmulatorRemote } = await import('../services/auth/firebaseAuth');
    const remote = await openSyncEmulatorRemote(uid);
    await drainSync(uid, remote, () => active.current && canSend.current && navigator.onLine);
    const snapshot = await readSync(uid);
    if (active.current) setMessage(snapshot.needsReview ? 'La copia remota cambió. Revisa la cola anterior.'
      : snapshot.entries.some((entry) => entry.conflict) ? 'Hay cambios incompatibles. Conservamos las dos versiones.'
      : snapshot.lastSync ? 'Revisión remota completada.' : 'Sin cambios sincronizados.');
  }), [uid, run]);

  useEffect(() => {
    active.current = true;
    const change = () => { void refresh().catch(() => { if (active.current) setFailed(true); }); };
    const connection = () => {
      setOnline(navigator.onLine);
      if (navigator.onLine && armed.current) void sync();
    };
    change();
    window.addEventListener(syncChanged, change);
    window.addEventListener('online', connection);
    window.addEventListener('offline', connection);
    return () => {
      active.current = false;
      armed.current = false;
      window.removeEventListener(syncChanged, change);
      window.removeEventListener('online', connection);
      window.removeEventListener('offline', connection);
    };
  }, [refresh, sync]);

  const localGoals = goals.revisions.flatMap((revision) => revision.goals.map((goal) => ({
    key: `${revision.period}:${revision.start}:${goal.kind}`,
    value: { ...goal, period: revision.period, start: revision.start },
    label: `${periods[revision.period]} · ${revision.start} · ${goal.target} ${units[goal.kind]} · ${goal.mode === 'walk' ? 'A pie' : goal.mode === 'bicycle' ? 'Bicicleta' : 'Todas'}`,
  })));
  const pending = state.entries.filter((entry) => entry.operation).length;
  const conflicts = state.entries.filter((entry) => entry.conflict && state.allowed[entry.category]).length;

  function selectLocal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    void run(async () => {
      const value = category === 'favorites'
        ? { alias: normalizeAlias(String(fields.get('alias') ?? '')) }
        : localGoals.find((goal) => goal.key === choice)?.value;
      if (!choice || !value || !active.current) return;
      await stageSync(uid, category, choice, value, true);
      setChoice('');
      setMessage('Guardado en la cola de esta cuenta.');
    });
  }

  function changeConsent(enabled: boolean, allowed: typeof state.allowed) {
    armed.current = false;
    canSend.current = false;
    void setConsent(uid, enabled, allowed).then(refresh).catch(() => {
      if (active.current) { setFailed(true); setMessage('No se pudo guardar el consentimiento.'); }
    });
  }

  return <>
    <section className="account-management__card" aria-labelledby="sync-status">
      <h2 id="sync-status"><Cloud aria-hidden="true" /> Estado</h2>
      <p>Emulador local · Solo cuentas y datos de prueba</p>
      <dl>
        <dt>Sincronización</dt><dd role="status">{!loaded ? 'Leyendo preferencias…' : !state.enabled ? 'Desactivada'
          : state.needsReview ? 'Revisión pendiente' : !online ? 'Sin conexión' : busy ? 'Procesando…' : pending ? 'Cambios pendientes' : state.lastSync ? 'Datos actualizados' : 'Lista para sincronizar'}</dd>
        <dt>Cambios pendientes</dt><dd>{pending}</dd>
        <dt>Conflictos</dt><dd>{conflicts}</dd>
        <dt>Última sincronización</dt><dd>{state.lastSync ? new Date(state.lastSync).toLocaleString('es-PE') : 'Sin sincronizaciones'}</dd>
      </dl>
      <label className="account-option"><input type="checkbox" checked={state.enabled} disabled={!loaded}
        onChange={(event) => changeConsent(event.target.checked, state.allowed)} /> Activar sincronización</label>
      {categories.map((item) => <label key={item} className="account-option">
        <input type="checkbox" checked={state.allowed[item]} disabled={!loaded || !state.enabled}
          onChange={(event) => changeConsent(true, { ...state.allowed, [item]: event.target.checked })} /> {labels[item]}
      </label>)}
      <button className="button button--primary" type="button" disabled={busy || !state.enabled} onClick={() => void sync()}>
        <RefreshCw aria-hidden="true" /> Sincronizar ahora
      </button>
    </section>
    {state.enabled && !state.needsReview && categories.some((item) => state.allowed[item]) && <section className="account-management__card">
      <h2>Elegir datos del dispositivo</h2>
      <p>Solo se preparan los elementos que selecciones. La copia del favorito contiene un alias, sin dirección ni mapa.</p>
      <form className="account-management__form" onSubmit={selectLocal}>
        <label>Categoría<select value={category} disabled={busy} onChange={(event) => { setCategory(event.target.value as SyncCategory); setChoice(''); }}>
          {categories.map((item) => <option key={item} value={item}>{labels[item]}</option>)}
        </select></label>
        <label>Elemento local<select value={choice} required disabled={busy || !ready || !state.allowed[category]} onChange={(event) => setChoice(event.target.value)}>
          <option value="">Selecciona un elemento</option>
          {category === 'favorites'
            ? favorites.filter((item) => item.kind === 'place').map((item) => <option key={item.id} value={item.id}>{item.name}</option>)
            : localGoals.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
        </select></label>
        {category === 'favorites' && <label>Alias para la nube<input name="alias" required maxLength={60} disabled={busy || !state.allowed.favorites} autoComplete="off" /></label>}
        <button className="button button--quiet" disabled={busy || !choice || !state.allowed[category]}>Añadir a la cola</button>
      </form>
    </section>}
    {state.needsReview && <section className="account-management__card">
      <h2>La copia cambió en otro dispositivo</h2>
      <p>La cola anterior ya no puede enviarse. Revísala antes de descartar sus copias. Los originales de la app se conservan.</p>
      {state.entries.map((entry) => state.allowed[entry.category] && <p key={entry.id}>{copyLabel(entry.value)}</p>)}
      <button type="button" className="button button--quiet" disabled={busy} onClick={() => {
        if (window.confirm('¿Descartar las copias y cambios pendientes de la generación anterior?')) void run(async () => {
          await acknowledgeNewGeneration(uid);
        });
      }}>Descartar cola anterior</button>
    </section>}
    <section className="account-management__card">
      <h2>Datos en la nube</h2>
      <p>Desactivar la sincronización detiene la cola. Eliminar la copia remota conserva el original en el dispositivo.</p>
      {state.enabled && !state.needsReview && state.entries
        .filter((entry) => state.allowed[entry.category] && (entry.value !== null || entry.operation || entry.conflict))
        .map((entry) => <div key={entry.id} className="account-management__card">
          <strong>{copyLabel(entry.value)}</strong>
          <p>{entry.conflict ? 'Conflicto' : entry.operation ? 'Pendiente' : 'Copia en la nube'}</p>
          {entry.conflict && entry.remote && <>
            <p>En este dispositivo · {copyLabel(entry.value)}</p>
            <p>En la nube · {copyLabel(entry.remote.value)}</p>
            <div className="account-management__actions">
              <button className="button button--quiet" type="button" disabled={busy}
                onClick={() => void run(async () => { await resolveSyncConflict(uid, entry.id, 'local'); })}>Conservar mi cambio</button>
              <button className="button button--quiet" type="button" disabled={busy}
                onClick={() => void run(async () => { await resolveSyncConflict(uid, entry.id, 'remote'); })}>Conservar la versión remota</button>
            </div>
          </>}
          {!entry.conflict && entry.value && 'alias' in entry.value && !entry.localKey && <>
            <p>Busca el lugar en EcoRuta o vincula el alias a un favorito que reconozcas.</p>
            {favoriteToLink === entry.id ? <form className="account-management__form" onSubmit={(event) => {
              event.preventDefault();
              const key = String(new FormData(event.currentTarget).get('favorite') ?? '');
              if (key) void run(async () => { await linkSyncEntry(uid, entry.id, key); setFavoriteToLink(null); });
            }}>
              <label>Favorito local<select name="favorite" required defaultValue="">
                <option value="">Selecciona un favorito</option>
                {favorites.filter((favorite) => favorite.kind === 'place').map((favorite) => <option key={favorite.id} value={favorite.id}>{favorite.name}</option>)}
              </select></label>
              <button className="button button--quiet" disabled={busy}>Vincular</button>
            </form> : <button type="button" className="button button--quiet" disabled={busy || !ready} onClick={() => setFavoriteToLink(entry.id)}>Vincular a un favorito local</button>}
          </>}
          {!entry.conflict && entry.value && !('alias' in entry.value) && !entry.localKey &&
            <button type="button" className="button button--quiet" disabled={busy || !ready} onClick={() => {
              const goal = entry.value;
              if (goal && !('alias' in goal)) void run(async () => {
                await restoreCloudGoal(goal);
                await linkSyncEntry(uid, entry.id, `${goal.period}:${goal.start}:${goal.kind}`);
                setMessage('Meta copiada al dispositivo.');
              });
            }}>Copiar meta a este dispositivo</button>}
          {entry.value !== null && !entry.conflict &&
            <button className="button button--quiet" type="button" disabled={busy} onClick={() => void run(async () => {
              await stageSync(uid, entry.category, entry.localKey || entry.id, null, false, entry.id);
            })}>Retirar copia</button>}
        </div>)}
      <div className="account-management__actions">
        <button className="button button--quiet" type="button" disabled={busy || !online} onClick={() => void run(async () => {
          const { openSyncEmulatorRemote } = await import('../services/auth/firebaseAuth');
          setRemoteCount(await (await openSyncEmulatorRemote(uid)).count());
        })}>Consultar copia remota</button>
        <button className="button button--quiet account-management__danger" type="button" disabled={busy || !online}
          onClick={() => {
            if (!window.confirm('¿Eliminar la copia remota y detener la sincronización de esta cuenta?')) return;
            armed.current = false;
            void run(async () => {
              const { openSyncEmulatorRemote } = await import('../services/auth/firebaseAuth');
              await purgeSync(uid, await openSyncEmulatorRemote(uid), () => active.current);
              setRemoteCount(0);
              setMessage('Copia remota eliminada. Se conservaron los datos del dispositivo.');
            });
          }}><Trash2 aria-hidden="true" /> Eliminar copia remota</button>
      </div>
      {remoteCount !== null && <p>{remoteCount} documentos remotos, incluidas marcas de borrado.</p>}
    </section>
    {(message || failed) && <p className="inline-notice" role={failed ? 'alert' : 'status'}>{message || 'No se pudo leer la cola local.'}</p>}
  </>;
}
