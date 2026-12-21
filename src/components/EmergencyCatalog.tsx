import { emergencyListings, emergencyPools, type EmergencySection } from '@/lib/emergency-catalog-dec14';
const titles: Record<EmergencySection, string> = {event:'Agenda des événements',solidarity:'Solidarité',library:'Librairies',institute:'Apprentissage',mosque:'Lieux de prière',pool:'Piscines et activités aquatiques'};
export default function EmergencyCatalog({ category, nested = false }: { category: EmergencySection; nested?: boolean }) {
  const Heading = nested ? 'h2' : 'h1';
  const ListingHeading = nested ? 'h3' : 'h2';
  const date = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'long' });
  const formatDate = (day: string) => date.format(new Date(day + 'T12:00:00Z'));
  const listings = category === 'pool' ? emergencyPools().map(r => ({ ...r, path: '', date: '', endDate: '', timeStart: '', timeEnd: '', price: '', actionLabel: 'Consulter le studio' })) : emergencyListings(category).sort((a, b) => category === 'event' ? (a.date ?? '').localeCompare(b.date ?? '') : 0);
  return <section style={{maxWidth:'54rem',margin:'3rem auto',padding:'0 1.25rem'}}>
    <Heading>{titles[category]}</Heading>
    <p role="status">Le catalogue complet est temporairement indisponible. {listings.length ? 'Voici les fiches et adresses dont les informations ont été revérifiées.' : 'Aucune fiche de secours n’est disponible pour l’instant.'}</p>
    {listings.map(row => <article key={row.path || row.registration} style={{padding:'1.2rem',margin:'1rem 0',border:'1px solid #d5c7e4',borderRadius:'1rem'}}>
      <ListingHeading>{row.path ? <a href={row.path}>{row.title}</a> : row.title}</ListingHeading>
      <p>{row.city}{row.date ? (row.city ? ' · ' : '') + formatDate(row.date) : ''}{row.date && row.endDate && row.date !== row.endDate ? ' au ' + formatDate(row.endDate) : ''}{row.timeStart ? ' · ' + row.timeStart : ''}{row.timeEnd ? ' à ' + row.timeEnd : ''}</p>
      {row.address && <p>{row.address}</p>}{row.price && <p>{row.price}</p>}
      <p>{row.description}</p>
      {row.registration && <a href={row.registration}>{row.actionLabel}</a>}
    </article>)}
  </section>;
}
