import { getNearbyLocations } from '@/lib/public-nearby';
import { getEvents } from '@/lib/db-queries';
import { getPublicListingLinks } from '@/lib/public-listing-details';
import EventsClient from './EventsClient';
import { parisDay } from './agendaDates';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Événements musulmans en France',
  description: 'Trouvez des événements musulmans en France : conférences, ateliers et rencontres. Filtrez par ville ou ce week-end, puis vérifiez les tarifs et les inscriptions auprès des organisateurs.',
  alternates: { canonical: 'https://al-wasil.fr/events' },
  openGraph: { title: 'Événements musulmans en France | Al-Wasil', description: 'Rencontres, cours et événements par date, ville et format.', url: 'https://al-wasil.fr/events', type: 'website' },
};

// Refresh directly published events without waiting for another collector run.
export const revalidate = 300;

export default async function EventsPage() {
  const [events, detailLinks] = await Promise.all([getEvents(), getPublicListingLinks('event')]);
  const locations = await getNearbyLocations('event', events.map(item => item.id));
  return <EventsClient events={events} detailLinks={detailLinks} locations={locations} initialDay={parisDay(new Date())} />;
}
