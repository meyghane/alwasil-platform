import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { agendaIssuePath, agendaPath, weeklyAgendas, type AgendaGroup, type AgendaItem } from '@/data/weekly-agenda';
import styles from './weekly.module.css';

const origin = 'https://al-wasil.fr';
const groups: Array<{ key: AgendaGroup; label: string }> = [
  { key: 'week', label: 'En semaine' }, { key: 'weekend', label: 'Les sorties du week-end' },
  { key: 'solidarity', label: 'Donner un coup de main' },
];
const findEdition = (week: string) => weeklyAgendas.find(issue => issue.week === week);
const formatDate = (date: string) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' }).format(new Date(date));

export function generateStaticParams() {
  return weeklyAgendas.map(({ week }) => ({ week }));
}

export async function generateMetadata({ params }: { params: Promise<{ week: string }> }): Promise<Metadata> {
  const { week } = await params;
  const edition = findEdition(week);
  if (!edition) return {};
  const url = origin + agendaIssuePath(week);
  const title = edition.title;
  const description = edition.excerpt;
  const image = { ...edition.cover, url: new URL(edition.cover.src, origin) };
  return {
    title, description, alternates: { canonical: url },
    openGraph: { type: 'article', title, description, url, publishedTime: edition.issued, modifiedTime: edition.updated ?? edition.issued, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

function EventEntry({ item }: { item: AgendaItem }) {
  return <li className={styles.card}>
    <p className={styles.eyebrow}><time dateTime={item.date}>{item.when}</time> <span>·</span> {item.city}</p>
    <h3>{item.title}</h3>
    <p className={styles.by}>{item.by}{item.place && <> · {item.place}</>}</p>
    {item.image && <a className={styles.imageLink} href={item.href} aria-label={item.cta}>
      <Image src={item.image.src} alt={item.image.alt} width={item.image.width} height={item.image.height} unoptimized sizes="(max-width: 700px) calc(100vw - 64px), 724px" />
    </a>}
    <p>{item.desc}</p>
    {item.fee && <p className={styles.fee}>{item.fee}</p>}
    {item.listingHref && <p><Link href={item.listingHref}>Voir la fiche Al-Wasil</Link></p>}
    <a className={styles.external} href={item.href}>{item.cta} <span aria-hidden="true">↗</span></a>
  </li>;
}

export default async function WeeklyAgendaPage({ params }: { params: Promise<{ week: string }> }) {
  const { week } = await params;
  const edition = findEdition(week);
  if (!edition) notFound();
  const url = origin + agendaIssuePath(week);
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    mainEntityOfPage: url,
    headline: edition.title,
    description: edition.excerpt,
    datePublished: edition.issued,
    dateModified: edition.updated ?? edition.issued,
    temporalCoverage: edition.week + '/' + edition.end,
    inLanguage: 'fr-FR',
    author: { '@type': 'Organization', name: 'Al-Wasil', url: origin },
    publisher: { '@type': 'Organization', name: 'Al-Wasil', url: origin },
    image: edition.items.flatMap(({ image }) => image ? [{
      '@type': 'ImageObject', url: origin + image.src, width: image.width, height: image.height, caption: image.alt, encodingFormat: 'image/webp',
    }] : []),
  };
  return <main className={styles.container}>
    <nav aria-label="Fil d’Ariane"><Link href="/blog">Blog</Link> <span aria-hidden="true">/</span> <Link href={agendaPath}>Agenda hebdomadaire</Link></nav>
    <article>
      <header className={styles.hero}>
        <p className={styles.kicker}>Agenda Al-Wasil</p>
        <h1>{edition.title}</h1>
        <p className={styles.intro}>{edition.intro}</p>
        <p className={styles.updated}>Sources vérifiées le <time dateTime={edition.updated ?? edition.issued}>{formatDate(edition.updated ?? edition.issued)}</time>. Cette sélection n’est pas exhaustive ; vérifie les places ou les changements auprès de l’organisateur.</p>
      </header>
      <nav className={styles.jumps} aria-label="Sommaire de l’agenda">
        {groups.filter(({ key }) => edition.items.some(item => item.group === key)).map(({ key, label }) => <a key={key} href={'#' + key}>{label}</a>)}
      </nav>
      {groups.map(({ key, label }) => {
        const matching = edition.items.filter(item => item.group === key);
        return matching.length ? <section key={key} id={key} className={styles.section}>
          <h2>{label}</h2>
          <ul>{matching.map(item => <EventEntry key={item.date + item.title} item={item} />)}</ul>
        </section> : null;
      })}
      <footer className={styles.end}>
        <p>Les illustrations ont été créées pour Al-Wasil ; ce ne sont pas les affiches officielles.</p>
        <Link href="/events">Consulter l’agenda en direct</Link> <Link href={agendaPath}>Voir les autres éditions</Link>
      </footer>
    </article>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
  </main>;
}
