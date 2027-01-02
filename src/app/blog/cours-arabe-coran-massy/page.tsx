import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

const title = "Cours d’arabe et de Coran à Massy : que choisir et comment s’inscrire ?";
const description = "À la mosquée de Massy, compare les cours d’arabe et de Coran de Convergence : âge, niveau, tarifs affichés et démarches d’inscription.";
const url = 'https://al-wasil.fr/blog/cours-arabe-coran-massy';
const date = '2026-12-17';
const cover = {"src": "/images/blog/cours-arabe-massy-classe.webp", "alt": "Des tables et un cahier dans une salle de cours éclairée.", "width": 1200, "height": 630};
const classroom = {"src": "/images/blog/massy-apprendre-arabe-cahiers.webp", "alt": "Un crayon et des cahiers d’apprentissage vus du dessus.", "width": 720, "height": 720};
const planning = {"src": "/images/blog/massy-preparer-inscription-cours.webp", "alt": "Des mains tournent une page sur un bureau près d’une tasse.", "width": 720, "height": 900};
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

export default function GuideCoursArabeCoranMassy() {
 const schema = {
  '@context': 'https://schema.org', '@type': 'BlogPosting', headline: title, description,
  mainEntityOfPage: url, datePublished: date, dateModified: date, inLanguage: 'fr-FR',
  image: [cover.src, classroom.src, planning.src].map(path => new URL(path, url).href),
  author: { '@type': 'Organization', name: 'Rédaction Al-Wasil', url: 'https://al-wasil.fr/blog' },
  publisher: { '@type': 'Organization', name: 'Al-Wasil', url: 'https://al-wasil.fr/' },
 };
 return (
  <article className="container" style={{ maxWidth: 780, padding: '2rem 1rem 4rem', lineHeight: 1.7 }}>
   <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
   <nav aria-label="Fil d’Ariane"><Link href="/blog">← Le blog Al-Wasil</Link></nav>
   <header style={{ margin: '1.25rem 0' }}>
    <p style={{ color: '#6540b5', fontWeight: 700 }}>Apprentissage · Massy (91)</p>
    <h1>{title}</h1>
    <p>Rédaction Al-Wasil · <time dateTime={date}>17 décembre 2026</time></p>
   </header>
   <p>À la mosquée de Massy, au <strong>123 avenue de Paris</strong>, l’association Convergence propose des cours d’arabe dès 6 ans et des groupes pour adultes dès 16 ans. Pour travailler la lecture ou la récitation du Coran, l’école propose un cursus distinct, avec des groupes par niveau.</p>
   <Illustration img={cover} hero />
   <h2>Pour apprendre l’arabe : choisir selon l’âge et le niveau</h2>
   <p>Le <a href="https://www.mosquee-massy.fr/convergence">planning de Convergence</a> distingue le préparatoire dès 6 ans, l’initiation pour les collégiens dès 11 ans et les groupes d’adultes dès 16 ans. Le planning affiche <strong>170 €</strong> pour le préparatoire et les groupes adultes de deux heures par semaine, et <strong>340 €</strong> pour plusieurs niveaux enfants de quatre heures par semaine. Les durées et tarifs varient selon le groupe : repère d’abord le niveau qui te concerne dans le tableau de l’association.</p>
   <Illustration img={classroom} compact />
   <h2>Pour apprendre à réciter : regarder le cursus Coran et tajwid</h2>
   <p>Le <a href="https://www.mosquee-massy.fr/index.php/couranCours">programme de Coran</a> comporte des groupes adultes et ados, du niveau débutant au niveau avancé, ainsi que des parcours de tajwid et de mémorisation. Si tu veux surtout corriger ta prononciation, cherche un groupe qui travaille la récitation plutôt que de choisir automatiquement le cours d’arabe. Les deux inscriptions sont distinctes.</p>
   <Illustration img={planning} compact />
   <h2>Quand s’inscrire ?</h2>
   <p>Pour l’arabe des 6–16 ans, Convergence renvoie à ses portes ouvertes annuelles et prévoit une liste d’attente si le groupe est plein. Pour le cursus Coran, l’école précise qu’elle ne prend pas d’inscriptions en cours d’année. Pour un groupe adulte d’arabe, utilise le contact indiqué dans le planning pour demander la prochaine ouverture. Avant de te déplacer, vérifie le créneau, le montant et les places auprès de l’association.</p>
   <p>Retrouve <Link href="/fiches/ecd5e689-e6ba-4757-a2ad-e9b34b498b09/mosquee-de-massy">la fiche de la mosquée de Massy</Link> ou compare avec les <Link href="/education">autres cours d’arabe et de Coran</Link>.</p>
   <p style={{ color: '#555', fontSize: '0.875rem' }}>Informations vérifiées le 17 décembre 2026.</p>
  </article>
 );
}
