import EmergencyCatalog from '@/components/EmergencyCatalog';
import { isCatalogQuotaError } from '@/lib/emergency-catalog-dec14';
import { getNearbyLocations } from '@/lib/public-nearby';
import { getPublicListingLinks } from '@/lib/public-listing-details';
import { getInstituts } from '@/lib/db-queries';
import EducationClient from './EducationClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cours d’arabe, Coran et sciences islamiques | Al-Wasil',
  description: 'Recherchez des instituts, mosquées et cours d’arabe, de Coran ou de sciences islamiques par ville, département et format, en présentiel ou à distance.',
  alternates: { canonical: 'https://al-wasil.fr/education' },
  openGraph: { title: 'Cours d’arabe, Coran et sciences islamiques | Al-Wasil', description: 'Recherchez des instituts et cours par ville, département et format.', url: 'https://al-wasil.fr/education', type: 'website' },
};

// Les validations éditoriales doivent devenir visibles dès la publication.
export const dynamic = 'force-dynamic';

export default async function EducationPage({ searchParams }: { searchParams: Promise<{ format?: string | string[] }> }) {
  try { return await livePage({ searchParams }); } catch (error) {
    if (!isCatalogQuotaError(error)) throw error;
    return <EmergencyCatalog category="institute" />;
  }
}
async function livePage({ searchParams }: { searchParams: Promise<{ format?: string | string[] }> }) {
  const initialDepartment = (await searchParams).format === 'en-ligne' ? '00' : 'Tout';
  const [instituts, listingLinks] = await Promise.all([getInstituts(true), getPublicListingLinks('institute')]);
  const locations = await getNearbyLocations('institute', instituts.map(item => item.id));
  return <EducationClient key={initialDepartment} initialDepartment={initialDepartment} instituts={instituts} locations={locations} listingLinks={listingLinks} />;
}
