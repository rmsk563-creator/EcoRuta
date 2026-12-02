import { Preferences } from '@capacitor/preferences';
import { afterEach, expect, it, vi } from 'vitest';
import { appendDictation, defaultVoicePreferences, readVoicePreferences, saveVoicePreferences, voiceOptions } from './ecoVoice';

afterEach(async () => {
  await Preferences.remove({ key: 'ecoruta.eco-ai.voice.v1' });
  vi.unstubAllGlobals();
});

it('persists language and reading preferences and defaults to manual playback', async () => {
  expect((await readVoicePreferences()).automatic).toBe(false);
  const settings = { ...defaultVoicePreferences, voice: 'es', locale: 'es-MX', speed: 1.15, automatic: true };
  await saveVoicePreferences(settings);
  expect(await readVoicePreferences()).toEqual(settings);
});

it('exposes only Spanish local voices in browsers, without server dictation', async () => {
  vi.stubGlobal('speechSynthesis', { getVoices: () => [
    { voiceURI: 'local', lang: 'es-PE', name: 'Español', localService: true },
    { voiceURI: 'remote', lang: 'es-MX', name: 'Remota', localService: false },
    { voiceURI: 'english', lang: 'en-US', name: 'English', localService: true },
  ] });
  expect(await voiceOptions()).toEqual({ locales: [], voices: [{ id: 'local', language: 'es-PE', name: 'Español' }] });
});

it('keeps dictated text in the same maximum draft size as typed text', () => {
  expect(appendDictation('a'.repeat(798), 'Parque')).toHaveLength(800);
});
