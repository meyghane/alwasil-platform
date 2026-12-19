import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

const title = '9 idées de cadeaux islamiques : livres, jeux et accessoires';
const description = 'Quatre livres repérés chez un libraire, un jeu de société, des cartes des noms d’Allah et trois cadeaux à écouter ou à utiliser au quotidien.';
const url = 'https://al-wasil.fr/blog/idees-cadeaux-islamiques-livres-jeux';
const date = '2026-12-19';
const [cover, reading, game] = [{"src":"/images/blog/cadeaux-islamiques-livres-jeux.webp","alt":"Un livre et un cadeau emballé sur une table sombre.","width":1200,"height":630},{"src":"/images/blog/lecture-cadeau-livre-enfant.webp","alt":"Des mains ouvrent un livre illustré sur une table claire.","width":960,"height":640},{"src":"/images/blog/jeu-questions-cadeau-famille.webp","alt":"Des mains déplacent des pions autour d’un jeu de société.","width":720,"height":720}] as const;
const socialImage = { ...cover, url: new URL(cover.src, url) };
export const metadata: Metadata = {
 title, description, alternates: { canonical: url },
 openGraph: { type: 'article', title, description, url, publishedTime: date, images: [socialImage] },
 twitter: { card: 'summary_large_image', title, description, images: [socialImage] },
};

type Figure = { src:string; alt:string; width:number; height:number };
function Illustration({ img, hero = false, compact = false }: { img: Figure; hero?: boolean; compact?: boolean }) {
 return <figure style={{ margin:'1.5rem auto', maxWidth:compact ? 360 : undefined }}>
  <Image {...img} sizes={compact ? '(max-width: 400px) calc(100vw - 32px), 360px' : '(max-width: 780px) calc(100vw - 32px), 748px'} priority={hero} loading={hero ? undefined : 'lazy'} style={{ width:'100%', height:'auto', borderRadius:12, display:'block' }} />
  <figcaption style={{color:'#555', fontSize:'.8rem'}}>Illustration Al-Wasil, non représentative des produits.</figcaption>
 </figure>;
}

