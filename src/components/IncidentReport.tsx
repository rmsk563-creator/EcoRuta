import { useRef, useState } from 'react';
import { whatsappReport } from '../data/previewMobility';
import { ExternalLinkAnchor } from './ExternalLinkAnchor';

const types = ['Ciclovía en mal estado', 'Problema con un paradero', 'Problema con una ruta', 'Error de la aplicación', 'Sugerencia'];
const phone = import.meta.env.VITE_ECORUTA_SUPPORT_WHATSAPP ?? '';

export function IncidentReport() {
  const [kind, setKind] = useState('');
  const [place, setPlace] = useState('');
  const [description, setDescription] = useState('');
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const textArea = useRef<HTMLTextAreaElement>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(preview);
      setCopyStatus('Reporte copiado.');
    } catch {
      textArea.current?.focus();
      textArea.current?.select();
      setCopyStatus('Texto seleccionado. Usa la opción Copiar de tu dispositivo.');
    }
  }
  const whatsapp = preview ? whatsappReport(phone, preview) : null;
  const configured = Boolean(whatsappReport(phone, ''));
  return <section className="rubric-card" aria-labelledby="incident-title">
    <h2 id="incident-title">Reportar una incidencia</h2>
    <p>{configured ? 'Revisa el reporte antes de abrir WhatsApp.' : 'Puedes preparar y copiar el reporte. El canal de WhatsApp aún no está configurado.'}</p>
    <form className="rubric-fields" noValidate onChange={() => { setPreview(''); setError(''); setCopyStatus(''); }} onSubmit={event => {
      event.preventDefault();
      if (!types.includes(kind) || place.trim().length < 3 || description.trim().length < 10) {
        setError('Selecciona un tipo, escribe una referencia de al menos 3 caracteres y describe el problema en al menos 10.');
        return;
      }
      setError('');
      setPreview(`EcoRuta · Reporte de incidencia\nTipo: ${kind}\nLugar o referencia: ${place.trim()}\nDescripción: ${description.trim()}`);
    }}>
      <label>Tipo de incidencia<select value={kind} onChange={event => setKind(event.target.value)} required>
        <option value="">Selecciona un tipo</option>{types.map(type => <option key={type}>{type}</option>)}
      </select></label>
      <label>Lugar o referencia<input value={place} maxLength={120} onChange={event => setPlace(event.target.value)} required /></label>
      <label>Descripción<textarea value={description} maxLength={800} rows={4} onChange={event => setDescription(event.target.value)} required /></label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" className="button button--primary">Ver vista previa</button>
    </form>
    {preview && <div className="rubric-fields" aria-live="polite">
      <label>Vista previa<textarea ref={textArea} rows={5} readOnly value={preview} onFocus={event => event.target.select()} /></label>
      <button type="button" className="button button--quiet" onClick={() => void copy()}>Copiar reporte</button>
      {copyStatus && <small role="status">{copyStatus}</small>}
      {whatsapp && <ExternalLinkAnchor className="button button--primary" href={whatsapp}>Abrir WhatsApp</ExternalLinkAnchor>}
      {whatsapp && <small>Revisa y envía el mensaje en WhatsApp.</small>}
    </div>}
  </section>;
}
