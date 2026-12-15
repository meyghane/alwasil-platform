import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

const title = "Livres sur l’islam à Mantes-la-Jolie : où chercher et emprunter";
const description = "Au Val Fourré ou en centre-ville, retrouve les adresses pour chercher un Coran imprimé, commander un livre ou emprunter gratuitement à Mantes-la-Jolie.";
const url = 'https://al-wasil.fr/blog/librairie-musulmane-mantes-la-jolie';
const date = '2026-12-15';
const cover = {"src": "/images/blog/livres-islam-mantes-la-jolie.webp", "alt": "Une pile de livres et un sac en toile près d’une vitrine.", "width": 1200, "height": 630};
const counter = {"src": "/images/blog/verifier-edition-livre-en-librairie.webp", "alt": "Des mains comparent un livre à une liste sur un comptoir.", "width": 960, "height": 640};
const library = {"src": "/images/blog/emprunter-livres-mediatheque-mantes.webp", "alt": "Deux livres et un sac devant les rayonnages d’une médiathèque.", "width": 720, "height": 900};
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

export default function GuideLivresMantesLaJolie() {
 const schema = {
  '@context': 'https://schema.org', '@type': 'BlogPosting', headline: title, description,
  mainEntityOfPage: url, datePublished: date, dateModified: date, inLanguage: 'fr-FR',
  image: [cover.src, counter.src, library.src].map(path => new URL(path, url).href),
  author: { '@type': 'Organization', name: 'Rédaction Al-Wasil', url: 'https://al-wasil.fr/blog' },
  publisher: { '@type': 'Organization', name: 'Al-Wasil', url: 'https://al-wasil.fr/' },
 };
 return (
  <article className="container" style={{ maxWidth: 780, padding: '2rem 1rem 4rem', lineHeight: 1.7 }}>
   <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
   <nav aria-label="Fil d’Ariane"><Link href="/blog">← Le blog Al-Wasil</Link></nav>
   <header style={{ margin: '1.25rem 0' }}>
    <p style={{ color: '#6540b5', fontWeight: 700 }}>Culture & livres · Mantes-la-Jolie (78)</p>
    <h1>{title}</h1>
    <p>Rédaction Al-Wasil · <time dateTime={date}>15 décembre 2026</time></p>
   </header>
   <p>À Mantes-la-Jolie, la librairie <strong>Tonnenx</strong> permet de chercher un <strong>livre sur l’islam ou une édition du Coran</strong> par titre ou par ISBN. Pour l’emprunter gratuitement, cherche-le dans le catalogue BIBLIOS GPS&amp;O : une seule carte donne accès à sept bibliothèques. Au Val Fourré, <strong>Bayan Shop</strong> indique une boutique place Georges-Clemenceau et publie un numéro pour demander une édition précise.</p>
   <Illustration img={cover} hero />
   <h2>Au Val Fourré : demander l’édition à la boutique</h2>
   <p>La <a href="https://www.bayan-shop.com/contact-us/">page de contact de Bayan Shop</a> donne les horaires suivants pour la boutique de la place Georges-Clemenceau : du <strong>mardi au dimanche, de 10 h à 19 h</strong>. Le rayon « Coran » du site comporte des enregistrements à télécharger ; une fiche audio ne confirme pas que la boutique a le livre imprimé en rayon.</p>
   <p>Avant de venir, appelle le <a href="tel:+33642873128">06 42 87 31 28</a> et indique le titre, la langue et le format : par exemple, « une traduction française avec le texte arabe en regard », ou un album jeunesse pour un âge précis. Si tu connais l’ISBN, donne-le : c’est le moyen le plus simple de distinguer deux éditions du même titre.</p>
   <Illustration img={counter} />
   <h2>En centre-ville : rechercher un titre avant de le commander</h2>
   <p>La librairie généraliste <strong>Tonnenx</strong>, au <strong>4 rue de Colmar</strong>, propose un <a href="https://www.librairie-tonnenx.com/advanced-search">catalogue avec recherche par titre</a>. Vérifie le résultat et l’indication de retrait du titre qui t’intéresse. Le délai de retrait indiqué pour un article en stock n’est pas un délai de commande pour un livre absent du rayon.</p>
   <h2>Emprunter gratuitement à Mantes-la-Jolie</h2>
   <p>Au Val Fourré, la <strong>médiathèque Louis-Aragon</strong>, place Pierre-Mendès-France, dispose d’un espace jeunesse. En centre-ville, la <strong>médiathèque Georges-Duhamel</strong> est au square Brieussel-Bourgeois. La <a href="https://www.manteslajolie.fr/loisirs-sorties-asso/culture/mediatheques">page des médiathèques de la Ville</a> donne les horaires des deux sites. Cherche par titre ou par auteur sur <a href="https://biblios.gpseo.fr/">BIBLIOS GPS&amp;O</a>, puis vérifie la bibliothèque qui détient l’exemplaire et si tu peux l’emprunter avec ta carte.</p>
   <Illustration img={library} compact />
   <p>La <a href="https://www.manteslajolie.fr/fileadmin/medias/LOISIRS_ET_SORTIES/Culture/mediatheque/A4_Fiche_Inscription_Adulte_DPD_2026_01.pdf">fiche d’inscription de la Ville</a> indique que la carte adulte est gratuite, valable un an et délivrée sur présentation d’une pièce d’identité. Elle ouvre le prêt dans sept bibliothèques. Tu peux rendre à Aragon un livre emprunté à Duhamel, et inversement. Pour un livre emprunté hors de Mantes-la-Jolie, rends-le à la bibliothèque qui te l’a prêté.</p>
   <p>Pour repérer d’autres adresses par ville, utilise l’<Link href="/librairies">annuaire des librairies d’Al-Wasil</Link>.</p>
   <p style={{ color: '#555', fontSize: '0.875rem' }}>Informations vérifiées le 15 décembre 2026. Les illustrations ne représentent pas les établissements cités.</p>
  </article>
 );
}
