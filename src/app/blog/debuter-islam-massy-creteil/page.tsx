import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

const title = "Débuter en islam près de Paris : deux adresses à Massy et Créteil";
const description = "Où trouver un premier cours ou poser ses questions sur l’islam ? Deux mosquées en Île-de-France proposent un accueil à Massy et des ateliers gratuits à Créteil.";
const url = "https://al-wasil.fr/blog/debuter-islam-massy-creteil";
const cover = { src: "/images/blog/debuter-islam-massy-creteil.webp", alt: "Cahier ouvert et deux fauteuils devant des arches stylisées.", width: 1200, height: 630 };
const socialImage = { url: new URL(cover.src, url), width: cover.width, height: cover.height, alt: cover.alt };
const socialTitle = 'Débuter en islam près de Paris : deux adresses';
const socialDescription = 'À Massy, un premier contact. À Créteil, des ateliers gratuits.';

export const metadata: Metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { type: 'article', title: socialTitle, description: socialDescription, url, publishedTime: '2026-12-04', images: [socialImage] },
  twitter: { card: 'summary_large_image', title: socialTitle, description: socialDescription, images: [socialImage] },
};

export default function GuideDebutantsMassyCreteil() {
  return <article className="container" style={{ maxWidth: 780, padding: '2rem 1rem 4rem', lineHeight: 1.7 }}>
    <nav aria-label="Fil d’Ariane"><Link href="/blog">← Le blog Al-Wasil</Link></nav>
    <header style={{ margin: '1.25rem 0' }}>
      <h1>{title}</h1>
      <p>Al-Wasil · <time dateTime="2026-12-04">4 décembre 2026</time></p>
    </header>
    <figure style={{ margin: '0 0 1.5rem' }}>
      <Image src={cover.src} alt={cover.alt} width={cover.width} height={cover.height} sizes="(max-width: 780px) calc(100vw - 32px), 748px" priority style={{ width: '100%', height: 'auto', borderRadius: 12, display: 'block' }} />
      <figcaption style={{ color: '#555', fontSize: '0.8rem' }}>Illustration générée pour Al-Wasil.</figcaption>
    </figure>
    <p>On n’a pas toujours envie de commencer par une grande conférence. Si tu as quelques questions ou que tu aimerais apprendre à prier, voici deux lieux où aller en Île-de-France, selon que tu préfères un premier échange individuel ou un atelier de groupe.</p>
    <h2>À Massy (91) : parler à quelqu’un avant de s’inscrire à un cours</h2>
    <p>Au <strong>123 avenue de Paris</strong>, la commission convertis accueille les personnes qui se renseignent sur l’islam et celles qui se sont déjà converties. Tu peux prendre contact sans t’engager à suivre un cursus. La mosquée annonce aussi un parcours « Mes premiers pas en Islam » pour adultes débutants et convertis, à raison d’un samedi par mois de 14 h à 18 h. La prochaine date n’étant pas indiquée, demande-la à la commission avant de te déplacer.</p>
    <p><Link href="/lieux-priere#mosquee-ecd5e689-e6ba-4757-a2ad-e9b34b498b09">Fiche Al-Wasil</Link> · <a href="https://www.mosquee-massy.fr/converts">Commission convertis</a> · <a href="https://www.mosquee-massy.fr/index.php/ahadith">Programme des cours</a></p>
    <h2>À Créteil (94) : essayer un atelier gratuit pour débutants</h2>
    <p>La mosquée Sahaba, <strong>4 rue Jean Gabin</strong>, propose des ateliers sur les bases de la foi et de la pratique musulmanes. Le site annonce un groupe femmes le samedi à 15 h 45, hors vacances scolaires, et un groupe hommes le dimanche, de 13 h 30 à 15 h 30 en hiver et de 14 h 30 à 16 h 30 en été. Les ateliers sont gratuits ; utilise le formulaire du groupe pour vérifier la prochaine séance, notamment autour des vacances.</p>
    <p><a href="https://mosquee-sahaba.fr/ateliers-debutants-femme/">Ateliers femmes</a> · <a href="https://mosquee-sahaba.fr/ateliers-debutants-homme/">Ateliers hommes</a> · <a href="https://mosquee-sahaba.fr/contact/">Adresse officielle</a></p>
    <p><strong>Tu hésites entre les deux ?</strong> Massy est un bon premier contact si tu préfères parler en tête-à-tête. Créteil est une option si tu veux apprendre en groupe de façon régulière. Tu peux simplement demander : « Je débute, est-ce que je peux venir à la prochaine séance, et où dois-je me présenter ? »</p>
    <p>Pour aller à ton rythme, retrouve le <Link href="/convertis">guide des convertis</Link> ou d’autres <Link href="/education">cours et instituts</Link>. Informations vérifiées auprès des sources publiques le 4 décembre 2026.</p>
  </article>;
}
