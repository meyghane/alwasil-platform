import type { Metadata } from 'next';
import Link from 'next/link';
import { agendaIssuePath, agendaPath, weeklyAgendas } from '@/data/weekly-agenda';

export const metadata: Metadata = {
  title: 'Agenda des événements musulmans : les éditions hebdomadaires | Al-Wasil',
  description: 'Les sorties, conférences, rencontres et actions solidaires repérées chaque semaine en France et en ligne.',
  alternates: { canonical: `https://al-wasil.fr${agendaPath}` },
};

export default function WeeklyAgendaIndex() {
  return <main className="container" style={{ maxWidth: 850, padding: '2rem 1rem 5rem' }}>
    <nav aria-label="Fil d’Ariane"><Link href="/blog">← Le blog Al-Wasil</Link></nav>
    <h1 style={{ margin: '1.5rem 0 .65rem' }}>L’agenda des événements musulmans</h1>
    <p>Les conférences, sorties, ateliers et actions solidaires que nous avons vérifiés. Pour les dates les plus récentes, consulte aussi <Link href="/events">l’agenda Al-Wasil</Link>.</p>
    <ul style={{ padding: 0, marginTop: '1.5rem', listStyle: 'none', display: 'grid', gap: 12 }}>
      {weeklyAgendas.map(edition => <li key={edition.week} style={{ border: '1px solid #e6deef', borderRadius: 16, padding: '1.25rem', background: '#faf7ff' }}>
        <Link href={agendaIssuePath(edition.week)} style={{ fontWeight: 800, color: '#50329a' }}>Semaine {edition.range}</Link>
        <p style={{ margin: '.5rem 0 0' }}>{edition.excerpt}</p>
      </li>)}
    </ul>
  </main>;
}
