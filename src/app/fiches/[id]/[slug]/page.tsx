import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { cache, type ReactNode } from 'react';
import { BookOpen, CalendarDays, ExternalLink, HeartHandshake, Landmark, MapPin } from 'lucide-react';
import styles from './listing.module.css';
import { listingLinkOpensInNewTab } from '@/lib/listing-link-behavior';
import { getPublicListingDetail, getPublicLearningSessions } from '@/lib/public-listing-details';

import LearningSessions from '@/components/LearningSessions';
import { parisDay } from '@/app/events/agendaDates';

export const dynamic = 'force-dynamic';

const origin = 'https://al-wasil.fr';
const getDetail = cache(getPublicListingDetail);
const dateFormat = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'long' });
type Props = { params: Promise<{ id: string; slug: string }> };

function calendarDate(value: string) {
  return dateFormat.format(new Date(value + 'T12:00:00Z'));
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

function eventStructuredData(listing: NonNullable<Awaited<ReturnType<typeof getPublicListingDetail>>>) {
  if (listing.category !== 'event' || listing.eventFormat !== 'presentiel' || !listing.date || !isoDay.test(listing.date) || !listing.lastVerifiedAt ||
      !listing.location || !listing.city) return null;
  // Do not publish Event markup for virtual/private entries, closed/cancelled events,
  // or incomplete addresses; the editorial detail itself remains visible.
  if (/\b(en ligne|en distanciel|webinaire|visioconf[ée]rence|zoom|adresse communiqu[ée]e|sur invitation|d[ée]j[àa] inscrit|annul[ée]e?s?|report[ée]e?s?|inscriptions closes|ventes termin[ée]es|complet[eè]?)\b/i
      .test([listing.title, listing.city, listing.location, listing.description].join(' '))) return null;
  const address = listing.address.match(/^(\d{1,5}\s*(?:bis|ter)?\s+[^,]+),?\s+(\d{5})\s+(.+)$/i);
  if (!address || comparablePlace(address[3]) !== comparablePlace(listing.city)) return null;
  const metropolitan = !/^(?:97|98)/.test(address[2]);
  const startDate = eventDateTime(listing.date, listing.timeStart, metropolitan);
  const endDay = listing.endDate && isoDay.test(listing.endDate) ? listing.endDate : listing.date;
  const endDate = eventDateTime(endDay, listing.timeEnd, metropolitan);
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: listing.title,
    url: origin + listing.path,
    description: listing.description,
    startDate,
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

// Descriptions locales vérifiées auprès des librairies. Les identifiants et URL restent inchangés.
const localListingMetadata: Readonly<Partial<Record<string, { title: string; description?: string }>>> = {
  'fb86de35-74f4-4915-8fa4-20cf4dd16a8a': {
    title: 'Librairie Sana - Librairie islamique à Paris 11e',
  },
  '58eea850-830a-4a24-b660-d3925a931594': {
    title: 'La Librairie Musulmane en ligne',
  },
  '06c190f8-efa7-4b19-bb03-09aa9622508f': {
    title: 'Dar Sunnah - Librairie islamique à Marseille (13014)',
    description: 'Dar Sunnah à Marseille : livres islamiques et jeux éducatifs. Retrouvez la boutique au 13 boulevard Saint-Clément (13014) et son catalogue en ligne.',
  },
  '6ce241cb-688c-431f-8fb0-c07ad5e41864': {
    title: 'Librairie Le Savoir à Corbeil-Essonnes (91)',
    description: 'Corans, tafsir et livres jeunesse à la Librairie Le Savoir, 1-5 avenue Paul Maintenant à Corbeil-Essonnes. Retrait gratuit en boutique.',
  },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const listing = await getDetail(id);
  if (!listing) return { title: 'Fiche introuvable', robots: { index: false, follow: false } };
  const localMetadata = localListingMetadata[listing.id];
  const defaultTitle = !listing.city || listing.title.toLocaleLowerCase('fr').includes(listing.city.toLocaleLowerCase('fr')) ? listing.title : listing.title + ' à ' + listing.city;
  const title = localMetadata?.title ?? defaultTitle;
  const description = localMetadata?.description ?? listing.description.replace(/\s+/g, ' ');
  const summary = description.length > 160 ? description.slice(0, 157).replace(/\s+\S*$/, '') + '…' : description;
  const url = origin + listing.path;
  return { title, description: summary, alternates: { canonical: url }, openGraph: { type: 'website', title: title + ' | Al-Wasil', description: summary, url, siteName: 'Al-Wasil' } };
}


function ListingAction({ action, href, primary, children }: { action: string; href: string; primary?: boolean; children: ReactNode }) {
  const external = listingLinkOpensInNewTab(href);
  return <a data-aw-action={action} className={primary ? styles.primary : undefined} href={href}
    target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}>
    {children}
    {external && <><ExternalLink className={styles.externalIcon} size={15} aria-hidden="true" /><span className={styles.visuallyHidden}> (s’ouvre dans un nouvel onglet)</span></>}
  </a>;
}

export default async function ListingPage({ params }: Props) {
  const { id, slug } = await params;
  const listing = await getDetail(id);
  if (!listing) notFound();
  if (id !== listing.id || slug !== listing.slug) permanentRedirect(listing.path);
  const [organizer, sessions] = await Promise.all([
    listing.organizerId ? getDetail(listing.organizerId).catch(() => null) : Promise.resolve(null),
    listing.category === 'institute' ? getPublicLearningSessions(listing.id).catch(() => []) : Promise.resolve([]),
  ]);
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Al-Wasil', item: origin },
      { '@type': 'ListItem', position: 2, name: listing.categoryLabel, item: origin + listing.categoryPath },
      { '@type': 'ListItem', position: 3, name: listing.title, item: origin + listing.path },
    ],
  };
  const eventSchema = eventStructuredData(listing);
  const VisualIcon = listing.category === 'event' ? CalendarDays : listing.category === 'solidarity' ? HeartHandshake : listing.categoryPath === '/lieux-priere' ? Landmark : BookOpen;
  const fundraiser = listing.fundraiser;
  const education = listing.education;
  const hasProgram = education && (education.courses.length > 0 || education.audience.length > 0 || education.format.length > 0 || education.courseDetails.length > 0 || Boolean(education.programme));
  const formatMoney = fundraiser ? new Intl.NumberFormat('fr-FR', { style: 'currency', currency: fundraiser.currency }) : undefined;
  const hasPracticalDetails = Boolean(listing.date || listing.timeStart || listing.location || listing.address || listing.organizer || listing.hours || listing.price || listing.destination);
  const mapAddress = listing.address && listing.city && !listing.address.toLocaleLowerCase('fr').includes(listing.city.toLocaleLowerCase('fr'))
    ? listing.address + ', ' + listing.city : listing.address;
  const mapUrl = mapAddress ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(mapAddress) : undefined;
  return <section className={styles.page} data-aw-listing-category={listing.category} data-aw-detail-design="noir-citron" data-aw-learning-detail={listing.category === 'institute' || listing.eventCategory === 'cours' ? 'true' : undefined}>
    <div className={styles.container}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs).replaceAll('<', '\\u003c') }} />
      {eventSchema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(eventSchema).replaceAll('<', '\\u003c') }} />}
      <nav aria-label="Fil d’Ariane" style={{ color: '#543398', marginBottom: '1.2rem', lineHeight: 1.65 }}>
        <Link href="/">Al-Wasil</Link> / <Link href={listing.categoryPath}>{listing.categoryLabel}</Link>
      </nav>
      <article className={styles.article}>
        <header className={styles.banner} data-category={listing.category}>
          <span className={styles.illustration} aria-hidden="true"><VisualIcon size={34} strokeWidth={1.6} /></span>
          <div className={styles.headline}>
        <p className={styles.categoryLabel}>{listing.categorySingular}{listing.city ? ' · ' + listing.city : ''}{listing.city && listing.department && listing.department !== '00' ? ' (' + listing.department + ')' : ''}</p>
        <h1>{listing.title}</h1>
          </div>
        </header>
        <div className={styles.content}>
        <p style={{ lineHeight: 1.7, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{listing.description}</p>
        {hasPracticalDetails && <><h2 style={{ marginTop: '1.7rem' }}><span className={styles.highlight}>Informations pratiques</span></h2>
        <dl className={styles.details}>
          {listing.destination && <div><dt><strong>Destination</strong></dt><dd style={{ margin: 0 }}>{listing.destination}</dd></div>}
          {listing.date && <div><dt><strong>Date</strong></dt><dd style={{ margin: 0 }}><time dateTime={listing.date}>{calendarDate(listing.date)}</time>{listing.endDate && listing.endDate !== listing.date ? <> au <time dateTime={listing.endDate}>{calendarDate(listing.endDate)}</time></> : null}</dd></div>}
          {listing.registrationDeadline && <div><dt><strong>Dernière permanence d’inscription annoncée</strong></dt><dd style={{ margin: 0 }}><time dateTime={listing.registrationDeadline}>{calendarDate(listing.registrationDeadline)}</time></dd></div>}
          {listing.timeStart && <div><dt><strong>Horaire</strong></dt><dd style={{ margin: 0 }}>{listing.timeStart}{listing.timeEnd ? ' à ' + listing.timeEnd : ''}</dd></div>}
          {listing.location && <div><dt><strong>Lieu</strong></dt><dd style={{ margin: 0 }}>{listing.location}</dd></div>}
          {listing.address && <div><dt><strong>Adresse</strong></dt><dd style={{ margin: 0 }}>{listing.address}</dd></div>}
          {listing.organizer && <div><dt><strong>Organisation</strong></dt><dd style={{ margin: 0 }}>{organizer?.category === 'institute' ? <Link href={organizer.path}>{listing.organizer}</Link> : listing.organizer}</dd></div>}
          {listing.hours && <div><dt><strong>Horaires annoncés</strong></dt><dd style={{ margin: 0, whiteSpace: 'pre-line' }}>{listing.hours}</dd></div>}
          {listing.price && <div><dt><strong>Tarif annoncé</strong></dt><dd style={{ margin: 0 }}>{listing.price}</dd></div>}
        </dl></>}
        {hasProgram && education && <section aria-labelledby="listing-programme-heading" style={{ marginTop: '1.7rem' }}>
          <h2 id="listing-programme-heading"><span className={styles.highlight}>Cours et apprentissage</span></h2>
          <dl className={styles.details}>
            {education.courses.length > 0 && <div><dt><strong>Matières</strong></dt><dd style={{ margin: 0 }}>{education.courses.join(', ')}</dd></div>}
            {education.audience.length > 0 && <div><dt><strong>Public</strong></dt><dd style={{ margin: 0 }}>{education.audience.join(', ')}</dd></div>}
            {education.format.length > 0 && <div><dt><strong>Format</strong></dt><dd style={{ margin: 0 }}>{education.format.join(', ')}</dd></div>}
          </dl>
          {education.courseDetails.length > 0 && <ul style={{ lineHeight: 1.65 }}>{education.courseDetails.map(detail => <li key={detail}>{detail}</li>)}</ul>}
        </section>}
        <LearningSessions sessions={sessions} today={parisDay(new Date())} title="Prochaines formations de cet organisme" />
        {fundraiser && formatMoney && <section aria-label="Suivi de la collecte">
          <h2><span className={styles.highlight}>Suivi de la collecte</span></h2>
          <p>{fundraiser.raised !== undefined && <>Collectés : <strong>{formatMoney.format(fundraiser.raised)}</strong>. </>}{fundraiser.goal !== undefined && <>Objectif : <strong>{formatMoney.format(fundraiser.goal)}</strong>.</>}</p>
          <p className={styles.note}>Montants relevés le <time dateTime={fundraiser.checkedAt}>{calendarDate(fundraiser.checkedAt)}</time>. Consulte la collecte pour les chiffres actuels.</p>
        </section>}
        <ul aria-label="Liens utiles" className={styles.actions}>
          {listing.registration && <li><ListingAction action="register" primary href={listing.registration}>{listing.actionLabel ?? (education ? 'Voir les modalités d’inscription' : 'Inscriptions et disponibilités')}</ListingAction></li>}
          {mapUrl && <li><ListingAction action="directions" href={mapUrl}><MapPin size={16} aria-hidden="true" /> Voir l’itinéraire</ListingAction></li>}
          {listing.website && listing.website !== listing.source && listing.website !== listing.registration && <li><ListingAction action="website" href={listing.website}>{listing.category === 'library' ? 'Site de la librairie' : 'Site de l’organisme'}</ListingAction></li>}
          {education?.programme && education.programme !== listing.registration && education.programme !== listing.website && <li><ListingAction action="programme" href={education.programme}>Voir le programme des cours</ListingAction></li>}
          {education?.instagram && <li><ListingAction action="instagram" href={education.instagram}>Instagram</ListingAction></li>}
          {education?.facebook && <li><ListingAction action="facebook" href={education.facebook}>Facebook</ListingAction></li>}
          {listing.source !== listing.registration && listing.source !== education?.programme && <li><ListingAction action="source" href={listing.source}>Consulter la source</ListingAction></li>}
        </ul>
        {listing.lastVerifiedAt && <p className={styles.note}>Informations vérifiées le <time dateTime={listing.lastVerifiedAt.toISOString()}>{dateFormat.format(listing.lastVerifiedAt)}</time>.</p>}
        <p className={styles.note}>{listing.category === 'solidarity' ? 'Vérifie les informations auprès de l’organisme avant de participer ou de faire un don.' : education ? 'Vérifie les cours, les horaires et les inscriptions auprès de l’organisme avant de te déplacer.' : <>Vérifie les informations auprès {listing.category === 'event' ? 'de l’organisateur' : 'de la librairie'} avant de te déplacer.</>} <Link href={'/contact?type=correction&page=' + encodeURIComponent(listing.categoryLabel) + '&element=' + encodeURIComponent(listing.title)}>Signaler une correction</Link>.</p>
        {listing.eventCategory === 'cours' && <p><Link href="/education" style={{ color: '#543398', fontWeight: 700 }}>Voir les autres formations dans Apprentissage</Link></p>}
        <Link className={styles.back} href={listing.categoryPath}>Retour à la rubrique {listing.categoryLabel.toLocaleLowerCase('fr')}</Link>
        </div>
      </article>
    </div>
  </section>;
}
