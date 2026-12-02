import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

export type Voice = { id: string; name: string; language: string };
export type VoiceOptions = { locales: string[]; voices: Voice[] };
export type DictationEvent = {
  id: string;
  state: 'listening' | 'partial' | 'level' | 'processing' | 'finished' | 'denied' | 'cancelled' | 'failed';
  text?: string;
  level?: number;
};
type ReadingState = 'playing' | 'paused' | 'stopped';
type ReadingEvent = { id: string; state: ReadingState };
type ReadingAction = 'pause' | 'resume' | 'stop';
export type VoicePreferences = { enabled: boolean; locale: string; voice: string; speed: number; automatic: boolean };

const native = Capacitor.getPlatform() === 'ios';
const bridge = registerPlugin<{
  voiceOptions(): Promise<VoiceOptions>;
  dictate(value: { id: string; locale: string }): Promise<void>;
  finishDictation(value: { id: string }): Promise<void>;
  cancelDictation(value: { id: string }): Promise<void>;
  readReply(value: { id: string; text: string; voice: string; speed: number }): Promise<void>;
  controlReply(value: { id: string; action: ReadingAction }): Promise<void>;
  addListener(event: 'ecoDictation', listener: (value: DictationEvent) => void): Promise<PluginListenerHandle>;
  addListener(event: 'ecoReading', listener: (value: ReadingEvent) => void): Promise<PluginListenerHandle>;
}>('EcoNavigation');

export const defaultVoicePreferences: VoicePreferences = { enabled: true, locale: 'es-PE', voice: '', speed: 1, automatic: false };
const key = 'ecoruta.eco-ai.voice.v1';
export async function readVoicePreferences(): Promise<VoicePreferences> {
  const { value } = await Preferences.get({ key });
  if (!value) return defaultVoicePreferences;
  const saved: Partial<VoicePreferences> = JSON.parse(value) ?? {};
  return {
    enabled: saved.enabled !== false,
    automatic: saved.automatic === true,
    locale: typeof saved.locale === 'string' ? saved.locale : defaultVoicePreferences.locale,
    voice: typeof saved.voice === 'string' ? saved.voice : '',
    speed: typeof saved.speed === 'number' ? Math.max(.75, Math.min(1.25, saved.speed)) : 1,
  };
}
export async function saveVoicePreferences(value: VoicePreferences) {
  await Preferences.set({ key, value: JSON.stringify(value) });
}

function localWebVoices() {
  return window.speechSynthesis?.getVoices().filter((voice) => voice.localService && /^es(?:-|$)/i.test(voice.lang)) ?? [];
}
export async function voiceOptions(): Promise<VoiceOptions> {
  if (native) return bridge.voiceOptions();
  return { locales: [], voices: localWebVoices().map(({ voiceURI, name, lang }) => ({ id: voiceURI, name, language: lang })) };
}
export const dictation = {
  listen: (listener: (event: DictationEvent) => void) => native ? bridge.addListener('ecoDictation', listener) : Promise.resolve(undefined),
  start: (id: string, locale: string) => bridge.dictate({ id, locale }),
  finish: (id: string) => bridge.finishDictation({ id }),
  cancel: (id: string) => bridge.cancelDictation({ id }),
};

const listeners = new Set<(event: ReadingEvent) => void>();
let webReply: string | undefined;
function emitWeb(id: string, state: ReadingState) {
  listeners.forEach((listener) => listener({ id, state }));
}
export const reading = {
  async listen(listener: (event: ReadingEvent) => void): Promise<PluginListenerHandle> {
    if (native) return bridge.addListener('ecoReading', listener);
    listeners.add(listener);
    return { remove: async () => { listeners.delete(listener); } };
  },
  async play(id: string, text: string, settings: VoicePreferences) {
    if (native) return bridge.readReply({ id, text, voice: settings.voice, speed: settings.speed });
    const voices = localWebVoices();
    const voice = voices.find((item) => item.voiceURI === settings.voice) ?? voices.find((item) => item.lang === 'es-PE') ?? voices[0];
    const synth = window.speechSynthesis;
    if (!voice || synth.speaking || synth.pending) throw new Error('Lectura no disponible.');
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = settings.speed;
    const finish = () => {
      if (webReply !== id) return;
      webReply = undefined;
      emitWeb(id, 'stopped');
    };
    utterance.onend = finish;
    utterance.onerror = finish;
    webReply = id;
    synth.speak(utterance);
  },
  async control(id: string, action: ReadingAction) {
    if (native) return bridge.controlReply({ id, action });
    if (id !== webReply) return;
    const synth = window.speechSynthesis;
    if (action === 'pause') { synth.pause(); emitWeb(id, 'paused'); }
    else if (action === 'resume') { synth.resume(); emitWeb(id, 'playing'); }
    else { webReply = undefined; synth.cancel(); emitWeb(id, 'stopped'); }
  },
};

export function stopWebAssistantReading() {
  if (webReply) void reading.control(webReply, 'stop');
}

export function appendDictation(input: string, text: string) {
  const words = text.trim();
  if (!words) return input;
  return (input.trimEnd() + (input.trimEnd() ? ' ' : '') + words).slice(0, 800);
}
