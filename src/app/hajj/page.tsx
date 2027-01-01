import { getHajjPackages } from '@/lib/public-catalog-queries';
import { toPublicOmraOffer } from '@/lib/public-omra-offer';
import HajjClient from './HajjClient';
import OmraDepartures from './OmraDepartures';

import type { Metadata } from 'next';

const canonical = 'https://al-wasil.fr/hajj';
const title = 'Omra au départ de France : dates, prix et guide Hajj';
const description = 'Comparez les départs Omra depuis la France : dates, prix par personne, vols, hôtels à Médine et à La Mecque et prestations. Retrouvez aussi les repères officiels pour le Hajj.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical },
  openGraph: { title: `${title} | Al-Wasil`, description, url: canonical, type: 'website' },
};

// Les offres sont modérées dans Neon et doivent apparaître juste après
// leur validation depuis Telegram ou l'admin.
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function HajjPage() {
  const hajjPackages = (await getHajjPackages()).map(toPublicOmraOffer);
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'CollectionPage', '@id': canonical + '#page', name: title, description, url: canonical, inLanguage: 'fr-FR', isPartOf: { '@id': 'https://al-wasil.fr/#website' } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://al-wasil.fr/' },
        { '@type': 'ListItem', position: 2, name: 'Hajj & Omra', item: canonical },
      ] },
    ],
  };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} /><HajjClient hajjPackages={hajjPackages} editorial={<OmraDepartures />} /></>;
}
