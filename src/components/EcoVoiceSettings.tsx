import { useRef, useState } from 'react';
import { saveVoicePreferences, type VoicePreferences } from '../services/voice/ecoVoice';
import { useVoiceCapabilities } from '../services/voice/useEcoVoice';
import './ecoVoiceSettings.css';

export function EcoVoiceSettings() {
  const { settings, setSettings, options } = useVoiceCapabilities();
  const [notice, setNotice] = useState('');
  const writes = useRef(Promise.resolve());
  const hasDictation = options.locales.length > 0;
  const hasReading = options.voices.length > 0;

  function update(change: Partial<VoicePreferences>) {
    const next = { ...settings, ...change };
    setSettings(next);
    writes.current = writes.current.catch(() => undefined).then(() => saveVoicePreferences(next));
    void writes.current.catch(() => setNotice('No se pudo guardar el ajuste de voz.'));
  }
  return <section className="settings-card eco-voice-settings" id="eco-ai" aria-labelledby="eco-voice-title">
    <h2 id="eco-voice-title">Voz de Eco IA</h2>
    {(hasDictation || hasReading) && <label className="eco-voice-toggle"><input type="checkbox" checked={settings.enabled} onChange={(e) => update({ enabled: e.target.checked })}/> Funciones de voz</label>}
    {hasDictation && <label>Idioma del dictado <select disabled={!settings.enabled}
      value={options.locales.includes(settings.locale) ? settings.locale : options.locales[0]}
      onChange={(e) => update({ locale: e.target.value })}>
      {options.locales.map((locale) => <option key={locale} value={locale}>{new Intl.DisplayNames(['es'], { type: 'language' }).of(locale)}</option>)}
    </select></label>}
    {hasReading && <>
      <label>Voz de lectura <select disabled={!settings.enabled}
        value={options.voices.some((voice) => voice.id === settings.voice) ? settings.voice : ''}
        onChange={(e) => update({ voice: e.target.value })}>
        <option value="">Predeterminada</option>
        {options.voices.map((voice) => <option key={voice.id} value={voice.id}>{voice.name} · {voice.language}</option>)}
      </select></label>
      <label>Velocidad de lectura <input type="range" min=".75" max="1.25" step=".05" disabled={!settings.enabled}
        value={settings.speed} aria-valuetext={`${settings.speed} veces la velocidad normal`} onChange={(e) => update({ speed: Number(e.target.value) })}/></label>
      <label className="eco-voice-toggle"><input type="checkbox" checked={settings.automatic} disabled={!settings.enabled}
        onChange={(e) => update({ automatic: e.target.checked })}/> Leer respuestas automáticamente</label>
    </>}
    <details><summary>Privacidad y permisos</summary>
      <p>El dictado usa reconocimiento local cuando iOS lo ofrece. EcoRuta pide acceso al micrófono y reconocimiento al pulsar Dictar. Solo se envía el texto que confirmas en el chat.</p>
      {!hasDictation && <p>El dictado dentro del chat no está disponible aquí. Puedes usar el teclado.</p>}
      {!hasReading && <p>La lectura requiere una voz local en español disponible en el sistema.</p>}
    </details>
    {notice && <p role="status">{notice}</p>}
  </section>;
}
