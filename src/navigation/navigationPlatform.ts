import { Capacitor, registerPlugin } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { stopWebAssistantReading } from '../services/voice/ecoVoice';
import type { VoiceOutput } from './guidance';

const native = Capacitor.getPlatform() === 'ios';
const bridge = registerPlugin<{
  speak(options: { text: string }): Promise<void>;
  stop(): Promise<void>;
  keepAwake(options: { enabled: boolean }): Promise<void>;
  feedback(): Promise<void>;
}>('EcoNavigation');

export const supportsVoice = native || typeof window.speechSynthesis !== 'undefined';
export const supportsAwake = native || Boolean(navigator.wakeLock);

export const navigationVoice: VoiceOutput = {
  async speak(text) {
    if (native) return bridge.speak({ text });
    if (!supportsVoice) return;
    stopWebAssistantReading();
    const synth = window.speechSynthesis;
    const voice = synth.getVoices().find((item) => item.lang.toLowerCase() === 'es-pe' && item.localService)
      ?? synth.getVoices().find((item) => item.lang.toLowerCase().startsWith('es') && item.localService);
    if (!voice) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    synth.speak(utterance);
  },
  cancel() {
    if (native) void bridge.stop().catch(() => undefined);
    else if (supportsVoice) window.speechSynthesis.cancel();
  },
};

export async function keepNavigationAwake() {
  if (native) {
    await bridge.keepAwake({ enabled: true });
    return () => bridge.keepAwake({ enabled: false });
  }
  const lock = await navigator.wakeLock.request('screen');
  return () => lock.release();
}

export function navigationFeedback() {
  if (native) void bridge.feedback().catch(() => undefined);
}

export type NavigationOption = 'voice' | 'awake';
const key = (name: NavigationOption) => `ecoruta.navigation.option.${name}.v1`;
export async function readNavigationOption(name: NavigationOption) {
  return (await Preferences.get({ key: key(name) })).value === 'true';
}
export async function writeNavigationOption(name: NavigationOption, enabled: boolean) {
  await Preferences.set({ key: key(name), value: String(enabled) });
}
