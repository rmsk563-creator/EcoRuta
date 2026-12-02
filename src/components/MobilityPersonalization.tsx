import { Bike, CloudSun, Compass, MapPin, Target, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useOptionalEcoRutaData } from '../state/DataContext';
import { useAuth } from '../state/AuthContext';
import { useMobilityProfile } from '../hooks/useMobilityProfile';
import { buildMobilityRecommendations } from '../data/mobilityRecommendations';
import { defaultMobilityProfile, dismissRecommendation, mobilityInterests, mobilitySources, parseMobilityProfile, recordMobilityShortcut, type MobilityProfile, type MobilityShortcut } from '../data/personalization';
import { useSavedPlaces } from '../data/savedPlaces';
import { forecastCacheChanged, readLatestForecast } from '../weather/WeatherPanel';
import './mobilityPersonalization.css';

const shortcuts: Record<string,MobilityShortcut> = {'/':'map','/impact':'impact','/explore':'explore','/favorites':'favorites'};
const icons = { goal:Target, explore:Compass, weather:CloudSun, map:MapPin };

function toggleItem<T>(current: T[], item: T, checked: boolean) {
  return checked ? [...new Set([...current,item])] : current.filter(value => value !== item);
}

export function MobilitySettings() {
  const { user } = useAuth();
  return <MobilitySettingsAccount key={user?.uid ?? ''} uid={user?.uid}/>;
}

function MobilitySettingsAccount({ uid }: { uid?: string }) {
  const { profile, save, ready, error } = useMobilityProfile(uid);
  const [draft,setDraft] = useState<MobilityProfile>();
  const [notice,setNotice] = useState('');
  const [busy,setBusy] = useState(false);
  const [confirm,setConfirm] = useState<'reset' | 'delete'>();
  const lock = useRef(false);
  const form = draft ?? profile;
  const edit = (change: Partial<MobilityProfile>) => setDraft(current => ({...current ?? profile,...change}));
  async function persist(next: MobilityProfile | undefined, message: string) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);setNotice('');
    try {
      await save(next);
      setDraft(undefined);
      setConfirm(undefined);
      setNotice(message);
    } catch { setNotice('No se pudieron guardar los cambios.'); }
    finally { lock.current = false; setBusy(false); }
  }
  return <section id="personalization" className="settings-card mobility-settings" aria-labelledby="mobility-personalization-title">
    <header><Bike aria-hidden="true"/><h2 id="mobility-personalization-title">Personalización de Eco IA</h2></header>
    {!uid ? <p>Inicia sesión para guardar un perfil local asociado a tu cuenta.</p> : !ready
      ? <p role="status">{error || 'Cargando perfil local…'}</p> : <>
      <form onSubmit={event => {
        event.preventDefault();
        const next = parseMobilityProfile(form.sources.includes('usage') ? form : {...form,used:undefined});
        if (next) void persist(next,'Preferencias guardadas.');
        else setNotice('Revisa la distancia y el tiempo elegidos.');
      }}>
        <fieldset disabled={busy}>
          <legend>Perfil de movilidad</legend>
          <label className="mobility-toggle"><input type="checkbox" checked={form.enabled}
            onChange={event => edit({enabled:event.target.checked})}/> Personalizar recomendaciones</label>
          <div className="mobility-inputs">
            <label>Modalidad <select value={form.mode} onChange={event=>edit({mode:event.target.value as MobilityProfile['mode']})}>
              <option value="both">Ambas</option><option value="walk">Caminar</option><option value="bicycle">Bicicleta</option>
            </select></label>
            <label>Distancia habitual (km) <input type="number" min="0" max="100" step=".1" value={form.distanceKm || ''}
              placeholder="Sin preferencia" onChange={event=>edit({distanceKm:Number(event.target.value)})}/></label>
            <label>Tiempo disponible (min) <input type="number" min="0" max="480" value={form.minutes || ''}
              placeholder="Sin preferencia" onChange={event=>edit({minutes:Number(event.target.value)})}/></label>
            <label>Intensidad <select value={form.intensity} onChange={event=>edit({intensity:event.target.value as MobilityProfile['intensity']})}>
              <option value="">Sin preferencia</option><option value="suave">Suave</option><option value="moderada">Moderada</option><option value="alta">Alta</option>
            </select></label>
            <label>Priorizar <select value={form.style} onChange={event=>edit({style:event.target.value as MobilityProfile['style']})}>
              <option value="variety">Accesos rápidos</option><option value="progress">Metas y progreso</option><option value="nearby">Descubrir lugares</option>
            </select></label>
          </div>
        </fieldset>
        <fieldset disabled={busy}><legend>Intereses</legend>
          <div className="mobility-options">{(Object.keys(mobilityInterests) as MobilityProfile['interests']).map(item =>
            <label key={item} className="mobility-toggle"><input type="checkbox" checked={form.interests.includes(item)}
              onChange={event=>edit({interests:toggleItem(form.interests,item,event.target.checked)})}/>{mobilityInterests[item]}</label>)}</div>
        </fieldset>
        <fieldset disabled={busy}><legend>Fuentes locales permitidas</legend>
          <div className="mobility-options">{(Object.keys(mobilitySources) as MobilityProfile['sources']).map(item =>
            <label key={item} className="mobility-toggle"><input type="checkbox" checked={form.sources.includes(item)}
              onChange={event=>edit({sources:toggleItem(form.sources,item,event.target.checked)})}/>{mobilitySources[item]}</label>)}</div>
          <p>Las fuentes se conservan en el dispositivo. Los recorridos, metas y lugares existentes son datos locales compartidos por las funciones de la app. Tu perfil y descartes pertenecen solo a tu cuenta.</p>
        </fieldset>
        <button type="submit" className="button button--primary" disabled={busy || !draft}>Guardar preferencias</button>
      </form>
      <div className="mobility-actions">
        <button type="button" className="button button--quiet" disabled={busy || !profile.dismissed.length && !profile.used?.length} onClick={()=>setConfirm('reset')}>Restablecer recomendaciones</button>
        <button type="button" className="button button--quiet" disabled={busy || profile === defaultMobilityProfile} onClick={()=>setConfirm('delete')}>Eliminar perfil local</button>
      </div>
      {confirm && <div role="group" aria-label="Confirmar cambio" className="mobility-confirm">
        <p>{confirm === 'delete' ? 'Se eliminarán tus preferencias y descartes. Tus recorridos, metas y favoritos se conservarán.' : 'Volverán a mostrarse las sugerencias descartadas y se borrarán los accesos recientes.'}</p>
        <div className="mobility-actions">
          <button type="button" className="button button--primary" disabled={busy} onClick={()=>void persist(confirm==='delete' ? undefined : {...profile,dismissed:[],used:undefined},confirm==='delete' ? 'Perfil eliminado.' : 'Recomendaciones restablecidas.')}>Confirmar</button>
          <button type="button" className="button button--quiet" disabled={busy} onClick={()=>setConfirm(undefined)}>Cancelar</button>
        </div>
      </div>}
    </>}
    {notice && <p role="status">{notice}</p>}
  </section>;
}

