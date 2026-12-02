import type { EcoAction } from './actions';

/** Recognizes explicit requests for the user's recorded activity, without reading it. */
export function resolveLocalImpact(message: string): EcoAction | undefined {
  const text = message.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const asksForNavigation = /\b(?:abre|abrir|abreme|lleva(?:me)? a|ve a|muestra(?:me)?\s+(?:la\s+)?pantalla)\b/.test(text);
  if (asksForNavigation || /\b(?:informe|pdf|estudio creativo)\b/.test(text)) return;

  const personalMetric = /\b(?:mis estadisticas|estadisticas personales|mi (?:distancia|actividad|historial|impacto)|mis (?:recorridos|viajes|trayectos)|cuanto (?:he )?(?:recorrido|caminado|pedaleado|recorri|camine|pedalee)|cuantos kilometros (?:he )?(?:recorrido|caminado|pedaleado|recorri|camine|pedalee))\b/;
  if (!personalMetric.test(text)) return;
  // The card currently supports current calendar periods only.
  if (/\b(?:pasad[oa]s?|anterior(?:es)?|ultim[oa]s?|ayer|hace\s+\d+|\d{4})\b/.test(text)) return;
  const periods = [
    [/\b(?:semana|semanal)\b/, 'week'],
    [/\b(?:mes|mensual)\b/, 'month'],
    [/\b(?:ano|anual)\b/, 'year'],
  ] as const;
  const matches = periods.filter(([pattern]) => pattern.test(text));
  if (matches.length !== 1) return;
  return { kind: 'impact', period: matches[0]![1] };
}

export const localImpactReply = 'Consulta el resumen de actividad en este dispositivo.';
