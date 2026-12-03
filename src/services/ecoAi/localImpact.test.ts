import { expect, it } from 'vitest';
import { resolveLocalImpact } from './localImpact';
import { recentContext } from './context';

const diagnostic = 'Muestra mi distancia recorrida esta semana utilizando mis estadísticas personales.';

it.each([
  [diagnostic, 'week'],
  ['¿Cuál es mi impacto de esta semana?', 'week'],
  ['¿Cuántos kilómetros he caminado esta semana?', 'week'],
  ['Muestra mi actividad mensual', 'month'],
  ['Consulta mis estadísticas personales de este año', 'year'],
])('routes %s to local activity', (message, period) => {
  expect(resolveLocalImpact(message)).toEqual({ kind: 'impact', period });
});

it.each([
  'Abre el informe mensual de mi actividad',
  'Muestra la pantalla de mis estadísticas de este mes',
  'Exporta en PDF mi actividad mensual',
  'Busca parques esta semana',
  '¿Qué impacto tiene caminar esta semana?',
  '¿Cómo calcula EcoRuta el impacto semanal?',
  'Muestra mi actividad de la semana pasada',
  'Compara mi actividad de la semana y el mes',
  'Prepara una meta semanal de 12 kilómetros',
])('does not convert %s into the current activity summary', (message) => {
  expect(resolveLocalImpact(message)).toBeUndefined();
});

it('omits private local turns and recognized older queries from outgoing conversation context', () => {
  expect(recentContext([
    {role:'user', content:'Busca parques'},
    {role:'user', content:diagnostic},
    {role:'assistant', content:'Respuesta local', localOnly:true},
    {role:'user', content:'Clima en Barranco'},
  ])).toEqual([{role:'user', content:'Busca parques'}, {role:'user', content:'Clima en Barranco'}]);
});
