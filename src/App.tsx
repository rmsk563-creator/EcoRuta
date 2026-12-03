import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { AchievementsPage } from './components/AchievementViews';
import { AccountWelcomePage, RecoverAccountPage, RegisterPage, SignInPage, VerifyEmailPage } from './pages/AccountPages';

const HomePage = lazy(() => import('./pages/HomePage').then(({ HomePage }) => ({ default: HomePage })));
const MobilityQuizPage = lazy(() => import('./pages/MobilityQuizPage'));
const MobilityCalculatorPage = lazy(() => import('./pages/MobilityCalculatorPage').then((module) => ({ default: module.MobilityCalculatorPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((module) => ({ default: module.AboutPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((module) => ({ default: module.ProfilePage })));
const AccountManagementPage = lazy(() => import('./pages/AccountManagementPage').then((module) => ({ default: module.AccountManagementPage })));
const CloudSyncPage = lazy(() => import('./pages/CloudSyncPage').then((module) => ({ default: module.CloudSyncPage })));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage').then((module) => ({ default: module.PrivacyPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((module) => ({ default: module.SettingsPage })));
const MapPage = lazy(() => import('./pages/MapPage').then((module) => ({ default: module.MapPage })));
const ActivityPage = lazy(() => import('./pages/ActivityPage').then((module) => ({ default: module.ActivityPage })));
const FavoritesPage = lazy(() => import('./pages/FavoritesPage').then((module) => ({ default: module.FavoritesPage })));
const HistoryPage = lazy(() => import('./pages/HistoryPage').then((module) => ({ default: module.HistoryPage })));
const ImpactPage = lazy(() => import('./pages/ImpactPage').then((module) => ({ default: module.ImpactPage })));
const ExplorePage = lazy(() => import('./pages/ExplorePage').then((module) => ({ default: module.ExplorePage })));
const EcoAiPage = lazy(() => import('./pages/EcoAiPage').then((module) => ({ default: module.EcoAiPage })));
const ReportsPage = lazy(() => import('./pages/ReportsPage').then((module) => ({ default: module.ReportsPage })));
const StudioPage = lazy(() => import('./pages/ReportsPage').then((module) => ({ default: module.StudioPage })));

const loading = <div className="route-loading" role="status">Preparando la pantalla…</div>;

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={(
          <Suspense fallback={loading}>
            <MapPage />
          </Suspense>
        )} />
        <Route path="home" element={<Suspense fallback={loading}><HomePage /></Suspense>} />
        <Route path="quiz" element={<Suspense fallback={loading}><MobilityQuizPage /></Suspense>} />
        <Route path="map" element={<Navigate to="/" replace />} />
        <Route path="activity" element={<Suspense fallback={loading}><ActivityPage /></Suspense>} />
        <Route path="favorites" element={<Suspense fallback={loading}><FavoritesPage /></Suspense>} />
        <Route path="history" element={<Suspense fallback={loading}><HistoryPage /></Suspense>} />
        <Route path="statistics" element={<Navigate to="/impact" replace />} />
        <Route path="impact" element={<Suspense fallback={loading}><ImpactPage /></Suspense>} />
        <Route path="impact/calculator" element={<Suspense fallback={loading}><MobilityCalculatorPage /></Suspense>} />
        <Route path="impact/reports" element={<Suspense fallback={loading}><ReportsPage /></Suspense>} />
        <Route path="impact/studio" element={<Suspense fallback={loading}><StudioPage /></Suspense>} />
        <Route path="impact/achievements" element={<AchievementsPage />} />
        <Route path="explore" element={<Suspense fallback={loading}><ExplorePage /></Suspense>} />
        <Route path="eco-ai" element={<Suspense fallback={loading}><EcoAiPage /></Suspense>} />
        <Route path="help" element={<Suspense fallback={loading}><AboutPage /></Suspense>} />
        <Route path="about" element={<Suspense fallback={loading}><AboutPage /></Suspense>} />
        <Route path="profile" element={<Suspense fallback={loading}><ProfilePage /></Suspense>} />
        <Route path="profile/account" element={<Suspense fallback={loading}><AccountManagementPage /></Suspense>} />
        <Route path="profile/sync" element={<Suspense fallback={loading}><CloudSyncPage /></Suspense>} />
        <Route path="profile/privacy" element={<Suspense fallback={loading}><PrivacyPage /></Suspense>} />
        <Route path="profile/settings" element={<Suspense fallback={loading}><SettingsPage /></Suspense>} />
        <Route path="settings" element={<Navigate to="/profile/settings" replace />} />
      </Route>
      <Route path="account" element={<AccountWelcomePage />} />
      <Route path="account/sign-in" element={<SignInPage />} />
      <Route path="account/register" element={<RegisterPage />} />
      <Route path="account/recover" element={<RecoverAccountPage />} />
      <Route path="account/verify" element={<VerifyEmailPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
