import { useCallback, useEffect, useRef, useState } from 'react';
import type { PluginListenerHandle } from '@capacitor/core';
import { appendDictation, defaultVoicePreferences, dictation, readVoicePreferences, reading, voiceOptions, type VoiceOptions } from './ecoVoice';

export function useVoiceCapabilities() {
  const [options, setOptions] = useState<VoiceOptions>({ locales: [], voices: [] });
  const [settings, setSettings] = useState(defaultVoicePreferences);
  useEffect(() => {
    let active = true;
    const loadVoices = () => void voiceOptions().then((value) => { if (active) setOptions(value); }).catch(() => undefined);
    loadVoices();
    void readVoicePreferences().then((value) => { if (active) setSettings(value); }).catch(() => undefined);
    window.speechSynthesis?.addEventListener?.('voiceschanged', loadVoices);
    return () => { active = false; window.speechSynthesis?.removeEventListener?.('voiceschanged', loadVoices); };
  }, []);
  return { options, settings, setSettings };
}

export function useEcoVoice(setInput: (update: (input: string) => string) => void, showNotice: (text: string) => void) {
  const { options, settings } = useVoiceCapabilities();
  const canDictate = settings.enabled && options.locales.length > 0;
  const canRead = settings.enabled && options.voices.length > 0;
  const capture = useRef<string | undefined>(undefined);
  const output = useRef<{ id: string; message: string } | undefined>(undefined);
  const [state, setState] = useState<'permission' | 'listening' | 'processing'>();
  const [partial, setPartial] = useState('');
  const [level, setLevel] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [playback, setPlayback] = useState<{ message: string; paused: boolean }>();
  const [listeningReady, setListeningReady] = useState(false);

  const stop = useCallback(() => {
    const id = capture.current;
    capture.current = undefined;
    if (id) void dictation.cancel(id).catch(() => undefined);
    setState(undefined);
    setPartial('');
    setLevel(0);
    const reply = output.current;
    output.current = undefined;
    if (reply) void reading.control(reply.id, 'stop').catch(() => undefined);
    setPlayback(undefined);
  }, []);

  useEffect(() => {
    let active = true;
    const handles: PluginListenerHandle[] = [];
    const attach = (handle?: PluginListenerHandle) => {
      if (!handle) return;
      if (active) handles.push(handle);
      else void handle.remove();
    };
    void dictation.listen((event) => {
      if (!active || capture.current !== event.id) return;
      switch (event.state) {
        case 'listening': setState('listening'); break;
        case 'processing': setState('processing'); setLevel(0); break;
        case 'level': setLevel(event.level ?? 0); break;
        case 'partial': setPartial(event.text ?? ''); break;
        default:
          capture.current = undefined;
          setState(undefined);
          setPartial('');
          setLevel(0);
          if (event.state === 'finished' && event.text) setInput((input) => appendDictation(input, event.text ?? ''));
          if (event.state === 'denied') showNotice('Permiso de voz denegado. Puedes escribir o revisarlo en Ajustes de iOS.');
          if (event.state === 'failed') showNotice('No se pudo transcribir en este dispositivo. Puedes escribir tu mensaje.');
      }
    }).then((handle) => { attach(handle); if (active) setListeningReady(Boolean(handle)); }).catch(() => undefined);
    void reading.listen((event) => {
      if (!active || output.current?.id !== event.id) return;
      if (event.state === 'stopped') { output.current = undefined; setPlayback(undefined); }
      else setPlayback({ message: output.current.message, paused: event.state === 'paused' });
    }).then(attach).catch(() => undefined);
    const visibility = () => { if (document.hidden) stop(); };
    document.addEventListener('visibilitychange', visibility);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', visibility);
      stop();
      handles.forEach((handle) => void handle.remove());
    };
  }, [setInput, showNotice, stop]);

  useEffect(() => {
    if (state !== 'listening') return;
    const start = performance.now();
    const timer = window.setInterval(() => setSeconds(Math.floor((performance.now() - start) / 1000)), 250);
    return () => window.clearInterval(timer);
  }, [state]);

  async function start() {
    if (!canDictate || !listeningReady || capture.current) return;
    stop();
    const id = crypto.randomUUID();
    capture.current = id;
    setSeconds(0);
    setState('permission');
    const locale = options.locales.includes(settings.locale) ? settings.locale : options.locales[0];
    try { await dictation.start(id, locale); }
    catch {
      if (capture.current !== id) return;
      stop();
      showNotice('Dictado local no disponible. Puedes escribir tu mensaje.');
    }
  }

  async function play(message: string, text: string) {
    if (!canRead || capture.current || document.hidden) return;
    stop();
    const id = crypto.randomUUID();
    output.current = { id, message };
    setPlayback({ message, paused: false });
    try { await reading.play(id, text, settings); }
    catch {
      if (output.current?.id !== id) return;
      output.current = undefined;
      setPlayback(undefined);
      showNotice('No se pudo iniciar la lectura en español.');
    }
  }

  return {
    canDictate: canDictate && listeningReady, canRead, automatic: settings.automatic,
    state, partial, level, seconds, playback, start, stop, play,
    finish: () => { if (capture.current) void dictation.finish(capture.current).catch(stop); },
    pauseOrResume: () => {
      if (output.current) void reading.control(output.current.id, playback?.paused ? 'resume' : 'pause').catch(stop);
    },
  };
}
