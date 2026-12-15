import { emergencySolidarityCards } from '@/lib/emergency-rubric-cards';
import { isCatalogQuotaError } from '@/lib/emergency-catalog-dec14';
import { getNearbyLocations } from '@/lib/public-nearby';
import { getPublicListingLinks } from '@/lib/public-listing-details';
import {
  getCagnottes,
  getInitiatives,
  getVisiteMalades,
  getVoyagesHumanitaires,
  getAssociations,
} from '@/lib/db-queries';
import SolidarityClient from './SolidarityClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Solidarité musulmane : cagnottes, maraudes et associations',
  description: 'Retrouvez des cagnottes en cours, des maraudes, des associations et des missions humanitaires. Consultez les sources officielles pour donner ou devenir bénévole.',
  alternates: { canonical: 'https://al-wasil.fr/solidarity' },
  openGraph: { title: 'Solidarité musulmane | Al-Wasil', description: 'Initiatives, associations et collectes avec leurs modalités.', url: 'https://al-wasil.fr/solidarity', type: 'website' },
};

// New associations and initiatives should appear immediately after publication.
export const dynamic = 'force-dynamic';

export default async function SolidarityPage() {
  try { return await liveSolidarity(); } catch (error) {
    if (!isCatalogQuotaError(error)) throw error;
    return <SolidarityClient {...emergencySolidarityCards()} voyagesHumanitaires={[]} locations={{}} partialCatalogue />;
  }
}

async function liveSolidarity() {
  const [cagnottes, initiatives, visiteMalades, voyagesHumanitaires, associations, listings, eventListings] =
    await Promise.all([
      getCagnottes(true),
      getInitiatives(),
      getVisiteMalades(),
      getVoyagesHumanitaires(),
      getAssociations(),
      getPublicListingLinks('solidarity'),
      getPublicListingLinks('event'),
    ]);

  const maraudes = initiatives.filter(item => item.type === 'maraude');
  const [solidarityLocations, eventLocations] = await Promise.all([
    getNearbyLocations('solidarity', [...maraudes, ...associations].map(item => item.id)),
    getNearbyLocations('event', maraudes.filter(item => Boolean(eventListings[item.id])).map(item => item.id)),
  ]);
  return (
    <SolidarityClient
      cagnottes={cagnottes}
      initiatives={initiatives}
      visiteMalades={visiteMalades}
      voyagesHumanitaires={voyagesHumanitaires}
      associations={associations}
      locations={{ ...solidarityLocations, ...eventLocations }}
      listingLinks={{ ...eventListings, ...listings }}
    />
  );
}
