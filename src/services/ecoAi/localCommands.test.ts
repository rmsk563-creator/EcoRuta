import { expect, it } from 'vitest';
import { resolveLocalCommand } from './localCommands';
import { recentContext } from './context';

it('keeps goals, rachas and screen shortcuts distinct from commands that need interpretation', () => {
  expect(resolveLocalCommand('Consulta mis metas anuales')).toEqual({kind:'goals',period:'year'});
  expect(resolveLocalCommand('Muestra mi racha')).toMatchObject({kind:'shortcut',to:'/impact/achievements'});
  expect(resolveLocalCommand('Abre mis favoritos')).toEqual({kind:'screen',screen:'favorites'});
  expect(resolveLocalCommand('Compara mis metas y busca parques')).toBeUndefined();
  expect(resolveLocalCommand('Abre un mapa para ir a Barranco')).toBeUndefined();
  expect(recentContext([{role:'user',content:'Muestra mis metas semanales'}])).toEqual([]);
});
