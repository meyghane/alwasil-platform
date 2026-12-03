import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

const article = {
  "title": "Où trouver une conférence ou un événement musulman près de chez toi ?",
  "metaTitle": "Trouver une conférence ou un événement musulman près de chez soi",
  "description": "Trouve une conférence, un atelier ou une maraude près de chez toi avec l’agenda Al-Wasil. Vérifie le lieu, les horaires et les modalités d’inscription.",
  "cover": {
    "src": "/images/blog/trouver-conference-evenement-musulman.webp",
    "alt": "Public assistant à une conférence dans une salle associative",
    "width": 1200,
    "height": 630
  },
  "blocks": [
    {
      "type": "intro",
      "content": "Tu cherches une conférence sur l’islam, un atelier pour enfants ou une maraude pour donner un coup de main ? Dans l’agenda Al-Wasil, cherche ta ville ou ton département, puis choisis le type de rencontre qui t’intéresse. Si tu ne trouves rien près de chez toi, essaie un département voisin ou cherche « webinaire »."
    },
    {
      "type": "cta",
      "label": "Ouvrir l’agenda Al-Wasil",
      "href": "/events",
      "desc": "Conférences, rencontres et actions solidaires par ville ou département."
    },
    {
      "type": "h2",
      "content": "Les trois infos à vérifier avant de partir"
    },
    {
      "type": "ol",
      "items": [
        "La date et l’adresse exactes. Certains rendez-vous sont en ligne ; pour d’autres, l’adresse est communiquée après inscription.",
        "L’inscription. Une rencontre gratuite peut quand même nécessiter une réservation. Ouvre le lien de l’organisateur pour vérifier.",
        "Le public. Si tu viens avec des enfants, si c’est ta première conférence ou si tu cherches une rencontre réservée aux femmes, vérifie que l’annonce le précise."
      ]
    },
    {
      "type": "h2",
      "content": "Tu veux plutôt apprendre régulièrement ?"
    },
    {
      "type": "p",
      "content": "Si tu cherches des cours, regarde les instituts selon ta ville. Si tu préfères prendre contact avec une mosquée près de chez toi, demande à l’équipe si elle propose des conférences, des cours ou un accueil pour les personnes qui découvrent l’islam."
    },
    {
      "type": "resources",
      "items": [
        {
          "title": "Cours d’arabe, de Coran et instituts",
          "href": "/education",
          "description": "Compare les lieux et les formats d’apprentissage qui te conviennent."
        },
        {
          "title": "Annuaire des mosquées et lieux de prière",
          "href": "/lieux-priere",
          "description": "Trouve une mosquée près de chez toi et vérifie comment la joindre."
        }
      ]
    },
    {
      "type": "cta",
      "label": "Proposer une rencontre à l’agenda",
      "href": "/contact?type=evenement",
      "desc": "Ajoute la date, le lieu et un lien où les participants pourront retrouver les informations à jour."
    }
  ],
  "url": "https://al-wasil.fr/blog/trouver-conference-evenement-musulman",
  "date": "2026-12-03"
} as const;
const socialImage = { url: new URL(article.cover.src, article.url), width: article.cover.width, height: article.cover.height, alt: article.cover.alt };
export const metadata: Metadata = {
 title: article.metaTitle, description: article.description, alternates: { canonical: article.url },
 openGraph: { type: 'article', title: article.metaTitle, description: article.description, url: article.url, publishedTime: article.date, images: [socialImage] },
 twitter: { card: 'summary_large_image', title: article.metaTitle, description: article.description, images: [socialImage] },
};

export default function GuideEvenements() {
 return <article className="container" style={{ maxWidth: 780, padding: '2rem 1rem 4rem', lineHeight: 1.7 }}>
   <nav aria-label="Fil d’Ariane"><Link href="/blog">← Le blog Al-Wasil</Link></nav>
   <header style={{ margin: '1.25rem 0' }}>
    <h1>{article.title}</h1>
    <p>Al-Wasil · <time dateTime={article.date}>3 décembre 2026</time></p>
   </header>
   <figure style={{ margin: '0 0 1.5rem' }}>
    <Image src={article.cover.src} alt={article.cover.alt} width={article.cover.width} height={article.cover.height} sizes="(max-width: 780px) calc(100vw - 32px), 748px" priority style={{ width: '100%', height: 'auto', borderRadius: 12, display: 'block' }} />
    <figcaption style={{ color: '#555', fontSize: '0.8rem' }}>Illustration générée pour Al-Wasil.</figcaption>
   </figure>
   {article.blocks.map((block, i) => {
     switch (block.type) {
       case 'intro': case 'p': return <p key={i}>{block.content}</p>;
       case 'h2': return <h2 key={i} style={{ marginTop: '1.5rem', marginBottom: '.5rem' }}>{block.content}</h2>;
       case 'ol': return <ol key={i} style={{ paddingLeft: '1.5rem' }}>{block.items.map(item => <li key={item} style={{ marginBottom: '.45rem' }}>{item}</li>)}</ol>;
       case 'cta': return <p key={i} style={{ padding: '1rem', background: '#f0ebfa', borderRadius: 12 }}><Link href={block.href}><strong>{block.label}</strong></Link><br />{block.desc}</p>;
       case 'resources': return <ul key={i} style={{ paddingLeft: '1.25rem' }}>{block.items.map(item => <li key={item.href}><Link href={item.href}>{item.title}</Link> : {item.description}</li>)}</ul>;
     }
   })}
 </article>;
}
