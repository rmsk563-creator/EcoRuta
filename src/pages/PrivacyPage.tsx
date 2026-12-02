import { ArrowLeft, Download, ShieldCheck, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { emptyChatStore, type ChatStore } from '../data/ecoChats';
import { includeSavedPlaces } from '../data/placeBackup';
import { cleanDeletedAccount, pendingAccountCleanup, readAccountAvatar, retryDeletedAccountCleanup } from '../services/auth/accountLocal';
import { getAuthErrorMessage } from '../services/auth/errors';
import { exportPersonalAccountData } from '../services/platform/dataTransfer';
import { useAuth } from '../state/AuthContext';
import { useEcoRutaData } from '../state/DataContext';
import { usePreferences } from '../state/PreferencesContext';
import './accountManagement.css';

export function PrivacyPage() {
  const auth = useAuth();
  const user = auth.user;
  const uid = user?.uid;
  const data = useEcoRutaData();
  const { preferences } = usePreferences();
  const [chat, setChat] = useState<{ uid: string; value: ChatStore }>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>();
  const [showDeletion, setShowDeletion] = useState(false);
  const [includeDevice, setIncludeDevice] = useState(false);
  const [includePrivate, setIncludePrivate] = useState(false);
  const [cleanupPending, setCleanupPending] = useState(false);
  const lock = useRef(false);
  const uncleanedAccount = useRef<string | null>(null);
  const currentAccount = useRef(uid);
  currentAccount.current = uid;
  const chatState = chat?.uid === uid ? chat?.value : undefined;

  useEffect(() => {
    let active = true;
    void pendingAccountCleanup().then((items) => { if (active) setCleanupPending(items.length > 0); }).catch(() => undefined);
    return () => { active = false; };
  }, [uid]);

  useEffect(() => {
    if (!uid || !data.ready) return;
    let active = true;
    void data.readChats(uid).then((value) => {
      if (active) setChat({ uid, value: value ?? emptyChatStore });
    }).catch(() => {
      if (active) setNotice({ text: 'No se pudieron leer tus preferencias de Eco IA.', error: true });
    });
    return () => { active = false; };
  }, [uid, data.ready, data.readChats]);

  useEffect(() => {
    setShowDeletion(false);
    setIncludePrivate(false);
  }, [uid]);

  async function run(task: () => Promise<string>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setNotice(undefined);
    try { setNotice({ text: await task() }); }
    catch (error) {
      setNotice({ text: error instanceof Error && !('code' in error) ? error.message : getAuthErrorMessage(error), error: true });
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function saveChatPreference(choice: 'context' | 'keepHistory', enabled: boolean) {
    if (!uid || !chatState || lock.current) return;
    if (choice === 'keepHistory' && !enabled && chatState.threads.length
        && !window.confirm('¿Desactivar y borrar el historial local de conversaciones de esta cuenta?')) return;
    void run(async () => {
      const next = { ...chatState, [choice]: enabled, threads: choice === 'keepHistory' && !enabled ? [] : chatState.threads };
      await data.writeChats(uid, next);
      if (currentAccount.current === uid) setChat({ uid, value: next });
      return 'Preferencia guardada.';
    });
  }

  function exportData() {
    if (!auth.ready || (!user && !includeDevice)) return;
    void run(async () => {
      const account = user ? { uid: user.uid, email: user.email, displayName: user.displayName, emailVerified: user.emailVerified } : undefined;
      const privateData = uid && includePrivate ? {
        avatar: await readAccountAvatar(uid),
        ecoAi: await data.readChats(uid),
        mobility: await data.readMobility(uid),
      } : undefined;
      const device = includeDevice ? {
        preferences,
        activity: await includeSavedPlaces(await data.exportData(), {
          activity: true, collections: true, frequent: true, recent: true, goals: true, achievements: true,
        }),
      } : undefined;
      if (currentAccount.current !== uid) throw { code: 'auth/account-changed' };
      await exportPersonalAccountData({ format: 'ecoruta-personal-v1', exportedAt: new Date().toISOString(), account, privateData, device });
      return 'Se abrió la opción para guardar o compartir el archivo.';
    });
  }

  function deleteAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!uid || !data.ready || lock.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    if (fields.get('confirmation') !== 'ELIMINAR') {
      setNotice({ text: 'Escribe ELIMINAR para confirmar.', error: true });
      return;
    }
    const password = String(fields.get('password') ?? '');
    form.reset();
    void run(async () => {
      await auth.manageAccount(uid, { kind: 'delete', password });
      setShowDeletion(false);
      try {
        await cleanDeletedAccount(data, uid);
        return 'Cuenta eliminada de Firebase. Se retiraron el avatar, las conversaciones y el perfil de movilidad de esa cuenta en este dispositivo.';
      } catch {
        uncleanedAccount.current = uid;
        setCleanupPending(true);
        return 'Firebase confirmó la eliminación de la cuenta. La limpieza de datos de esa cuenta en este dispositivo quedó incompleta.';
      }
    });
  }

  return <div className="page account-management">
    <header className="account-management__header">
      <Link className="button button--quiet" to="/profile"><ArrowLeft aria-hidden="true" /> Perfil</Link>
      <h1>Privacidad y datos</h1>
    </header>
    <section className="account-management__card" aria-labelledby="privacy-storage-title">
      <h2 id="privacy-storage-title">Dónde están tus datos</h2>
      <p><a href={`${import.meta.env.BASE_URL}privacidad.html`}>Política de privacidad de EcoRuta</a></p>
      <dl>
        <dt>Dispositivo</dt><dd>Favoritos, recorridos, estadísticas, metas y preferencias son locales y pueden verse desde otras cuentas en esta instalación. El avatar, las conversaciones y el perfil de movilidad se separan por cuenta.</dd>
        <dt>Firebase Authentication</dt><dd>Gestiona el nombre, el correo, su verificación y la sesión. EcoRuta no guarda tu contraseña. La actividad todavía no se sincroniza.</dd>
        <dt>Mapas y Eco IA</dt><dd>Geoapify recibe las consultas necesarias para mapas y rutas. Eco IA recibe el mensaje que envías y los turnos recientes si habilitas contexto.</dd>
      </dl>
      <Link to="/profile/sync">Sincronización en la nube</Link>
      <Link to="/profile/settings#privacy"><ShieldCheck aria-hidden="true" /> Registro de recorridos y opciones de almacenamiento</Link>
    </section>
    {user && <section className="account-management__card" aria-labelledby="privacy-ai-title">
      <h2 id="privacy-ai-title">Preferencias de Eco IA</h2>
      <label className="account-option"><input type="checkbox" checked={chatState?.keepHistory ?? false} disabled={busy || !chatState}
        onChange={(event) => saveChatPreference('keepHistory', event.target.checked)} /> Guardar conversaciones en este dispositivo</label>
      <label className="account-option"><input type="checkbox" checked={chatState?.context ?? false} disabled={busy || !chatState}
        onChange={(event) => saveChatPreference('context', event.target.checked)} /> Enviar contexto reciente a Eco IA</label>
    </section>}
    <section className="account-management__card" aria-labelledby="privacy-export-title">
      <h2 id="privacy-export-title">Exportar datos personales</h2>
      <p>El JSON puede contener datos sensibles. Guárdalo en un lugar seguro.</p>
      {user && <label className="account-option"><input type="checkbox" disabled={busy || !data.ready} checked={includePrivate} onChange={(event) => setIncludePrivate(event.target.checked)} />
        Incluir foto, conversaciones guardadas y perfil de movilidad de mi cuenta</label>}
      <label className="account-option"><input type="checkbox" disabled={busy || !data.ready} checked={includeDevice} onChange={(event) => setIncludeDevice(event.target.checked)} />
        Incluir actividad y preferencias compartidas de este dispositivo</label>
      <div className="account-management__actions">
        <button className="button button--primary" type="button" disabled={busy || !auth.ready || (!user && !includeDevice)} onClick={exportData}><Download aria-hidden="true" /> Exportar datos personales</button>
        <Link to="/profile/settings#transfer">Copia e importación de actividad</Link>
      </div>
    </section>
    {user && <section className="account-management__card" aria-labelledby="privacy-delete-title">
      <h2 id="privacy-delete-title">Eliminar cuenta</h2>
      <p>Se elimina el acceso de Firebase y se retira el avatar, las conversaciones guardadas y el perfil de movilidad de esta cuenta en este dispositivo. Los recorridos, favoritos y preferencias compartidas se conservan. Las copias exportadas y los correos enviados siguen en sus ubicaciones.</p>
      {!showDeletion ? <div className="account-management__actions">
        <button className="button button--quiet account-management__danger" type="button" disabled={busy || !data.ready} onClick={() => setShowDeletion(true)}><Trash2 aria-hidden="true" /> Eliminar mi cuenta</button>
      </div> :
        <form key={user.uid} className="account-management__form" onSubmit={deleteAccount}>
          <label>Escribe ELIMINAR para confirmar<input name="confirmation" required autoComplete="off" disabled={busy} /></label>
          <label>Contraseña actual<input type="password" name="password" required autoComplete="current-password" disabled={busy} /></label>
          <div className="account-management__actions">
            <button className="button button--quiet" type="button" disabled={busy} onClick={() => setShowDeletion(false)}>Cancelar</button>
            <button className="button button--quiet account-management__danger" disabled={busy}>Confirmar eliminación</button>
          </div>
        </form>}
    </section>}
    {cleanupPending && <button className="button button--quiet" type="button" disabled={busy || !data.ready} onClick={() => void run(async () => {
      if (uncleanedAccount.current) {
        await cleanDeletedAccount(data, uncleanedAccount.current);
        uncleanedAccount.current = null;
      }
      await retryDeletedAccountCleanup(data);
      setCleanupPending(false);
      return 'Limpieza local completada.';
    })}>Reintentar limpieza local de cuentas eliminadas</button>}
    {busy && <p role="status">Procesando…</p>}
    {notice && <p className="inline-notice" role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}
  </div>;
}
