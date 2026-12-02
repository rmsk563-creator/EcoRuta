import type { EcoAction } from './actions';

const links = {
  impact: { label: 'Impacto', to: '/impact' },
  achievements: { label: 'Logros', to: '/impact/achievements' },
  activity: { label: 'Actividad', to: '/activity' },
  settings: { label: 'Ajustes', to: '/profile/settings' },
  personalization: { label: 'Personalización', to: '/profile/settings#personalization' },
  explore: { label: 'Explorar', to: '/explore' },
  map: { label: 'Mapa', to: '/' },
} as const;
export type LocalShortcut = { kind: 'shortcut'; label: string; to: string };
const destinations: Record<string, keyof typeof links> = {
  impacto:'impact', logros:'achievements', actividad:'activity', ajustes:'settings',
  preferencias:'settings', personalizacion:'personalization', explorar:'explore', mapa:'map',
};

export function resolveLocalCommand(message: string): EcoAction | LocalShortcut | undefined {
  const text = message.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
    .trim().replace(/^[¿¡]+|[?.!]+$/g,'').replace(/\s+/g,' ');
  const goal = /^(?:muestra|muestrame|consulta|ver) mis metas (semanales|mensuales|anuales)$/.exec(text)?.[1];
  if (goal) return {kind:'goals',period:goal === 'semanales' ? 'week' : goal === 'mensuales' ? 'month' : 'year'};
  if (/^(?:ver|muestra|muestrame|consulta) (?:mi racha|mis logros)$/.test(text)) return {kind:'shortcut',...links.achievements};
  const section = /^(?:abre|abreme|abrir) (?:la pantalla de |el |la |mis )?([a-z]+)$/.exec(text)?.[1];
  if (!section) return;
  if (section === 'favoritos' || section === 'colecciones') {
    return {kind:'screen',screen:section === 'favoritos' ? 'favorites' : 'collections'};
  }
  if (!Object.hasOwn(destinations,section)) return;
  return {kind:'shortcut',...links[destinations[section]]};
}
