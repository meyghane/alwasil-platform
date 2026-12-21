import Link from 'next/link';
import { emergencyEducationCards } from '@/lib/emergency-rubric-cards';
import { isCatalogQuotaError } from '@/lib/emergency-catalog-dec14';
import { getNearbyLocations } from '@/lib/public-nearby';
import { getPublicLearningSessions, getPublicListingLinks } from '@/lib/public-listing-details';
import { getInstituts } from '@/lib/db-queries';
import { parisDay } from '../events/agendaDates';
import LearningSessions from '@/components/LearningSessions';
import EducationClient from './EducationClient';
import LearningDirectoryNav from './LearningDirectoryNav';
import PageHeader from '@/components/PageHeader';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cours d’arabe, Coran et sciences islamiques',
  description: 'Recherchez des instituts, mosquées et cours d’arabe, de Coran ou de sciences islamiques par ville, département et format, en présentiel ou à distance.',
  alternates: { canonical: 'https://al-wasil.fr/education' },
  openGraph: { title: 'Cours d’arabe, Coran et sciences islamiques | Al-Wasil', description: 'Recherchez des instituts et cours par ville, département et format.', url: 'https://al-wasil.fr/education', type: 'website' },
};

// Les validations éditoriales doivent devenir visibles dès la publication.
export const dynamic = 'force-dynamic';

type EducationParams = { format?: string | string[]; vue?: string | string[] };

export default async function EducationPage({ searchParams }: { searchParams: Promise<EducationParams> }) {
  const params = await searchParams;
  if (params.vue === 'stages') {
    const sessions = await getPublicLearningSessions();
    return <>
      <PageHeader title="Apprentissage" titleAr="عِلْم" description="Stages et formations à venir, en ligne et près de chez vous." color="#7652CA" emoji="" />
      <div className="container" style={{ maxWidth: '1000px', padding: '1.5rem 1rem 3rem' }}>
        <LearningDirectoryNav active="stages" />
        {sessions.length ? <LearningSessions sessions={sessions} today={parisDay(new Date())} /> :
          <section aria-label="Prochains stages et formations" style={{ padding: '1.25rem', border: '1px solid #e7e5e4', borderRadius: 16 }}>
            <h2>Prochains stages et formations</h2>
            <p>Aucune prochaine session n’est affichée pour le moment.</p>
          </section>}
      </div>
    </>;
  }
  const initialDepartment = params.format === 'en-ligne' ? '00' : 'Tout';
  try {
    const [instituts, listingLinks] = await Promise.all([getInstituts(true), getPublicListingLinks('institute')]);
    const locations = await getNearbyLocations('institute', instituts.map(item => item.id));
    return <><EducationClient key={initialDepartment} initialDepartment={initialDepartment} instituts={instituts} locations={locations} listingLinks={listingLinks} /><EducationQuestions /></>;
  } catch (error) {
    if (!isCatalogQuotaError(error)) throw error;
    const { instituts, listingLinks } = emergencyEducationCards();
    return <>
      <p role="status" style={{ maxWidth: '75rem', margin: '1rem auto', padding: '.6rem 1rem', color: '#57534e' }}>Affichage temporaire : seules les fiches rétablies sont visibles. Certaines recherches et certains filtres peuvent donner des résultats incomplets.</p>
      <EducationClient initialDepartment={initialDepartment} instituts={instituts} locations={{}} listingLinks={listingLinks} />
      <EducationQuestions />
    </>;
  }
}

function EducationQuestions() {
  return (
    <section className="container" aria-labelledby="education-questions" style={{ maxWidth: '75rem', padding: '0 1rem 2.5rem' }}>
      <h2 id="education-questions">Questions fréquentes sur les cours</h2>
      <dl>
        <dt><strong>Comment savoir si un cours accepte les débutants ?</strong></dt>
        <dd style={{ margin: '0.35rem 0 1.15rem' }}>Ouvre la fiche et regarde le niveau ou le public indiqué. Si le niveau n’est pas précisé, demande confirmation à l’institut avant de t’inscrire.</dd>
        <dt><strong>Où trouver les cours à distance ?</strong></dt>
        <dd style={{ margin: '0.35rem 0 1.15rem' }}><Link href="/education?format=en-ligne">Voir les cours et instituts en ligne</Link>. Pour une formation à date fixe, regarde aussi les <Link href="/education?vue=stages">stages et formations à venir</Link>.</dd>
        <dt><strong>Où vérifier le prix et les inscriptions ?</strong></dt>
        <dd style={{ margin: '0.35rem 0 0' }}>La fiche affiche le tarif quand l’organisme l’a communiqué. Vérifie auprès de lui que les inscriptions sont encore ouvertes avant de payer ou de te déplacer.</dd>
      </dl>
    </section>
  );
}
