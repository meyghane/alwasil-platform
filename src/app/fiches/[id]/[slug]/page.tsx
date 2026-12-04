import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { cache } from 'react';
import { getPublicListingDetail } from '@/lib/public-listing-details';

export const dynamic = 'force-dynamic';

const origin = 'https://al-wasil.fr';
const getDetail = cache(getPublicListingDetail);
const dateFormat = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'long' });
type Props = { params: Promise<{ id: string; slug: string }> };

function calendarDate(value: string) {
  return dateFormat.format(new Date(value + 'T12:00:00Z'));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const listing = await getDetail(id);
  if (!listing) return { title: 'Fiche introuvable', robots: { index: false, follow: false } };
  const title = listing.title.toLocaleLowerCase('fr').includes(listing.city.toLocaleLowerCase('fr')) ? listing.title : listing.title + ' à ' + listing.city;
  const description = listing.description.replace(/\s+/g, ' ');
  const summary = description.length > 160 ? description.slice(0, 157).replace(/\s+\S*$/, '') + '…' : description;
  const url = origin + listing.path;
  return { title, description: summary, alternates: { canonical: url }, openGraph: { type: 'website', title: title + ' | Al-Wasil', description: summary, url, siteName: 'Al-Wasil' } };
}

export default async function ListingPage({ params }: Props) {
  const { id, slug } = await params;
  const listing = await getDetail(id);
  if (!listing) notFound();
  if (id !== listing.id || slug !== listing.slug) permanentRedirect(listing.path);
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Al-Wasil', item: origin },
      { '@type': 'ListItem', position: 2, name: listing.categoryLabel, item: origin + listing.categoryPath },
      { '@type': 'ListItem', position: 3, name: listing.title, item: origin + listing.path },
    ],
  };
  return <section style={{ background: '#faf9f7', padding: '2rem 1rem 4rem' }}>
    <div className="container" style={{ maxWidth: 850 }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs).replaceAll('<', '\\u003c') }} />
      <nav aria-label="Fil d’Ariane" style={{ color: '#543398', marginBottom: '1.2rem', lineHeight: 1.65 }}>
        <Link href="/">Al-Wasil</Link> / <Link href={listing.categoryPath}>{listing.categoryLabel}</Link>
      </nav>
      <article style={{ border: '1px solid #e7e5e4', borderRadius: 16, background: 'white', padding: 'clamp(1.25rem, 5vw, 2.5rem)' }}>
        <p style={{ fontWeight: 700, color: '#543398', margin: 0 }}>{listing.categorySingular} · {listing.city}{listing.department && listing.department !== '00' ? ' (' + listing.department + ')' : ''}</p>
        <h1 style={{ fontSize: 'clamp(1.75rem, 5vw, 2.7rem)', margin: '.5rem 0 1rem', overflowWrap: 'anywhere' }}>{listing.title}</h1>
        <p style={{ lineHeight: 1.7, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{listing.description}</p>
        <h2 style={{ marginTop: '1.7rem' }}>Informations pratiques</h2>
        <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', lineHeight: 1.55 }}>
          {listing.date && <div><dt><strong>Date</strong></dt><dd style={{ margin: 0 }}><time dateTime={listing.date}>{calendarDate(listing.date)}</time>{listing.endDate && listing.endDate !== listing.date ? <> au <time dateTime={listing.endDate}>{calendarDate(listing.endDate)}</time></> : null}</dd></div>}
          {listing.timeStart && <div><dt><strong>Horaire</strong></dt><dd style={{ margin: 0 }}>{listing.timeStart}{listing.timeEnd ? ' à ' + listing.timeEnd : ''}</dd></div>}
          {listing.location && <div><dt><strong>Lieu</strong></dt><dd style={{ margin: 0 }}>{listing.location}</dd></div>}
          {listing.address && <div><dt><strong>Adresse</strong></dt><dd style={{ margin: 0 }}>{listing.address}</dd></div>}
          {listing.organizer && <div><dt><strong>Organisation</strong></dt><dd style={{ margin: 0 }}>{listing.organizer}</dd></div>}
          {listing.hours && <div><dt><strong>Horaires annoncés</strong></dt><dd style={{ margin: 0, whiteSpace: 'pre-line' }}>{listing.hours}</dd></div>}
          {listing.price && <div><dt><strong>Tarif annoncé</strong></dt><dd style={{ margin: 0 }}>{listing.price}</dd></div>}
        </dl>
        <ul aria-label="Liens utiles" style={{ display: 'flex', flexWrap: 'wrap', gap: '.7rem 1.3rem', listStyle: 'none', padding: 0, fontWeight: 700, color: '#543398' }}>
          {listing.registration && <li><a href={listing.registration} rel="noreferrer">Inscriptions et disponibilités</a></li>}
          {listing.website && listing.website !== listing.source && listing.website !== listing.registration && <li><a href={listing.website} rel="noreferrer">Site de la librairie</a></li>}
          {listing.source !== listing.registration && <li><a href={listing.source} rel="noreferrer">Consulter la source</a></li>}
        </ul>
        <p style={{ color: '#57534e', fontSize: '.86rem', lineHeight: 1.55 }}>Vérifie les informations auprès {listing.category === 'event' ? 'de l’organisateur' : 'de la librairie'} avant de te déplacer. <Link href={'/contact?type=correction&page=' + encodeURIComponent(listing.categoryLabel) + '&element=' + encodeURIComponent(listing.title)}>Signaler une correction</Link>.</p>
      </article>
    </div>
  </section>;
}