export function MobilityRecommendations({ uid }: { uid: string }) {
  const { profile, save, ready } = useMobilityProfile(uid);
  return ready && profile.enabled ? <RecommendationCards profile={profile} save={save}/> : null;
}

function RecommendationCards({ profile, save }: { profile: MobilityProfile; save: (next: MobilityProfile) => Promise<void> }) {
  const data = useOptionalEcoRutaData();
  const saved = useSavedPlaces(profile.sources.includes('places'));
  const [forecast,setForecast] = useState(() => profile.sources.includes('weather') ? readLatestForecast() : undefined);
  const [clock,setClock] = useState(Date.now);
  const [show,setShow] = useState(false);
  const [notice,setNotice] = useState('');
  const lock = useRef(false);
  const usesWeather = profile.sources.includes('weather');
  useEffect(() => {
    if (!usesWeather) return;
    const refresh = () => { setForecast(readLatestForecast()); setClock(Date.now()); };
    refresh();
    const timer = window.setInterval(refresh,60_000);
    window.addEventListener(forecastCacheChanged,refresh);
    return () => { window.clearInterval(timer); window.removeEventListener(forecastCacheChanged,refresh); };
  },[usesWeather]);
  const cards = useMemo(() => data?.ready ? buildMobilityRecommendations(profile, {
    trips:data.trips, goals:data.goals, favorites:data.favorites, achievements:data.achievements, collections:saved.collections.length,
    forecast:usesWeather ? forecast : undefined,
  }, new Date(clock)) : [], [profile,data?.ready,data?.trips,data?.goals,data?.favorites,data?.achievements,saved.collections.length,usesWeather,forecast,clock]);
  async function dismiss(id: string) {
    if (lock.current) return;
    lock.current = true;
    try { await save(dismissRecommendation(profile,id)); setNotice('Sugerencia descartada.'); }
    catch { setNotice('No se pudo descartar la sugerencia.'); }
    finally { lock.current = false; }
  }
  function remember(target: string) {
    const shortcut = shortcuts[target];
    if (!shortcut || lock.current || profile.used?.[0] === shortcut) return;
    const next = recordMobilityShortcut(profile,shortcut);
    if (next === profile) return;
    void save(next).catch(() => undefined);
  }
  return <section className="mobility-recommendations" aria-labelledby="mobility-coach-title">
    <header><h3 id="mobility-coach-title">Entrenador Eco</h3><Link to="/profile/settings#personalization">Preferencias</Link></header>
    {!cards.length && <p>Sin sugerencias visibles. Puedes restablecerlas en Preferencias.</p>}
    <div className="mobility-card-grid">{(show ? cards : cards.slice(0,4)).map(card => {
      const Icon = icons[card.icon];
      return <article key={card.id} className="mobility-card">
        <Icon size={18} aria-hidden="true"/>
        <div><h4>{card.title}</h4><p>{card.detail}</p>{card.progress !== undefined &&
          <progress max={100} value={card.progress} aria-label={`Progreso de ${card.title}`}/>}</div>
        <button type="button" className="icon-button" aria-label={`Descartar: ${card.title}`} onClick={()=>void dismiss(card.id)}><X size={16} aria-hidden="true"/></button>
        <Link className="button button--quiet button--small" to={card.target} state={card.state} onClick={()=>remember(card.target)}>{
          card.target === '/impact' ? 'Ver Impacto' : card.target === '/explore' ? 'Abrir Explorar' : card.target === '/favorites' ? 'Abrir colecciones' : 'Abrir Mapa'
        }</Link>
      </article>;
    })}</div>
    {cards.length > 4 && <button type="button" className="button button--quiet" aria-expanded={show} onClick={()=>setShow(!show)}>{show ? 'Ver menos' : 'Ver todas las sugerencias'}</button>}
    {notice && <p role="status">{notice}</p>}
  </section>;
}
