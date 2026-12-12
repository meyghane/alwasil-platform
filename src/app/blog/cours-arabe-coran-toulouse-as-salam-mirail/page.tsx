import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

const title = "Cours d’arabe et de Coran à Toulouse : As-Salam et la bibliothèque du Mirail";
const description = "À Toulouse, comparez les cours d’arabe et de Coran de la mosquée As-Salam et les créneaux gratuits de la bibliothèque du Mirail : horaires, tarifs et liens.";
const url = 'https://al-wasil.fr/blog/cours-arabe-coran-toulouse-as-salam-mirail';
const date = '2026-12-12';
const cover = {"src":"/images/blog/cours-arabe-coran-toulouse.webp","alt":"Un cahier ouvert, un livre vert et un crayon violet sur une table en bois.","width":1200,"height":630};
const materials = {"src":"/images/blog/cahier-arabe-cours-toulouse.webp","alt":"Des mains préparent des fiches de révision sur une table d’étude.","width":960,"height":640};
const family = {"src":"/images/blog/bibliotheque-etude-toulouse.webp","alt":"Un fauteuil violet dans un espace de lecture éclairé par le soleil.","width":720,"height":900};
const socialImage = { url: new URL(cover.src, url), width: cover.width, height: cover.height, alt: cover.alt };
const asSalam = 'https://mosquee-as-salam-toulouse.fr';
const mirail = 'https://www.mosquee-mirail-toulouse.fr/savoir-et-cultures/';
export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { type: 'article', title, description, url, publishedTime: date, images: [socialImage] },
  twitter: { card: 'summary_large_image', title, description, images: [socialImage] },
};

function Illustration({ img, hero = false, compact = false }: { img: typeof cover; hero?: boolean; compact?: boolean }) {
  return (
    <figure style={{ margin: '1.5rem auto', maxWidth: compact ? 360 : undefined }}>
      <Image {...img} sizes={compact ? '(max-width: 400px) calc(100vw - 32px), 360px' : '(max-width: 780px) calc(100vw - 32px), 748px'} priority={hero} loading={hero ? undefined : 'lazy'} style={{ width: '100%', height: 'auto', borderRadius: 12, display: 'block' }} />
      <figcaption style={{ color: '#555', fontSize: '0.8rem' }}>Illustration générée pour Al-Wasil.</figcaption>
    </figure>
  );
}

export default function GuideToulouse() {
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
    <p style={{ color: '#6540b5', fontWeight: 700 }}>Apprentissage · Haute-Garonne (31)</p>
    <h1>{title}</h1>
    <p>Rédaction Al-Wasil · <time dateTime={date}>12 décembre 2026</time></p>
   </header>
   <p>À Toulouse, <strong>la mosquée As-Salam à Bellefontaine propose des cours d’arabe et de Coran pour enfants le week-end, et un cours d’arabe et de tajwid pour femmes le mardi matin</strong>. Pour lire à votre rythme, la mosquée du Mirail ouvre gratuitement sa bibliothèque Savoir &amp; Cultures, avec des créneaux distincts pour les familles, les femmes et les hommes.</p>
   <Illustration img={cover} hero />
   <h2>À Bellefontaine : quels cours à la mosquée As-Salam ?</h2>
   <p>Les cours ont lieu au <strong>1 impasse de Londres, 31100 Toulouse</strong>, près du métro Bellefontaine (ligne A). Le <a href={asSalam + '/acces-plan/'}>plan d’accès de la mosquée</a> indique aussi les arrêts de bus proches. Retrouvez son adresse et l’itinéraire sur la <Link href="/fiches/778b6502-d519-4634-9511-fca22b96a321/mosquee-as-salam-de-toulouse">fiche Al-Wasil</Link>.</p>
   <h3>Pour les enfants : arabe, Coran et instruction religieuse</h3>
   <p>Le <a href={asSalam + '/inscription-enfant/'}>formulaire 2026–2027</a> permet de sélectionner le samedi ou le dimanche, de 9 h à 12 h ou de 13 h 30 à 16 h 30. La cotisation annoncée est de <strong>280 € par élève pour l’année</strong>, avec possibilité de régler en quatre mensualités de 70 € par chèque ou prélèvement. Une réduction de 100 € est indiquée pour le troisième enfant et les suivants. Comme le formulaire concerne une rentrée déjà passée, passez par le <a href={asSalam + '/cours-conferences/'}>programme officiel</a> pour joindre l’accueil avant de prévoir une arrivée en cours d’année.</p>
   <Illustration img={materials} />
   <h3>Pour les adultes : tajwid, mémorisation ou autres enseignements</h3>
   <p>Le mardi de <strong>9 h à 12 h</strong>, le programme femmes prévoit 1 h 30 de tajwid et de Coran et 1 h 30 d’arabe, avec des groupes débutant et intermédiaire. Pour travailler la mémorisation du Coran, la mosquée publie deux formulaires distincts, dans la section « Inscriptions aux cours de mémorisation du Coran » de son <a href={asSalam + '/cours-conferences/'}>programme officiel</a>. Celui-ci présente aussi, pour les hommes, des séances de Coran le week-end et de jurisprudence islamique le vendredi et le samedi soir, calées sur les prières.</p>
   <h2>Au Mirail : quand aller à la bibliothèque Savoir &amp; Cultures ?</h2>
   <p>Ce n’est pas un cours : vous pouvez consulter sur place des ouvrages en arabe et en français, notamment sur le Coran, la langue arabe et l’histoire islamique. La salle se trouve au premier étage, côté minaret, au <strong>1 place Édouard-Bouillères, 31100 Toulouse</strong>.</p>
   <ul>
    <li><strong>Mercredi, 14 h–17 h :</strong> enfants de 6 à 12 ans accompagnés de leur mère.</li>
    <li><strong>Vendredi, 15 h–17 h, et samedi, 14 h–17 h :</strong> femmes adultes.</li>
    <li><strong>Dimanche, 14 h–17 h :</strong> hommes adultes.</li>
   </ul>
   <p>L’entrée est gratuite. Retrouvez l’accès et les permanences sur <a href={mirail}>la page Savoir &amp; Cultures</a>, ou ouvrez la <Link href="/fiches/d788c52a-7a88-4f03-94a9-bc5514f3ae45/mosquee-du-mirail-a-toulouse">fiche de la mosquée du Mirail</Link> pour préparer votre trajet.</p>
   <Illustration img={family} compact />
   <p>Vous cherchez une autre matière, un autre horaire ou une autre commune ? Consultez <Link href="/education">les cours et instituts référencés par Al-Wasil</Link>.</p>
   <p style={{ color: '#555', fontSize: '0.875rem' }}>Programmes, formulaire et horaires vérifiés le 12 décembre 2026 sur les sites des deux mosquées.</p>
  </article>
 );
}
