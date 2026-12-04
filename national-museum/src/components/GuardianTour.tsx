import { useEffect, useState } from 'react';
import { museum } from '../store';
type Tour = { title: string; item_ids: string[] };
export default function GuardianTour() {
  const [tour, setTour] = useState<Tour | null>(null);
  const [error, setError] = useState('');
  const id = new URLSearchParams(window.location.search).get('tour');
  useEffect(() => {
    if (!id) return;
    const c = new AbortController();
    fetch('/api/tours/' + encodeURIComponent(id), {signal:c.signal})
      .then(r => { if (!r.ok) throw new Error('Visite introuvable'); return r.json(); })
      .then(setTour).catch(e => { if (!c.signal.aborted) setError(String(e.message)); });
    return () => c.abort();
  }, [id]);
  if (!id) return null;
  const rooms = museum.floors.flatMap(f => f.rooms);
  return <section className="glass p-4 mx-3 my-2 max-h-64 overflow-auto" aria-label="Visite personnalisée">
    <h2 className="font-semibold">{tour?.title ?? 'Visite personnalisée'}</h2>
    {error && <p role="alert">{error}</p>}
    {!tour && !error && <p>Chargement…</p>}
    <ol className="list-decimal pl-6">
      {tour?.item_ids.map(id => {
        const room = rooms.find(r => r.items.some(i => i.id === id));
        const item = room?.items.find(i => i.id === id);
        return <li key={id} className="my-2"><details><summary>{room?.year} — {item?.title ?? id}</summary><p>{item?.description}</p><p>{room?.fiction ? 'Fiction' : room?.future || (room && room.year >= 2027 && room.year <= 2045) ? 'Projection non confirmée' : 'Historique'}</p><p>{item?.history}</p></details></li>;
      })}
    </ol>
  </section>;
}
