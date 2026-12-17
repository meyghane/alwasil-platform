import 'server-only';

import type { Event, EventCategory } from '@/data/events';
import type { Institut } from '@/data/institutes';
import type { Cagnotte, CagnotteCategory, Initiative, Association, VisiteMalade } from '@/data/solidarity';
import { emergencyListings } from './emergency-catalog-dec14';

type Listings = ReturnType<typeof emergencyListings>;
const links = (rows: Listings) => Object.fromEntries(rows.map(row => [row.id, row.path]));

// Adapt only the approved public emergency selection to the normal presentation.
// Don't use the old seed data, invent missing values, or vary the canonical URLs.
const eventCategories: Record<string, EventCategory> = {
  'session-semestrielle-2027-pour-adultes-debutants-bobigny': 'cours',
  'stage-d-initiation-a-la-lecture-du-coran-massy': 'cours',
  'vive-la-langue-arabe-conference-et-initiation-a-tourcoing': 'conference',
  'assise-entre-femmes-a-la-mosquee-de-massy': 'conference',
  'les-epreuves-a-la-lumiere-du-coran-et-des-recits-prophetiques-a-bagnolet': 'conference',
  'la-question-palestinienne-au-regard-de-l-histoire-a-massy': 'conference',
  'maraude-benevole-avec-sahbi-mon-ami-a-lyon-le-19-decembre': 'maraude',
  'hu-maraude-participer-a-la-distribution-de-repas-a-strasbourg-le-15-decembre': 'maraude',
  'avicenne-dialectique-et-theologie-du-kalam-a-paris': 'conference',
  'avicenne-et-le-canon-de-la-medecine-conference-a-paris': 'conference',
  'le-mariage-dans-le-coran-othmane-aissaoui-lille': 'conference',
  'revision-du-juz-amma-pour-les-10-14-ans-a-villepinte': 'jeunesse',
  'hifdh-talk-club-retrouver-sa-motivation-dans-l-apprentissage-du-coran-a-quetigny': 'cours',
  'patrimoine-intellectuel-de-l-islam-en-france-strasbourg': 'conference',
};

export function emergencyAgendaCards() {
  const rows = emergencyListings('event');
  const events = rows.flatMap((row): Event[] => row.date ? [{
    id: row.id, title: row.title, category: eventCategories[row.slug] ?? 'autre',
    date: row.date, endDate: row.endDate, timeStart: row.timeStart, timeEnd: row.timeEnd,
    location: row.location, address: row.address, city: row.city, department: row.department,
    organizer: row.organizer, organizerUrl: row.source, description: row.description, tags: [],
    format: row.eventFormat ?? 'presentiel', registrationUrl: row.registration || undefined,
    isFree: row.price === 'Gratuit', price: row.price,
  }] : []);
  return { events, detailLinks: links(rows) };
}

const courses: Record<string, Institut['courses']> = {
  'ela-tarbiyah-bobigny': ['arabe', 'coran', 'tajwid'],
  'mosquee-de-massy': ['arabe'],
  'mosquee-as-salam-de-toulouse': ['arabe', 'coran'],
  'institut-clemence-cursus-soukoun-mosquee-de-woippy': ['sciences-islamiques'],
  'donne-moi-un-signe-paca-cours-adaptes-aux-personnes-sourdes-a-marseille': ['arabe', 'sciences-islamiques'],
  'institut-lumiere-sur-lumiere': ['arabe', 'coran', 'sciences-islamiques'],
  'islam-guadeloupe-cours-d-arabe-en-ligne': ['arabe', 'coran', 'tajwid'],
};
const formats: Record<string, Institut['format']> = {
  'institut-clemence-cursus-soukoun-mosquee-de-woippy': ['presentiel', 'distanciel'],
  'institut-lumiere-sur-lumiere': ['distanciel'],
  'islam-guadeloupe-cours-d-arabe-en-ligne': ['distanciel'],
};

export function emergencyEducationCards() {
  const rows = emergencyListings('institute');
  const instituts = rows.map((row): Institut => ({
    id: row.id, name: row.title,
    type: row.categoryPath === '/lieux-priere' ? 'mosquee'
      : formats[row.slug]?.length === 1 && formats[row.slug][0] === 'distanciel' ? 'en-ligne' : 'institut',
    address: row.address, city: row.city, department: row.department,
    website: row.source, courses: courses[row.slug] ?? [], audience: [],
    format: formats[row.slug] ?? (row.address ? ['presentiel'] : []),
    description: row.description, tags: [], verified: true,
  }));
  return { instituts, listingLinks: links(rows) };
}

const fundCategories: Record<string, CagnotteCategory> = {
  'ummanite-urgence-gaza-3-eau-potable-pour-tous': 'palestine',
  'life-ong-grand-froid-repas-et-kits-d-hiver-en-france': 'urgence',
  'soutenir-l-ecole-louqman-a-nanterre': 'education',
  'future-mosquee-de-pontault-combault-acquisition-du-terrain': 'mosquee',
  'construction-de-la-mosquee-de-tours-nord': 'mosquee',
  'soutenir-la-construction-de-la-nouvelle-mosquee-as-salam-a-toulouse': 'mosquee',
  'fonds-pour-l-eau-puits-et-forages': 'eau-puits',
  'urgence-hiver-2026-2027-kits-et-aide-contre-le-froid': 'urgence',
};

export function emergencySolidarityCards() {
  const rows = emergencyListings('solidarity');
  const cagnottes = rows.flatMap((row): Cagnotte[] => {
    const category = fundCategories[row.slug];
    if (!category) return [];
    const url = row.registration || row.source;
    const host = new URL(url).hostname;
    const platform = /(^|\.)helloasso\.com$/.test(host) ? 'helloasso' : /(^|\.)launchgood\.com$/.test(host) ? 'launchgood' : 'direct';
    return [{ id: row.id, title: row.title, organizer: row.organizer, platform, url,
      description: row.description, category, currency: 'EUR',
      country: row.slug === 'ummanite-urgence-gaza-3-eau-potable-pour-tous' ? 'Palestine' : undefined,
      imageKeyword: 'solidarite',
      verified: true }];
  });
  const initiatives = rows.flatMap((row): Initiative[] => row.solidarityKind === 'maraude' || row.solidarityKind === 'action' ? [{
    id: row.id, title: row.title, type: row.solidarityKind, organizer: row.organizer, city: row.city,
    department: row.department, description: row.description, contactUrl: row.source,
    imageKeyword: 'volunteer food distribution night', tags: [], recurring: row.solidarityKind === 'maraude',
  }] : []);
  const visiteMalades = rows.flatMap((row): VisiteMalade[] => row.solidarityKind === 'visit' ? [{
    id: row.id, title: row.title, lieu: row.city ? 'Établissements du Val-de-Marne' : 'Selon la demande',
    typeLieu: 'hopital', organizer: row.organizer, city: row.city, department: row.department,
    description: row.description, contactUrl: row.source, tags: [], recurring: false,
  }] : []);
  const associations = rows.flatMap((row): Association[] => row.solidarityKind === 'association' ? [{
    id: row.id, name: row.title, description: row.description, domaine: 'humanitaire',
    url: row.source, national: true, logoEmoji: '', tags: [],
  }] : []);
  return { cagnottes, initiatives, visiteMalades, associations, listingLinks: links(rows) };
}
