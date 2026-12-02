import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { frequentNames, updateSavedPlaces, useSavedPlaces, type FrequentName, type PlaceCollection } from '../data/savedPlaces';
import { useEcoRutaData } from '../state/DataContext';
import '../pages/exploreDiscovery.css';

export function PersonalPlaces() {
  const navigate = useNavigate();
  const { favorites } = useEcoRutaData();
  const personal = useSavedPlaces();
  const places = favorites.filter((favorite) => favorite.kind === 'place');
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [adding, setAdding] = useState<Record<string, string>>({});
  const [expanded, setExpanded] = useState<string | null>(null);
  type Change = Parameters<typeof updateSavedPlaces>[0];
  async function change(operation: Change) {
    try { await updateSavedPlaces(operation); setMessage(''); return true; }
    catch { setMessage('No se pudieron guardar los cambios locales.'); return false; }
  }
  async function saveCollection() {
    const title = name.trim();
    if (!title) return;
    const id = editing ?? crypto.randomUUID();
    const ok = await change((current) => {
      const existing = current.collections.find((item) => item.id === id);
      return { ...current, collections: existing
        ? current.collections.map((item) => item.id === id ? { ...item, name: title } : item)
        : [...current.collections, { id, name: title, favoriteIds: [] }] };
    });
    if (ok) { setEditing(null); setName(''); setExpanded(id); }
  }
  function membership(collection: PlaceCollection, id: string, add: boolean) {
    if (!id) return;
    void change((current) => ({ ...current, collections: current.collections.map((item) => item.id !== collection.id ? item : {
      ...item, favoriteIds: add ? [...new Set([...item.favoriteIds, id])] : item.favoriteIds.filter((favoriteId) => favoriteId !== id),
    }) }));
  }
  function setFrequent(name: FrequentName, id: string) {
    const place = places.find((favorite) => favorite.id === id)?.place;
    void change((current) => {
      const frequent = { ...current.frequent };
      if (place) frequent[name] = place;
      else delete frequent[name];
      return { ...current, frequent };
    });
  }
  return <section className="personal-places" aria-label="Colecciones y destinos frecuentes">
    <h2>Colecciones</h2>
    {personal.error || message ? <p role="alert">{personal.error || message}</p> : null}
    <form className="discovery__filters" onSubmit={(event) => { event.preventDefault(); void saveCollection(); }}>
      <label>Nombre de colección <input maxLength={80} value={name} onChange={(event) => setName(event.target.value)} /></label>
      <button type="submit" className="button button--primary" disabled={!personal.ready || !name.trim()}>{editing ? 'Guardar nombre' : 'Crear colección'}</button>
      {editing && <button type="button" className="button button--quiet" onClick={() => { setEditing(null); setName(''); }}>Cancelar</button>}
    </form>
    {personal.collections.map((collection) => {
      const members = places.filter((place) => collection.favoriteIds.includes(place.id));
      return <article className="personal-places__card" key={collection.id}>
        <button type="button" className="button button--quiet" aria-expanded={expanded === collection.id}
          onClick={() => setExpanded(expanded === collection.id ? null : collection.id)}>{collection.name} · {members.length} lugares</button>
        {expanded === collection.id && <>
          <div className="discovery__filters">
            <button type="button" className="button button--quiet" onClick={() => { setEditing(collection.id); setName(collection.name); }}>Renombrar</button>
            <button type="button" className="button button--quiet" onClick={() => setDeleting(collection.id)}>Eliminar colección</button>
          </div>
          {deleting === collection.id && <div role="group" aria-label="Confirmar eliminación de colección">
            <p>¿Eliminar la colección? Sus lugares permanecerán en Favoritos.</p>
            <button type="button" className="button button--quiet" onClick={() => setDeleting(null)}>Cancelar</button>
            <button type="button" className="button button--danger" onClick={() => void change((current) => ({
              ...current, collections: current.collections.filter((item) => item.id !== collection.id),
            })).then((ok) => { if (ok) setDeleting(null); })}>Confirmar eliminación</button>
          </div>}
          {members.map((favorite) => <div className="discovery__filters" key={favorite.id}>
            <button type="button" className="button button--quiet" onClick={() => navigate('/', { state: { destination: favorite.place } })}>{favorite.name}</button>
            <button type="button" className="button button--quiet" onClick={() => membership(collection, favorite.id, false)}>Quitar de esta colección</button>
          </div>)}
          <div className="discovery__filters">
            <label>Añadir un favorito <select value={adding[collection.id] ?? ''} onChange={(event) => setAdding({ ...adding, [collection.id]: event.target.value })}>
              <option value="">Seleccionar</option>{places.filter((item) => !collection.favoriteIds.includes(item.id)).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select></label>
            <button type="button" className="button button--quiet" disabled={!adding[collection.id]} onClick={() => {
              membership(collection, adding[collection.id], true);
              setAdding({ ...adding, [collection.id]: '' });
            }}>Añadir lugar</button>
          </div>
        </>}
      </article>;
    })}
    <h2>Destinos frecuentes</h2>
    <p>Elige un favorito para Casa, Trabajo o Universidad. Se guardan en este dispositivo.</p>
    {frequentNames.map((name) => <div className="personal-places__card" key={name}>
      <strong>{name}</strong>{personal.frequent[name] && <p>{personal.frequent[name]?.label}</p>}
      <div className="discovery__filters">
        <label>Elegir {name} <select value="" disabled={!personal.ready} onChange={(event) => setFrequent(name, event.target.value)}>
          <option value="">Seleccionar favorito</option>{places.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select></label>
        {personal.frequent[name] && <>
          <button type="button" className="button button--quiet" onClick={() => navigate('/', { state: { destination: personal.frequent[name] } })}>Planificar</button>
          <button type="button" className="button button--quiet" onClick={() => setFrequent(name, '')}>Quitar {name}</button>
        </>}
      </div>
    </div>)}
  </section>;
}
