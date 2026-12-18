import Link from 'next/link';
import { ArrowRight, CalendarDays } from 'lucide-react';
import type { PublicListingDetail } from '@/lib/public-listing-details';

const dateLabel = (day: string) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(day + 'T12:00:00Z'));
export default function LearningSessions({ sessions, today, title = 'Prochains stages et formations' }: { sessions: PublicListingDetail[]; today: string; title?: string }) {
  if (!sessions.length) return null;
  return <section aria-label={title} style={{ margin: '1.75rem 0' }}>
    <h2 style={{ marginBottom: '1rem' }}>{title}</h2>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '0.8rem' }}>
      {sessions.map(session => <article key={session.id} style={{ display: 'flex', flexDirection: 'column', border: '1px solid #e7e5e4', borderRadius: 18, overflow: 'hidden', background: '#fff' }}>
        <div style={{ background: '#080808', color: '#fff', padding: '1rem' }}>
        <p style={{ display: 'flex', alignItems: 'center', gap: '.4rem', color: '#ECFF58', fontWeight: 750, fontSize: '.85rem', margin: '0 0 .5rem' }}><CalendarDays size={16} aria-hidden="true" /><span>{session.date && dateLabel(session.date)}{session.endDate && session.endDate !== session.date ? ' au ' + dateLabel(session.endDate) : ''}</span></p>
        <h3 style={{ fontSize: '1.05rem', lineHeight: 1.4, margin: 0, color: '#fff' }}>{session.title}</h3>
        </div>
        <div style={{ display: 'flex', flex: 1, flexDirection: 'column', alignItems: 'flex-start', gap: '.5rem', padding: '1rem' }}>
        <p style={{ fontSize: '.85rem', color: '#57534e', margin: '.3rem 0' }}>{[session.organizer, session.eventFormat === 'enligne' ? 'En ligne' : session.city, session.price].filter(Boolean).join(' · ')}</p>
        {session.registrationDeadline && <p style={{ fontSize: '.85rem', fontWeight: 700, margin: '.3rem 0' }}>{session.registrationDeadline < today ? 'Dernière permanence annoncée le ' : 'Dernière permanence annoncée : '}{dateLabel(session.registrationDeadline)}</p>}
        <Link href={session.path} aria-label={'Voir la fiche : ' + session.title} style={{ display: 'inline-flex', alignItems: 'center', gap: '.4rem', marginTop: 'auto', color: '#080808', background: '#ECFF58', borderRadius: 999, padding: '.5rem .75rem', fontWeight: 750, textDecoration: 'none' }}>Voir la fiche <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
      </article>)}
    </div>
  </section>;
}
