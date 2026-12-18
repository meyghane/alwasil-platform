import { emergencyAgendaCards } from '@/lib/emergency-rubric-cards';
import { isCatalogQuotaError } from '@/lib/emergency-catalog-dec14';
import { getNearbyLocations } from '@/lib/public-nearby';
import { getEvents } from '@/lib/db-queries';
import { getPublicListingLinks } from '@/lib/public-listing-details';
import EventsClient from './EventsClient';
import { parisDay } from './agendaDates';
import type { Metadata } from 'next';

const canonical = 'https://al-wasil.fr/events';
const title = 'Agenda et billetterie des événements musulmans';
const description = 'Que faire ce week-end ? Retrouvez les conférences, ateliers et rencontres musulmanes par date et par ville, avec les horaires, tarifs et liens d’inscription disponibles.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical },
  openGraph: { title: `${title} | Al-Wasil`, description, url: canonical, type: 'website' },
};

// Refresh directly published events without waiting for another collector run.
export const revalidate = 300;

export default async function EventsPage() {
  try { return await liveEvents(); } catch (error) {
    if (!isCatalogQuotaError(error)) throw error;
    const { events, detailLinks } = emergencyAgendaCards();
    return <><p role="status" style={{ maxWidth: '75rem', margin: '1rem auto', padding: '.6rem 1rem', color: '#57534e' }}>Affichage temporaire : seules les fiches rétablies sont visibles. Certaines recherches et certains filtres peuvent donner des résultats incomplets.</p><EventsClient events={events} detailLinks={detailLinks} locations={{}} initialDay={parisDay(new Date())} /></>;
  }
}

async function liveEvents() {
  const [events, detailLinks] = await Promise.all([getEvents(true), getPublicListingLinks('event')]);
  const locations = await getNearbyLocations('event', events.map(item => item.id));
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': canonical + '#page',
    name: title,
    description,
    url: canonical,
    inLanguage: 'fr-FR',
    isPartOf: { '@id': 'https://al-wasil.fr/#website' },
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
    <EventsClient events={events} detailLinks={detailLinks} locations={locations} initialDay={parisDay(new Date())} />
  </>;
}
