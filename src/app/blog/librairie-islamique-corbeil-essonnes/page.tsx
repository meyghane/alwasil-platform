import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

const title = "Librairie islamique à Corbeil-Essonnes : acheter ou emprunter un livre";
const description = "À Corbeil-Essonnes, trouvez un Coran ou un livre pour enfant à la Librairie Le Savoir, ou consultez le catalogue de la médiathèque Chantemerle.";
const url = 'https://al-wasil.fr/blog/librairie-islamique-corbeil-essonnes';
const date = '2026-12-12';
const cover = { src: '/images/blog/librairie-islamique-corbeil-essonnes.webp', alt: "Rayonnages en bois d’une librairie, éclairés par la lumière du jour.", width: 1200, height: 630 };
const materials = { src: '/images/blog/choisir-livre-coran-corbeil-essonnes.webp', alt: "Un livre ouvert et des ouvrages aux couvertures violette et crème sur une table.", width: 960, height: 640 };
const family = { src: '/images/blog/livres-jeunesse-mediatheque-corbeil-essonnes.webp', alt: "Des albums illustrés empilés dans un coin lecture.", width: 720, height: 900 };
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

export default function GuideLibrairieCorbeil() {
 const schema = {
  '@context': 'https://schema.org', '@type': 'BlogPosting', headline: title, description,
  mainEntityOfPage: url, datePublished: date, dateModified: date, inLanguage: 'fr-FR',
  image: [cover.src, materials.src, family.src].map(path => new URL(path, url).href),
  author: { '@type': 'Organization', name: 'Rédaction Al-Wasil', url: 'https://al-wasil.fr/blog' },
  publisher: { '@type': 'Organization', name: 'Al-Wasil', url: 'https://al-wasil.fr/' },
 };
 return (
  <article className="container" style={{ maxWidth: 780, padding: '2rem 1rem 4rem', lineHeight: 1.7 }}>
   <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
   <nav aria-label="Fil d’Ariane"><Link href="/blog">← Le blog Al-Wasil</Link></nav>
   <header style={{ margin: '1.25rem 0' }}>
    <p style={{ color: '#6540b5', fontWeight: 700 }}>Culture &amp; livres · Essonne (91)</p>
    <h1>{title}</h1>
    <p>Rédaction Al-Wasil · <time dateTime={date}>12 décembre 2026</time></p>
   </header>
   <p>À Corbeil-Essonnes, la <strong>Librairie Le Savoir, au 1–5 avenue Paul Maintenant</strong>, vend des Corans, des manuels d’arabe et des livres pour enfants. Vous pouvez choisir sur place ou commander en ligne et retirer votre commande gratuitement. Pour emprunter plutôt qu’acheter, commencez par le catalogue municipal de la <strong>médiathèque Chantemerle, au 84 rue Féray</strong>.</p>
   <Illustration img={cover} hero />
   <h2>Librairie Le Savoir : acheter sur place ou retirer une commande</h2>
   <p>La maktaba est située au <strong>1–5 avenue Paul Maintenant, 91100 Corbeil-Essonnes</strong>. Son catalogue distingue les éditions du Coran en arabe, les traductions françaises et les versions avec transcription phonétique. Il propose également des ouvrages de tajwid, de tafsir et de jurisprudence ainsi que des livres et jeux jeunesse.</p>
   <p>Pour éviter un déplacement pour rien si vous cherchez une édition précise, vérifiez la référence dans le catalogue et choisissez <strong>« Retrait boutique »</strong> à l’étape de livraison. Le retrait est gratuit ; la librairie indique un délai habituel de préparation de 2 à 24 heures après validation. Utilisez la <a href="https://www.librairie-le-savoir.com/faq">FAQ officielle de la librairie</a> pour consulter les modalités, ou sa <Link href="/fiches/6ce241cb-688c-431f-8fb0-c07ad5e41864/librairie-le-savoir-corbeil-essonnes">fiche Al-Wasil</Link> pour retrouver l’adresse et le lien de la boutique.</p>
   <Illustration img={materials} />
   <h2>Quel livre demander si vous débutez ?</h2>
   <ul>
    <li><strong>Pour découvrir le sens du texte :</strong> comparez les traductions françaises ou feuilletez une édition bilingue arabe-français si vous souhaitez suivre les deux textes.</li>
    <li><strong>Pour apprendre à lire l’arabe :</strong> cherchez un manuel avec exercices sur les lettres et les voyelles, plutôt qu’une transcription phonétique seule. Si vous suivez un cours, notez le titre, le tome ou l’ISBN demandé.</li>
    <li><strong>Pour un enfant :</strong> regardez le niveau de lecture et feuilletez une double page. Pour un enfant qui ne lit pas encore seul, un album avec peu de texte par page est plus facile à partager qu’un long récit.</li>
   </ul>
   <h2>Médiathèque Chantemerle : chercher un livre à emprunter</h2>
   <p>Située au <strong>84 rue Féray</strong>, Chantemerle est une médiathèque municipale généraliste. Pour un album bilingue, une initiation à l’arabe ou un titre précis, recherchez d’abord le titre ou l’auteur dans le <a href="https://mediatheques.mairie-corbeil-essonnes.fr/opac/catalog/search?advancedsearch=1">catalogue des médiathèques de Corbeil-Essonnes</a>. La notice vous permet de vérifier dans quelle médiathèque se trouve l’exemplaire. Le <a href="https://ccfr.bnf.fr/portailccfr/ark:/16871/0026937">répertoire de la Bibliothèque nationale de France</a> donne aussi l’adresse et les coordonnées de Chantemerle.</p>
   <Illustration img={family} compact />
   <p>Vous cherchez une boutique dans une autre commune d’Essonne ? Consultez l’<Link href="/librairies">annuaire des librairies d’Al-Wasil</Link> et filtrez par département.</p>
   <p style={{ color: '#555', fontSize: '0.875rem' }}>Adresses et informations de retrait vérifiées le 12 décembre 2026 à partir des sources ci-dessus.</p>
  </article>
 );
}
