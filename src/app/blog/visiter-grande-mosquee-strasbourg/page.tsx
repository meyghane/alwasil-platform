import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

const title = "Visiter la Grande Mosquée de Strasbourg : adresse, accès et horaires";
const description = "Préparez votre visite au 6 rue Averroès : accès en bus, horaires à vérifier le jour même et contact pour les groupes.";
const url = 'https://al-wasil.fr/blog/visiter-grande-mosquee-strasbourg';
const date = '2026-12-13';
const cover = {"src":"/images/blog/visiter-grande-mosquee-strasbourg.webp","alt":"Une arche de pierre claire, au bord de l’eau, sous un ciel lilas.","width":1200,"height":630};
const materials = {"src":"/images/blog/premiere-visite-mosquee-chaussures.webp","alt":"Des chaussures rangées sur une étagère près d’un tapis violet.","width":960,"height":640};
const family = {"src":"/images/blog/preparer-visite-groupe-mosquee.webp","alt":"Un carnet ouvert et un crayon violet sur une table sombre.","width":720,"height":900};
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

export default function GuideVisiteGrandeMosqueeStrasbourg() {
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
    <p style={{ color: '#6540b5', fontWeight: 700 }}>Visites · Strasbourg (67)</p>
    <h1>{title}</h1>
    <p>Rédaction Al-Wasil · <time dateTime={date}>13 décembre 2026</time></p>
   </header>
   <p>La Grande Mosquée de Strasbourg se trouve au <strong>6 rue Averroès, 67100 Strasbourg</strong>. Elle indique sur <a href="https://mawaqit.net/fr/m/lagms">son canal Mawaqit</a> qu’elle est accessible à tous chaque jour autour de la prière du midi et jusqu’après la prière du soir. Pour organiser une visite de groupe, contactez d’abord le secrétariat. En transports, cherchez l’arrêt <strong>Lycée Pasteur</strong> dans le réseau CTS.</p>
   <Illustration img={cover} hero />
   <h2>À quelle heure venir ?</h2>
   <p>Pour choisir votre heure d’arrivée, ouvrez la rubrique « Votre mosquée vous informe » sur Mawaqit. La mosquée y annonce une ouverture 30 minutes avant le dhuhr, la prière du midi, et une fermeture après l’icha, la prière du soir. Sa page de contact donne un horaire fixe différent pour la réouverture en journée : si vous visez tout début de créneau, demandez confirmation au secrétariat avant de vous déplacer. Les horaires du secrétariat et des salles de prière ne sont pas les mêmes.</p>
   <p>Si vous venez surtout découvrir le lieu, choisissez plutôt un moment entre deux prières et attendez les indications de l’accueil avant d’entrer dans la salle. Pour la prière du vendredi, la mosquée annonce des prêches en arabe et en français sur sa <a href="https://www.mosquee-strasbourg.com/services/">page des services</a>.</p>
   <Illustration img={materials} />
   <h2>Comment organiser une visite avec une classe ou une association ?</h2>
   <p>Utilisez le <a href="https://www.mosquee-strasbourg.com/contact/">formulaire du secrétariat</a> ou le numéro public indiqué par la mosquée, <a href="tel:+33388221095">03 88 22 10 95</a>. Donnez le nombre de participants, leur âge s’il s’agit d’une classe et deux dates possibles. Demandez si le groupe peut être accompagné, le lieu du rendez-vous et les modalités d’accès si quelqu’un en a besoin. Une demande ne vaut pas confirmation de visite.</p>
   <Illustration img={family} compact />
   <h2>Où aller et que regarder sur place ?</h2>
   <p>Entrez le <strong>6 rue Averroès</strong> dans votre itinéraire : c’est l’adresse de la mosquée et de son parking, d’après la <a href="https://www.mosquee-strasbourg.com/visiter-la-gms/">page officielle de visite</a>. Avant de partir en bus, vérifiez le trajet pour l’arrêt Lycée Pasteur sur le <a href="https://cts-strasbourg.eu/fr/se-deplacer/infos-trafic">site de la CTS</a> plutôt que de vous fier à un ancien numéro de ligne.</p>
   <p>Le bâtiment actuel, inauguré en 2012, a été conçu par Paolo Portoghesi. Deux détails à repérer, là où l’accueil vous autorise à circuler : la coupole et les motifs de zellige, les petits carreaux de l’ornementation. Pour préparer des questions, consultez la <a href="https://www.mosquee-strasbourg.com/decouvrir-la-gms/">présentation de la mosquée</a> et la <a href="https://www.visit.alsace/sit/237000381-grande-mosquee/">notice de Visit Alsace</a>.</p>
   <p>Pour chercher un autre lieu de prière dans le Bas-Rhin, ouvrez l’<Link href="/lieux-priere">annuaire des lieux de prière Al-Wasil</Link>.</p>
   <p style={{ color: '#555', fontSize: '0.875rem' }}>Informations vérifiées le 13 décembre 2026 auprès des sources ci-dessus.</p>
  </article>
 );
}
