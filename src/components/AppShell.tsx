import { CircleHelp, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { AppNavigation } from './AppNavigation';
import { Brand } from './Brand';
import { SplashScreen } from './SplashScreen';
import { useAuth } from '../state/AuthContext';
import '../pages/rubric.css';
import './impactGoals.css';
import './achievements.css';

export function AppShell() {
  const { user } = useAuth();
  const location = useLocation();
  const mapIsActive = location.pathname === '/';
  const ecoAiIsActive = location.pathname === '/eco-ai';
  const [goalsReached, setGoalsReached] = useState(0);
  const [achievement, setAchievement] = useState<{ names: string[]; xp: number }>();
  useEffect(() => {
    let timer = 0;
    const celebrate = (event: Event) => {
      window.clearTimeout(timer);
      setAchievement(undefined);
      setGoalsReached((event as CustomEvent<number>).detail);
      timer = window.setTimeout(() => setGoalsReached(0), 3200);
    };
    const celebrateAchievement = (event: Event) => {
      window.clearTimeout(timer);
      setGoalsReached(0);
      setAchievement((event as CustomEvent<{ names: string[]; xp: number }>).detail);
      timer = window.setTimeout(() => setAchievement(undefined), 6000);
    };
    window.addEventListener('ecoruta:goal-reached', celebrate);
    window.addEventListener('ecoruta:achievement-reached', celebrateAchievement);
    return () => {
      window.removeEventListener('ecoruta:goal-reached', celebrate);
      window.removeEventListener('ecoruta:achievement-reached', celebrateAchievement);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div className="app-shell">
      <SplashScreen />
      {achievement && <div className="goal-celebration achievement-announcement">
        <span role="status"><strong>{achievement.names.join(' · ')}</strong> · +{achievement.xp} XP</span>
        <button type="button" className="button button--quiet" onClick={() => setAchievement(undefined)}>Cerrar</button>
      </div>}
      {goalsReached > 0 && <div className="goal-celebration" role="status">
        {goalsReached === 1 ? '¡Alcanzaste una de tus metas!' : `¡Alcanzaste ${goalsReached} metas!`}
      </div>}
      <a className="skip-link" href="#main-content">
        Saltar al contenido
      </a>

      <aside className="sidebar">
        <div className="sidebar__brand">
          <Brand />
        </div>
        <AppNavigation />
        <div className="sidebar__footer">
          <NavLink to="/help">Ayuda</NavLink>
          <p>Privacidad local</p>
          <span>Tu actividad permanece en el dispositivo</span>
        </div>
      </aside>

      <div className={`app-frame${mapIsActive ? ' app-frame--map' : ''}${ecoAiIsActive ? ' app-frame--eco-ai' : ''}`}>
        <header className={`topbar${mapIsActive ? ' topbar--map' : ''}`}>
          <Brand />
          <div className="rubric-quick">
          {!mapIsActive && <NavLink className="button button--quiet button--small" to="/help" aria-label="Ayuda"><CircleHelp aria-hidden="true" /></NavLink>}
          <NavLink className="profile-trigger" to="/profile" aria-label="Abrir perfil">
            <span aria-hidden="true">{user?.displayName?.trim().charAt(0).toLocaleUpperCase('es') || <UserRound />}</span>
          </NavLink>
          </div>
        </header>

        <main id="main-content" className={`main-content${mapIsActive ? ' main-content--map' : ''}${ecoAiIsActive ? ' main-content--eco-ai' : ''}`} tabIndex={-1}>
          <Outlet />
        </main>

        <AppNavigation mobile />
      </div>
    </div>
  );
}
