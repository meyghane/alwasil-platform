'use client';
import { useEffect, useState } from 'react';

type Metric = { group: string; event: string; detail: string; count: number };
type Data = { metrics: Metric[]; formSuccess: number; quoteSuccess: number };
const groups: Record<string, string> = { home: 'Accueil', events: 'Agenda', education: 'Apprentissage', libraries: 'Librairies', prayer_places: 'Lieux de prière', listing_event: 'Pages événement', listing_institute: 'Pages établissement', listing_library: 'Pages librairie', blog: 'Blog', pools: 'Piscines' };
const labels: Record<string, string> = { page_view: 'Pages vues', section_view: 'Sections vues', scroll_depth: 'Défilements', listing_open: 'Ouvertures de fiche', listing_action: 'Clics sur les fiches', filter_apply: 'Filtres utilisés', results_empty: 'Recherches sans résultat', map_pin_select: 'Repères de carte sélectionnés' };
const action: Record<string, string> = { website: 'Site', register: 'Inscription', directions: 'Itinéraire', programme: 'Programme', instagram: 'Instagram', facebook: 'Facebook', source: 'Source', services: 'Services', events: 'Événements', nearby_map: 'Carte', category: 'Catégorie', course: 'Cours', date: 'Date', type: 'Type', format: 'Format', department: 'Département', reset: 'Réinitialisation' };
export default function AudienceClient() {
 const [data, setData] = useState<Data | null>(null);
 const [failed, setFailed] = useState(false);
 useEffect(() => {
  const controller = new AbortController();
  fetch('/api/admin/audience', { cache: 'no-store', signal: controller.signal }).then(r => {
   if (!r.ok) throw new Error('Audience indisponible');
   return r.json() as Promise<Data>;
  }).then(setData).catch(() => { if (!controller.signal.aborted) setFailed(true); });
  return () => controller.abort();
 }, []);
 if (failed) return <p role="status">Statistiques indisponibles pour le moment.</p>;
 if (!data) return <p role="status">Chargement des statistiques…</p>;
 const totals = data.metrics.reduce<Record<string, number>>((acc, m) => { acc[m.event] = (acc[m.event] ?? 0) + m.count; return acc; }, {});
 const style = { background: 'white', borderRadius: 14, padding: '1.25rem', overflowX: 'auto' } as const;
 return <div style={{ display: 'grid', gap: '1rem', marginTop: '1.5rem' }}>
  <section style={style}><h2>Audience · 30 derniers jours</h2><p>Comptages agrégés après consentement, à partir de la mise en service. Ce ne sont pas des visiteurs uniques.</p>
   <ul>{Object.entries(labels).map(([event, title]) => <li key={event}>{title} : <strong>{totals[event] ?? 0}</strong></li>)}</ul>
  </section>
  <section style={style}><h2>Demandes reçues · 30 derniers jours</h2><p>Comptage interne des demandes enregistrées. Aucun détail client envoyé à Analytics.</p>
   <ul><li>Autres formulaires : <strong>{data.formSuccess}</strong></li><li>Demandes Hajj / Omra : <strong>{data.quoteSuccess}</strong></li></ul>
  </section>
  <section style={style}><h2>Détail des actions</h2>
   {data.metrics.length === 0 ? <p>Aucune mesure d’audience enregistrée dans ce tableau pour l’instant.</p> : <table>
    <thead><tr><th scope="col">Rubrique</th><th scope="col">Mesure</th><th scope="col">Détail</th><th scope="col">Total</th></tr></thead>
    <tbody>{[...data.metrics].sort((a,b) => b.count - a.count).map(m => <tr key={m.event + ':' + m.group + ':' + m.detail}><td>{groups[m.group] ?? m.group}</td><td>{labels[m.event] ?? m.event}</td><td>{m.detail ? m.event === 'scroll_depth' ? m.detail + ' %' : action[m.detail] ?? groups[m.detail] ?? m.detail : '–'}</td><td>{m.count}</td></tr>)}</tbody>
   </table>}
  </section>
 </div>;
}