export default function GuideCadeauxIslamiques() {
 const schema = {
  '@context':'https://schema.org','@type':'BlogPosting',headline:title,description,
  mainEntityOfPage:url,datePublished:date,dateModified:date,inLanguage:'fr-FR',
  image:[cover,reading,game].map(image => new URL(image.src,url).href),
  author:{'@type':'Organization',name:'Rédaction Al-Wasil',url:'https://al-wasil.fr/blog'},
  publisher:{'@type':'Organization',name:'Al-Wasil',url:'https://al-wasil.fr/'},
 };
 return <article className="container" style={{ maxWidth:780,padding:'2rem 1rem 4rem',lineHeight:1.7 }}>
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html:JSON.stringify(schema).replace(/</g,'\\u003c') }} />
  <nav aria-label="Fil d’Ariane"><Link href="/blog">← Le blog Al-Wasil</Link></nav>
  <header style={{margin:'1.25rem 0'}}>
   <p style={{color:'#6540bf',fontWeight:700}}>Culture et livres</p>
   <h1 style={{lineHeight:1.2}}>{title}</h1>
   <p>Rédaction Al-Wasil · <time dateTime={date}>19 décembre 2026</time></p>
  </header>
  <p>Pour un petit budget, choisis un recueil d’invocations de poche ou une histoire à lire à un enfant. Autour de 20 €, un jeu de questions ou des cartes à réviser à deux durent plus longtemps qu’un cadeau qu’on ouvre une seule fois. Voici neuf idées pour le Ramadan ou pour faire plaisir à un autre moment de l’année.</p>
  <Illustration img={cover} hero />
  <p>Les quatre livres ont été repérés le 18 décembre dans les <a href="https://www.maktaba-alikhlas.com/meilleures-ventes?q=Cat%C3%A9gories-Librairie">meilleures ventes de Maktaba Al Ikhlas</a>, avec le <a href="https://www.maktaba-alikhlas.com/meilleures-ventes?q=Cat%C3%A9gories-Librairie%2FMarque-Edition+Muslim+Kid">filtre MuslimKid</a> pour le titre jeunesse. Le libraire ne publie ni volumes ni période : ce n’est pas un classement des ventes en France. Les autres idées sont une sélection de la rédaction. Prix affichés lors de la consultation, hors livraison.</p>
  <h2>Moins de 10 € : un livre qu’on ouvre facilement</h2>
  <h3>1. Le Rappel authentique, Sahih Al-Adhkar, 3,50 €</h3>
  <p>Un <a href="https://www.maktaba-alikhlas.com/bilingue/34-les-invocations-authentiques-sheikh-al-albani.html">recueil bilingue au format de poche</a> pour retrouver une invocation au réveil, en fin de journée ou avant de dormir.</p>
  <h3>2. L’Essentiel de la vie du Prophète, An-Nawawi, 6,50 €</h3>
  <p>Cette <a href="https://www.maktaba-alikhlas.com/autour-du-prophete-/91-l-essentiel-de-la-vie-du-prophete-sheikh-an-nawawi.html">courte biographie en français</a> convient si la personne souhaite découvrir la vie du Prophète sans commencer par un ouvrage volumineux.</p>
  <h3>3. Les Secrets de la prière, Ibn Al-Qayyim, 6,50 €</h3>
  <p>Un <a href="https://www.maktaba-alikhlas.com/livres-francais/218-les-secrets-de-la-priere-ibn-al-qayyim.html">livre sur le sens des étapes de la prière</a> pour quelqu’un qui connaît déjà les gestes. Pour une personne qui les apprend, un guide pratique sera plus utile.</p>
  <h3>4. L’Histoire du Prophète Muhammad, 3 à 6 ans, 9,90 €</h3>
  <p>La <a href="https://www.maktaba-alikhlas.com/363-le-prophete-">version MuslimKid pour les 3 à 6 ans</a> se prête à une lecture à voix haute. Vérifie la tranche d’âge : une version destinée aux 7 à 12 ans existe aussi.</p>
  <Illustration img={reading} />
  <h2>Autour de 20 € : un jeu ou des cartes à partager</h2>
  <h3>5. Deeny Quest, 19,90 €</h3>
  <p>Le <a href="https://qamaris.fr/products/deeny-quest">jeu de société d’Osratouna</a> propose des questions sur le Coran, les prophètes et les bonnes manières. Les cartes sont organisées par âge, pratique quand les enfants n’ont pas tous le même niveau.</p>
  <h3>6. Coffret Les 99 Noms d’Allah, 19,70 €</h3>
  <p>Les <a href="https://deen-essential.com/products/cartes-les-99-noms-d-allah">cartes de Deen Essential</a> réunissent écriture arabe, transcription et sens en français. Tu peux en tirer une et la revoir avec quelqu’un : ce n’est pas un jeu de plateau.</p>
  <Illustration img={game} compact />
  <h2>Trois idées sans livre : écouter, se réveiller ou compter</h2>
  <h3>7. Le Nounours Salah</h3>
  <p>La boutique présente cette <a href="https://www.maktaba-abou-ayoub.com/produit/nounours-salah-peluche-educative-et-veilleuse-coranique/">peluche éducative</a> dès 3 ans, avec explications en français et sourates courtes en arabe. Les trois piles AA ne sont pas incluses.</p>
  <h3>8. La veilleuse-réveil coranique du P’tit Mooslim</h3>
  <p>Ce <a href="https://boutique-salam.fr/veilleuse-coranique/825-la-veilleuse-reveil-coranique-du-p-tit-mooslim-.html">réveil</a> combine une alarme et une sélection de sourates : vérifie la liste si tu cherches une récitation en particulier.</p>
  <h3>9. Une bague compteur de dhikr</h3>
  <p>La <a href="https://iqibla.com/products/zikr-ring-ez">Zikr Ring EZ</a> permet de compter les répétitions au toucher. Vérifie la taille avant d’offrir une bague.</p>
  <h2>Où feuilleter ou retirer un livre ?</h2>
  <p>Maktaba Al Ikhlas affiche un retrait de commande à Neuilly-sur-Marne. Vérifie les modalités avant de te déplacer. Pour chercher un livre près de chez toi, consulte <Link href="/librairies">l’annuaire des librairies d’Al-Wasil</Link>.</p>
 </article>;
}
