import { emergencyListings } from '@/lib/emergency-catalog-dec14';
export default function EmergencyCatalog({ category }: { category: 'event' | 'solidarity' }) {
  const title = category === 'event' ? 'Agenda des événements' : 'Solidarité';
  const date = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'long' });
  const formatDate = (day: string) => date.format(new Date(day + 'T12:00:00Z'));
  return <section style={{maxWidth: '54rem', margin: '3rem auto', padding: '0 1.25rem'}}>
    <h1>{title}</h1>
    <p role="status">Le catalogue complet est temporairement indisponible. Voici la sélection dont les informations ont été revérifiées.</p>
    {emergencyListings(category).map(row => <article key={row.id} style={{padding: '1.2rem', margin: '1rem 0', border: '1px solid #d5c7e4', borderRadius: '1rem'}}>
      <h2><a href={row.path}>{row.title}</a></h2>
      <p>{row.city}{row.date ? ' · ' + formatDate(row.date) : ''}{row.date && row.endDate && row.date !== row.endDate ? ' au ' + formatDate(row.endDate) : ''}</p>
      <p>{row.description}</p>
      {row.registration && <a href={row.registration}>{row.actionLabel}</a>}
    </article>)}
  </section>;
}
