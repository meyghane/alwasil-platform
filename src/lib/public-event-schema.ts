const origin = 'https://al-wasil.fr';
const parisDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });

type EventListing = {
  id: string; category: string; eventFormat?: string; title: string; path: string; description: string;
  date?: string; endDate?: string; timeStart: string; timeEnd: string; lastVerifiedAt: Date | null;
  location: string; city: string; address: string; organizer?: string; registration?: string; registrationDeadline?: string; price: string;
};
type Presentation = { date: string; image?: string; performer?: string };

const presentations: Partial<Record<string, Presentation>> = {
  // Credits reviewed against the organizer announcements. Artwork is editorial, not an organizer flyer.
  '3555e783-29d0-4cd2-92b0-aca6e2c866cf': { date: '2026-12-25', image: 'corbeil-le-temps-est-une-amana', performer: 'MySakinahGoal' },
  'b3ae6150-7140-42dc-975d-275bebd9f9ee': { date: '2027-01-03', image: 'massy-recitation-du-coran' },
  'b6da9803-4800-4b7a-b58b-45db98dfd8bc': { date: '2026-12-21', performer: 'Jaafar Al Qamary' },
};

export function eventPresentation(listing: Pick<EventListing, 'id' | 'category' | 'date' | 'description'>) {
  const match = Object.hasOwn(presentations, listing.id) ? presentations[listing.id] : undefined;
  if (listing.category !== 'event' || !match || match.date !== listing.date) return undefined;
  return { image: match.image, performer: match.performer && listing.description.includes(match.performer) ? match.performer : undefined };
}

function directTicketUrl(input?: string) {
  if (!input) return undefined;
  try {
    const url = new URL(input);
    if (url.protocol === 'https:' && ['helloasso.com', 'www.helloasso.com'].includes(url.hostname) &&
        !url.username && !url.password && !url.port &&
        /^\/(?:beta\/)?associations\/[\w-]+\/evenements\/[\w-]+\/?$/.test(url.pathname)) {
      return url.origin + url.pathname;
    }
  } catch { /* No unverified URL is emitted. */ }
  return undefined;
}

function confirmedPrice(input: string): number | undefined {
  const price = input.trim();
  if (/^gratuite?$/i.test(price)) return 0;
  const m = /^(?:à partir de\s+)?(\d{1,5}(?:[,.]\d{1,2})?)\s*€$/i.exec(price);
  return m ? Number(m[1].replace(',', '.')) : undefined;
}

const parisClock = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const isoDay = /^\d{4}-\d{2}-\d{2}$/;

function eventDateTime(day: string, time: string, metropolitan: boolean) {
  const match = time.match(/^([01]?\d|2[0-3])\s*(?::|h)\s*([0-5]\d)$/i);
  if (!metropolitan || !match) return day;
  const clock = match[1].padStart(2, '0') + ':' + match[2];
  const candidates = ['+01:00', '+02:00'].map(offset => day + 'T' + clock + ':00' + offset)
    .filter(candidate => parisClock.format(new Date(candidate)) === clock);
  // A repeated or skipped clock time around a DST change isn't an exact time.
  return candidates.length === 1 ? candidates[0] : day;
}

function comparablePlace(value: string) {
  return value.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]/g, '');
}

export function eventStructuredData(listing: EventListing, today = parisDay.format(new Date())) {
  if (listing.category !== 'event' || listing.eventFormat !== 'presentiel' || !listing.date || !isoDay.test(listing.date) || !listing.lastVerifiedAt ||
      !listing.location || !listing.city) return null;
  // Do not publish Event markup for virtual/private entries, closed/cancelled events,
  // or incomplete addresses; the editorial detail itself remains visible.
  const statusText = [listing.title, listing.city, listing.location, listing.description].join(' ')
    .normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  if (/\b(en ligne|en distanciel|webinaire|visioconference|zoom|adresse communiquee|sur invitation|deja inscrit|annulees?|annules?|reportees?|reportes?|inscriptions closes|ventes terminees|completes?)\b/.test(statusText)) return null;
  if ((listing.endDate || listing.date) < today) return null;
  const address = listing.address.match(/^(\d{1,5}\s*(?:bis|ter)?\s+[^,]+),?\s+(\d{5})\s+(.+)$/i);
  if (!address || comparablePlace(address[3]) !== comparablePlace(listing.city)) return null;
  const metropolitan = !/^(?:97|98)/.test(address[2]);
  const startDate = eventDateTime(listing.date, listing.timeStart, metropolitan);
  const endDay = listing.endDate && isoDay.test(listing.endDate) ? listing.endDate : listing.date;
  const endDate = eventDateTime(endDay, listing.timeEnd, metropolitan);
  const presentation = eventPresentation(listing);
  const price = confirmedPrice(listing.price);
  const registration = !listing.registrationDeadline || listing.registrationDeadline >= today ? directTicketUrl(listing.registration) : undefined;
  const organizer = listing.organizer?.trim();
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: listing.title,
    url: origin + listing.path,
    description: listing.description,
    startDate,
    eventStatus: 'https://schema.org/EventScheduled',
    ...(organizer ? { organizer: { '@type': 'Organization', name: organizer } } : {}),
    ...(presentation?.performer ? { performer: { '@type': 'Person', name: presentation.performer } } : {}),
    ...(presentation?.image ? { image: ['16x9', '4x3', '1x1'].map(ratio => origin + '/images/events/' + presentation.image + '-' + ratio + '.webp') } : {}),
    ...(price === 0 ? { isAccessibleForFree: true } : {}),
    ...(registration && price !== undefined ? { offers: { '@type': 'Offer', url: registration, price, priceCurrency: 'EUR' } } : {}),
    ...(endDate > startDate && (endDay !== listing.date || endDate.includes('T')) ? { endDate } : {}),
    location: {
      '@type': 'Place',
      name: listing.location,
      address: {
        '@type': 'PostalAddress',
        streetAddress: address[1],
        postalCode: address[2],
        addressLocality: listing.city,
        addressCountry: 'FR',
      },
    },
  };
}


