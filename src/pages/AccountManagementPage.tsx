import { ArrowLeft, ImagePlus, KeyRound, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAccountAvatar } from '../hooks/useAccountAvatar';
import { resizeAccountPhoto, writeAccountAvatar } from '../services/auth/accountLocal';
import { getAuthErrorMessage } from '../services/auth/errors';
import type { AccountChange, EcoRutaAuthUser } from '../services/auth/types';
import { useAuth } from '../state/AuthContext';
import './accountManagement.css';

export function AccountManagementPage() {
  const auth = useAuth();
  return <div className="page account-management">
    <header className="account-management__header">
      <Link className="button button--quiet" to="/profile"><ArrowLeft aria-hidden="true" /> Perfil</Link>
      <h1>Cuenta y seguridad</h1>
    </header>
    {!auth.ready ? <p role="status">Comprobando tu sesión…</p> :
      auth.user ? <AccountDetails key={auth.user.uid} user={auth.user} /> :
        <section className="account-management__card"><h2>Accede a tu cuenta</h2>
          {auth.initializationError && <p role="alert">{auth.initializationError}</p>}
          <Link className="button button--primary" to="/account">Acceder</Link>
        </section>}
  </div>;
}

function AccountDetails({ user }: { user: EcoRutaAuthUser }) {
  const auth = useAuth();
  const { avatar, setAvatar } = useAccountAvatar(user.uid);
  const [section, setSection] = useState<'password' | 'email' | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const mounted = useRef<HTMLInputElement>(null);

  async function run(task: () => Promise<string>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage('');
    try { setMessage(await task()); }
    catch (error) { setMessage(error instanceof Error && !('code' in error) ? error.message : getAuthErrorMessage(error)); }
    finally { setBusy(false); lock.current = false; }
  }

  function submit(event: FormEvent<HTMLFormElement>, kind: 'name' | 'password' | 'email') {
    event.preventDefault();
    if (lock.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const password = String(fields.get('password') ?? '');
    const change: AccountChange = kind === 'name' ? { kind, name: String(fields.get('name') ?? '') }
      : kind === 'password' ? { kind, password, nextPassword: String(fields.get('nextPassword') ?? '') }
      : { kind, password, nextEmail: String(fields.get('nextEmail') ?? '') };
    if (kind !== 'name') form.reset();
    void run(async () => {
      await auth.manageAccount(user.uid, change);
      if (kind !== 'name') setSection(null);
      if (kind === 'email') return 'Enviamos un enlace al correo nuevo. El correo actual se mantiene hasta que confirmes el cambio.';
      return kind === 'name' ? 'Nombre actualizado.' : 'Contraseña actualizada.';
    });
  }

  function setPhoto(file?: File) {
    if (!file) return;
    void run(async () => {
      const photo = await resizeAccountPhoto(file);
      await writeAccountAvatar(user.uid, photo);
      setAvatar(photo);
      return 'Foto guardada en este dispositivo.';
    });
  }

  return <>
    <section className="account-management__card" aria-labelledby="account-profile-title">
      <h2 id="account-profile-title">Perfil</h2>
      <div className="account-photo">
        <span className="profile-identity__avatar" aria-hidden="true">{avatar ? <img className="account-avatar-image" src={avatar} alt="" /> : <UserRound />}</span>
        <button className="button button--quiet" type="button" disabled={busy} onClick={() => mounted.current?.click()}><ImagePlus aria-hidden="true" /> Elegir foto</button>
        <input ref={mounted} hidden type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" onChange={(event) => {
          setPhoto(event.currentTarget.files?.[0]);
          event.currentTarget.value = '';
        }} />
        {avatar && <button className="button button--quiet" type="button" disabled={busy} onClick={() => void run(async () => {
          await writeAccountAvatar(user.uid, null);
          setAvatar(null);
          return 'Foto retirada de este dispositivo.';
        })}>Quitar foto</button>}
      </div>
      <form className="account-management__form" onSubmit={(event) => submit(event, 'name')}>
        <label>Nombre<input name="name" defaultValue={user.displayName ?? ''} autoComplete="name" maxLength={60} required disabled={busy} /></label>
        <button className="button button--primary" disabled={busy}>Guardar nombre</button>
      </form>
      <p className="account-email">{user.email}</p>
      <p className="profile-verification"><ShieldCheck aria-hidden="true" /> {user.emailVerified ? 'Correo verificado' : 'Verificación pendiente'}</p>
      {!user.emailVerified && <Link to="/account/verify">Verificar correo</Link>}
    </section>
    <section className="account-management__card" aria-labelledby="account-security-title">
      <h2 id="account-security-title">Seguridad</h2>
      <div className="account-management__actions">
        <button className="button button--quiet" type="button" disabled={busy} aria-expanded={section === 'password'} onClick={() => setSection(section === 'password' ? null : 'password')}><KeyRound aria-hidden="true" /> Cambiar contraseña</button>
        <button className="button button--quiet" type="button" disabled={busy} aria-expanded={section === 'email'} onClick={() => setSection(section === 'email' ? null : 'email')}><Mail aria-hidden="true" /> Cambiar correo</button>
      </div>
      {section && <form key={section} className="account-management__form" onSubmit={(event) => submit(event, section)}>
        <label>Contraseña actual<input name="password" type="password" autoComplete="current-password" required disabled={busy} /></label>
        {section === 'password' ?
          <label>Nueva contraseña<input name="nextPassword" type="password" autoComplete="new-password" minLength={6} required disabled={busy} /></label> :
          <label>Correo nuevo<input name="nextEmail" type="email" autoComplete="email" required disabled={busy} /></label>}
        <button className="button button--primary" disabled={busy}>{section === 'email' ? 'Enviar enlace de confirmación' : 'Actualizar contraseña'}</button>
      </form>}
      <div className="account-management__actions">
        <Link to="/account/recover">Recuperar contraseña</Link>
        <button className="button button--quiet" type="button" disabled={busy} onClick={() => void run(async () => {
          const updated = await auth.refreshUser();
          return updated ? 'Datos de cuenta actualizados.' : 'La sesión terminó. Vuelve a acceder.';
        })}>Actualizar estado del correo</button>
      </div>
    </section>
    {busy && <p role="status">Guardando…</p>}
    {message && <p className="inline-notice" role="status">{message}</p>}
    <Link to="/profile/sync">Sincronización en la nube</Link>
    <Link to="/profile/privacy">Privacidad, exportación y eliminación de cuenta</Link>
  </>;
}
