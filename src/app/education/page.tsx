import { emergencyEducationCards } from '@/lib/emergency-rubric-cards';
import { isCatalogQuotaError } from '@/lib/emergency-catalog-dec14';
import { getNearbyLocations } from '@/lib/public-nearby';
import { getPublicLearningSessions, getPublicListingLinks } from '@/lib/public-listing-details';
import { getInstituts } from '@/lib/db-queries';
import { parisDay } from '../events/agendaDates';
import LearningSessions from '@/components/LearningSessions';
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
    const { instituts, listingLinks } = emergencyEducationCards();
    const learningSessions = await getPublicLearningSessions();
    const initialDepartment = (await searchParams).format === 'en-ligne' ? '00' : 'Tout';
    return <><p role="status" style={{ maxWidth: '75rem', margin: '1rem auto', padding: '.6rem 1rem', color: '#57534e' }}>Affichage temporaire : seules les fiches rétablies sont visibles. Certaines recherches et certains filtres peuvent donner des résultats incomplets.</p><EducationClient initialDepartment={initialDepartment} instituts={instituts} locations={{}} listingLinks={listingLinks} learning={<LearningSessions sessions={learningSessions} today={parisDay(new Date())} />} /></>;
  }
}
async function livePage({ searchParams }: { searchParams: Promise<{ format?: string | string[] }> }) {
  const initialDepartment = (await searchParams).format === 'en-ligne' ? '00' : 'Tout';
  const [instituts, listingLinks, learningSessions] = await Promise.all([getInstituts(true), getPublicListingLinks('institute'), getPublicLearningSessions()]);
  const locations = await getNearbyLocations('institute', instituts.map(item => item.id));
  return <EducationClient key={initialDepartment} initialDepartment={initialDepartment} instituts={instituts} locations={locations} listingLinks={listingLinks} learning={<LearningSessions sessions={learningSessions} today={parisDay(new Date())} />} />;
}
