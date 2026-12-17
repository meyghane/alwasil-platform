import Link from 'next/link';
import type { PublicListingDetail } from '@/lib/public-listing-details';

const dateLabel = (day: string) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(day + 'T12:00:00Z'));
export default function LearningSessions({ sessions, today, title = 'Prochains stages et formations' }: { sessions: PublicListingDetail[]; today: string; title?: string }) {
  if (!sessions.length) return null;
  return <section aria-label={title} style={{ margin: '1.75rem 0' }}>
    <h2 style={{ marginBottom: '1rem' }}>{title}</h2>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '0.8rem' }}>
      {sessions.map(session => <article key={session.id} style={{ padding: '1rem', border: '1px solid #e8e1f7', borderRadius: '12px', background: '#fff' }}>
        <p style={{ color: '#543398', fontWeight: 700, fontSize: '0.85rem', margin: '0 0 .4rem' }}>{session.date && dateLabel(session.date)}{session.endDate && session.endDate !== session.date ? ' au ' + dateLabel(session.endDate) : ''}</p>
        <h3 style={{ fontSize: '1rem', margin: '0 0 .45rem' }}><Link href={session.path} style={{ color: '#543398', textDecoration: 'underline' }}>{session.title}</Link></h3>
        <p style={{ fontSize: '.85rem', color: '#57534e', margin: '.3rem 0' }}>{[session.organizer, session.city, session.price].filter(Boolean).join(' · ')}</p>
        {session.registrationDeadline && <p style={{ fontSize: '.85rem', fontWeight: 700, margin: '.3rem 0' }}>{session.registrationDeadline < today ? 'Dernière permanence annoncée le ' : 'Dernière permanence annoncée : '}{dateLabel(session.registrationDeadline)}</p>}
        <Link href={session.path} style={{ display: 'inline-block', marginTop: '.5rem', color: '#6540b5', fontWeight: 700 }}>Voir la fiche</Link>
      </article>)}
    </div>
  </section>;
}
