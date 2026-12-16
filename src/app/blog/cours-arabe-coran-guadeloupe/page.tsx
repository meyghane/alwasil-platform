import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

const title = "Cours d’arabe et de Coran en Guadeloupe : aux Abymes ou à distance";
const description = "Où apprendre l’arabe et le Coran en Guadeloupe : cours pour enfants aux Abymes, cours en ligne et points à vérifier avant de s’inscrire.";
const url = 'https://al-wasil.fr/blog/cours-arabe-coran-guadeloupe';
const date = '2026-12-16';
const cover = {"src": "/images/blog/carnets-arabe-guadeloupe.webp", "alt": "Un cahier et un livre sur une table devant une fenêtre ouverte sur des plantes tropicales.", "width": 1200, "height": 630};
const classroom = {"src": "/images/blog/apprendre-arabe-enfant.webp", "alt": "Un enfant et une adulte travaillent sur un cahier dans une salle de classe.", "width": 720, "height": 720};
const distance = {"src": "/images/blog/cours-arabe-a-distance-casque.webp", "alt": "Une personne porte un casque devant un ordinateur et un carnet.", "width": 720, "height": 720};
const socialImage = { url: new URL(cover.src, url), width: cover.width, height: cover.height, alt: cover.alt };
export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { type: 'article', title, description, url, publishedTime: date, images: [socialImage] },
  twitter: { card: 'summary_large_image', title, description, images: [socialImage] },
};

function Illustration({ img, hero = false, compact = false }: { img: typeof cover; hero?: boolean; compact?: boolean }) {
  return (
    <figure style={{ margin: '1.5rem auto', maxWidth: compact ? 360 : undefined }}>
      <Image {...img} sizes={compact ? '(max-width: 400px) calc(100vw - 32px), 360px' : '(max-width: 780px) calc(100vw - 32px), 748px'} priority={hero} loading={hero ? undefined : 'lazy'} style={{ width: '100%', height: 'auto', borderRadius: 12, display: 'block' }} />
      <figcaption style={{ color: '#555', fontSize: '0.8rem' }}>Illustration générée pour Al-Wasil, non représentative des lieux.</figcaption>
    </figure>
  );
}

export default function GuideCoursArabeCoranGuadeloupe() {
 const schema = {
  '@context': 'https://schema.org', '@type': 'BlogPosting', headline: title, description,
  mainEntityOfPage: url, datePublished: date, dateModified: date, inLanguage: 'fr-FR',
  image: [cover.src, classroom.src, distance.src].map(path => new URL(path, url).href),
  author: { '@type': 'Organization', name: 'Rédaction Al-Wasil', url: 'https://al-wasil.fr/blog' },
  publisher: { '@type': 'Organization', name: 'Al-Wasil', url: 'https://al-wasil.fr/' },
 };
 return (
  <article className="container" style={{ maxWidth: 780, padding: '2rem 1rem 4rem', lineHeight: 1.7 }}>
   <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
   <nav aria-label="Fil d’Ariane"><Link href="/blog">← Le blog Al-Wasil</Link></nav>
   <header style={{ margin: '1.25rem 0' }}>
    <p style={{ color: '#6540b5', fontWeight: 700 }}>Apprentissage · Guadeloupe (971)</p>
    <h1>{title}</h1>
    <p>Rédaction Al-Wasil · <time dateTime={date}>16 décembre 2026</time></p>
   </header>
   <p>Aux <strong>Abymes</strong>, Islam Guadeloupe annonce des cours d’arabe et de Coran pour les enfants à la salle de prière Al Madina, au Patio de Grand Camp. Pour étudier depuis chez toi, le même site propose des cours à distance, en groupe ou en individuel, avec des supports PDF.</p>
   <Illustration img={cover} hero />
   <h2>Aux Abymes : des cours d’arabe et de Coran pour les enfants</h2>
   <p>La <a href="https://www.islamguadeloupe.fr/vos-questions.html">page pratique d’Islam Guadeloupe</a> indique que les cours pour enfants ont lieu dans la salle de prière. Le <a href="https://xn--mosquealmadinaguadeloupe-ffc.com/contact/">site d’Al Madina</a> situe l’entrée à l’étage, au <strong>29 Le Patio, quartier Grand Camp, aux Abymes</strong>. Pour préparer l’inscription, demande le groupe correspondant à l’âge de l’enfant, le jour du cours et le tarif. Vérifie aussi que l’accès à l’étage convient à ton enfant si la mobilité est un sujet.</p>
   <Illustration img={classroom} compact />
   <h2>À distance : choisir le cours selon ce que tu veux travailler</h2>
   <p>L’<a href="https://www.islamguadeloupe.fr/enseignement-a-distance-.html">offre à distance</a> couvre la grammaire, le vocabulaire et la conversation en arabe, ainsi que la récitation du Coran et le tajwid. Dans le formulaire de préinscription, tu peux préciser ton niveau et les jours et heures qui t’arrangent. Si ton objectif est de lire à voix haute, indique-le : apprendre le vocabulaire et corriger sa récitation ne demandent pas le même type de cours.</p>
   <Illustration img={distance} compact />
   <p>À la vérification du 16 décembre, le site affichait <strong>4 € en groupe et 5,50 € en individuel</strong>, mais parlait de prix à l’heure dans le descriptif et de prix à la séance dans le formulaire. Avant de t’inscrire, demande la durée d’une séance, le prix total et si le créneau proposé est donné à l’heure de la Guadeloupe.</p>
   <p>Pour comparer avec d’autres formats, consulte la rubrique <Link href="/education">cours d’arabe et de Coran</Link> et les <Link href="/lieux-priere">lieux de prière</Link> d’Al-Wasil.</p>
   <p style={{ color: '#555', fontSize: '0.875rem' }}>Informations vérifiées le 16 décembre 2026.</p>
  </article>
 );
}
