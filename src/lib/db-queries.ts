import { db } from '@/db';
import { items, partners } from '@/db/schema';
import { assessHajjOfferReadiness } from '@/lib/hajj-offer-quality';
import { and, eq } from 'drizzle-orm';
import { withoutEmDashes } from '@/lib/typography';
import { editorialExclusionReason } from '@/lib/editorial-exclusions';

import type { Event } from '@/data/events';
import type { Institut } from '@/data/institutes';
import type { Librairie } from '@/data/librairies';
import type { JobOffer, TalentProfile } from '@/data/jobs';
import type {
  PraticienPsy,
  PraticienHijama,
  PraticienMedical,
  PraticienRoqya,
} from '@/data/sante';
import type {
  Cagnotte,
  Initiative,
  VisiteMalade,
  VoyageHumanitaire,
  Association,
} from '@/data/solidarity';
import type { HajjAgence, HajjPackage } from '@/data/hajj';

type Category = 'event' | 'job' | 'solidarity' | 'institute' | 'health' | 'library' | 'pool' | 'hajj' | 'justice';

// Le contenu original (tapé selon les types de src/data/*.ts) est conservé
// intact dans metadata.raw à la migration - on le relit tel quel ici pour
// que les composants existants n'aient rien à changer côté shape de données.
// Volume actuel < 200 lignes : filtrer le subType en JS plutôt qu'en SQL
// jsonb reste largement suffisant, à revoir si le volume grossit fortement.
export async function getRaw<T>(category: Category, subType: string, strict = false): Promise<T[]> {
  try { const rows = await db
    .select({ id: items.id, metadata: items.metadata, title: items.title, description: items.description, city: items.city, department: items.department, sourceUrl: items.sourceUrl })
    .from(items)
    .where(and(eq(items.category, category), eq(items.status, 'approved'), eq(items.isSpam, false)));

  return rows
    .filter((r) => {
      const metadata = (r.metadata as Record<string, unknown> | null) || {};
      const editorialExclusion = metadata.editorialExclusion as { excluded?: boolean } | undefined;
      if (editorialExclusion?.excluded === true) return false;
      if (metadata.requiresEnrichment === true) return false;
      const raw = (metadata.raw && typeof metadata.raw === 'object' ? metadata.raw : {}) as Record<string, unknown>;
      if (editorialExclusionReason({ category, subType: metadata.subType, type: raw.type, title: raw.title || raw.name || r.title, city: raw.city || raw.ville || r.city, address: raw.address || raw.adresse })) return false;
      const storedType = metadata.subType;
      // La page Apprentissage présente aussi les mosquées, mais leur thème
      // dépend du type réel de la fiche, pas de la catégorie SQL historique.
      if (category === 'institute' && subType === 'institut') return storedType === 'institut' || storedType === 'mosquee' || raw.type === 'mosquee';
      return storedType === subType;
    })
    .map((r) => {
      const metadata = (r.metadata || {}) as Record<string, unknown>;
      const raw = (metadata.raw && typeof metadata.raw === 'object' ? metadata.raw : {}) as Record<string, unknown>;
      // Les imports peuvent conserver certains champs dans la colonne items
      // plutôt que dans metadata.raw. On les fusionne sans écraser les détails
      // déjà enrichis dans la fiche originale.
      const publicRaw = Object.fromEntries(Object.entries(raw).filter(([key]) => !/^(metadata|source|sourceUrl|provenance|telegram_original|requires_enrichment|qualityScore|qualityBreakdown|verificationStatus|confidence|submittedBy|moderation|relevanceEvidence|adaptationEvidence|qualificationUrl|campaignStatusEvidence)$/i.test(key)));
      return withoutEmDashes({
        ...publicRaw,
        id: r.id,
        title: raw.title || r.title,
        description: raw.description || r.description,
        city: raw.city || r.city,
        department: raw.department || r.department,
        ...(category === 'hajj' ? { sourceUrl: raw.sourceUrl || r.sourceUrl } : {}),
      } as T);
  }); } catch (error) {
    if (strict) throw error;
    return [];
  }
}


export async function getEvents(strict = false) {
  const rows = (await getRaw<Event>('event', 'event', strict)).filter((event) => event.id !== 'ici-dj-lyss-2026');
  return rows;
}
export const getInstituts = (strict = false) => getRaw<Institut>('institute', 'institut', strict);
export async function getLibrairies(strict = false): Promise<Librairie[]> {
  const rows = await getRaw<Record<string, unknown>>('library', 'librairie', strict);
  const specialties: Array<[RegExp, Librairie['specialites'][number]]> = [
    [/coran|tafs[iî]r/i, 'coran-tafsir'], [/hadith/i, 'hadith'], [/fiqh|jurisprudence/i, 'fiqh'],
    [/arabe/i, 'arabe'], [/jeunesse|enfant/i, 'enfants'], [/histoire|biographie/i, 'histoire-islam'],
    [/spiritualit[eé]|foi|croyance/i, 'spiritualite'], [/fran[cç]ais/i, 'livres-francais'],
    [/v[eê]tement/i, 'vetements'], [/accessoire/i, 'accessoires'], [/parfum|huile/i, 'parfums-huiles'],
  ];
  return rows.map((row) => {
    const formats = Array.isArray(row.format) ? row.format.filter((value): value is string => typeof value === 'string') : [];
    const tags = Array.isArray(row.tags) ? row.tags.filter((value): value is string => typeof value === 'string') : [];
    const evidenceText = [row.description, ...tags].filter((value): value is string => typeof value === 'string').join(' ');
    const specialites = specialties.filter(([pattern]) => pattern.test(evidenceText)).map(([, value]) => value);
    const hours = Array.isArray(row.hours) ? row.hours.filter((value): value is string => typeof value === 'string').join('\n') : '';
    const address = typeof row.address === 'string' ? row.address : typeof row.adresse === 'string' ? row.adresse : '';
    const city = typeof row.ville === 'string' ? row.ville : typeof row.city === 'string' ? row.city : '';
    const online = formats.some((value) => /en ligne|vente en ligne|boutique en ligne/i.test(value));
    const physical = formats.some((value) => /boutique|retrait en boutique|physique/i.test(value));
    return {
      id: String(row.id || ''), name: String(row.name || row.title || ''),
      type: online && physical ? 'mixte' : online ? 'en-ligne' : 'physique',
      description: String(row.description || ''), adresse: address, ville: city,
      department: String(row.department || ''), horaires: String(row.horaires || hours),
      phone: typeof row.phone === 'string' ? row.phone : undefined,
      website: typeof row.website === 'string' ? row.website : undefined,
      maps: typeof row.maps === 'string' ? row.maps : undefined,
      specialites, langues: Array.isArray(row.langues) ? row.langues.filter((value): value is string => typeof value === 'string') : [],
      tags, online, livraison: row.livraison === true, featured: row.featured === true,
    } satisfies Librairie;
  });
}
export const getJobOffers = () => getRaw<JobOffer>('job', 'job_offer');
export const getTalentProfiles = () => getRaw<TalentProfile>('job', 'talent_profile');
export const getPsyProfiles = () => getRaw<PraticienPsy>('health', 'psy');
export const getHijamaProfiles = () => getRaw<PraticienHijama>('health', 'hijama');
export const getMedicalProfiles = () => getRaw<PraticienMedical>('health', 'medical');
export const getRoqyaProfiles = () => getRaw<PraticienRoqya>('health', 'roqya');
// Do not turn an unavailable justice enum/table into a convincing empty list.
// The public API must surface a database failure as 503 so callers can tell it
// apart from a category with no published resources.
export const getLegalResources = () => getRaw<Record<string, unknown>>('justice', 'legal_resource', true);
function officialInstagramUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !['instagram.com', 'www.instagram.com'].includes(url.hostname) ||
        url.username || url.password || url.port || !/^\/[A-Za-z0-9._]{1,30}\/?$/.test(url.pathname)) return;
    return 'https://www.instagram.com/' + url.pathname.replace(/^\/+|\/+$/g, '') + '/';
  } catch { return; }
}

export async function getCagnottes(strict = false) {
  // A public fundraiser needs an explicit active state. Missing deadlines or
  // counters are not evidence that a campaign is still running.
  const rows = await getRaw<Cagnotte>('solidarity', 'cagnotte', strict);
  return rows.filter((row) => row.isActive === true || row.campaignStatus === 'active')
    .map(row => ({ ...row, instagramUrl: officialInstagramUrl(row.instagramUrl) }));
}
export async function getInitiatives() {
  // A past date is not evidence of a new occurrence; never generate one from prose.
  const [initiatives, events] = await Promise.all([
    getRaw<Initiative>('solidarity', 'initiative'),
    getRaw<Record<string, unknown>>('event', 'event'),
  ]);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  // One event, one canonical page, also shown in Solidarité when explicitly classified.
  const crossListed = events.filter(row => row.solidarityType === 'maraude' && row.category === 'maraude' &&
    typeof row.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.date) && row.date >= today)
    .map((row): Initiative => ({
      id: String(row.id), type: 'maraude', title: String(row.title), description: String(row.description),
      organizer: String(row.organizer ?? ''), city: String(row.city ?? ''), department: String(row.department ?? ''),
      nextDate: String(row.date), recurring: false, imageKeyword: 'volunteer food distribution',
      tags: Array.isArray(row.tags) ? row.tags.filter((tag): tag is string => typeof tag === 'string') : [],
      contactUrl: typeof row.contactUrl === 'string' ? row.contactUrl : undefined,
    }));
  return [...initiatives.map(row => ({ ...row, instagramUrl: officialInstagramUrl(row.instagramUrl) })), ...crossListed];
}
export const getVisiteMalades = () => getRaw<VisiteMalade>('solidarity', 'visite_malade');
export const getVoyagesHumanitaires = () =>
  getRaw<VoyageHumanitaire>('solidarity', 'voyage_humanitaire');
function verifiedAssociationLogoUrl(row: Record<string, unknown>): string | undefined {
  if (row.officialLogoVerified !== true || typeof row.officialLogoUrl !== 'string') return;
  try {
    const url = new URL(row.officialLogoUrl);
    const host = url.hostname;
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
        !/^(?:[a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/i.test(host) ||
        /(?:^|\.)(?:localhost|local|internal|test|invalid|example)$/i.test(host) ||
        (!/\.(?:png|webp|jpe?g|avif)$/i.test(url.pathname) && url.href !== 'https://www.alm-asso.fr/logo.svg')) return;
    return url.href;
  } catch { return; }
}

export async function getAssociations(): Promise<Association[]> {
  const rows = await getRaw<Record<string, unknown>>('solidarity', 'association');
  const domains: Association['domaine'][] = ['humanitaire', 'social', 'education', 'sante', 'droits', 'jeunesse'];
  return rows.map((row) => ({
    id: String(row.id || ''),
    name: String(row.name || row.title || ''),
    description: String(row.description || ''),
    domaine: domains.includes(row.domaine as Association['domaine']) ? row.domaine as Association['domaine'] : 'social',
    url: String(row.url || row.website || row.sourceUrl || ''),
    officialLogoUrl: verifiedAssociationLogoUrl(row),
    instagramUrl: officialInstagramUrl(row.instagramUrl),
    city: typeof row.city === 'string' ? row.city : typeof row.ville === 'string' ? row.ville : undefined,
    department: typeof row.department === 'string' ? row.department : typeof row.departement === 'string' ? row.departement : undefined,
    national: row.national === true,
    logoEmoji: typeof row.logoEmoji === 'string' ? row.logoEmoji : '',
    tags: Array.isArray(row.tags) ? row.tags.filter((tag): tag is string => typeof tag === 'string') : [],
  }));
}
export async function getHajjAgences() {
  return getRaw<HajjAgence>('hajj', 'agence');
}
export async function getHajjPackages(strict = false) {
  try {
    const rows = await getRaw<Record<string, unknown>>('hajj', 'package', strict);
    const verifiedPartners = await db.select().from(partners).where(eq(partners.status, 'verified'));
    return rows.filter(raw => assessHajjOfferReadiness(raw).eligible && raw.agencyContactVerified === true && verifiedPartners.some(partner => partner.id === (raw.partnerId || raw.partner_id) && partner.email && partner.sourceUrl && partner.verifiedAt)).map((raw, index) => {
      const title = String(raw.name || raw.title || `Offre Hajj/Omra ${index + 1}`);
      const typeText = `${title} ${String(raw.type || '')}`.toLocaleLowerCase('fr-FR');
      const type = typeText.includes('hajj') ? 'hajj' : typeText.includes('ramadan') ? 'omra-ramadan' : 'omra-hors-saison';
      const city = String(raw.city || raw.ville || '');
      const rawPrice = Number(raw.price ?? raw.prix ?? raw.prix_a_partir ?? 0);
      const rawDuration = Number(raw.duration ?? raw.duree_jours);
      const includes = Array.isArray(raw.includes) ? raw.includes.map(String) : Array.isArray(raw.inclusions) ? raw.inclusions.map(String) : Array.isArray(raw.inclus) ? raw.inclus.map(String) : ['Voir les conditions auprès de l’agence'];
      const excludes = Array.isArray(raw.excludes) ? raw.excludes.map(String) : Array.isArray(raw.exclusions) ? raw.exclusions.map(String) : Array.isArray(raw.exclus) ? raw.exclus.map(String) : [];
      const externalReviews = Array.isArray(raw.externalReviews) ? raw.externalReviews.filter((review): review is Record<string, unknown> => Boolean(review && typeof review === 'object')).map(review => ({ source: String(review.source || review.url || 'Source externe'), rating: Number.isFinite(Number(review.rating)) ? Number(review.rating) : undefined, reviewCount: Number.isFinite(Number(review.reviewCount)) ? Number(review.reviewCount) : undefined, summary: typeof review.summary === 'string' ? review.summary : undefined, collectedAt: String(review.collectedAt || review.collected_at || '') })).filter(review => review.collectedAt) : undefined;
      return {
        id: String(raw.id || `db-hajj-${index}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50)}`),
        // Ne jamais afficher un faux identifiant d'agence. Le nom reste une
        // référence interne temporaire tant qu'un partner_id réel n'existe pas.
        agenceId: String(raw.partnerId || raw.partner_id),
        type,
        name: title,
        stars: ([3, 4, 5].includes(Number(raw.stars)) ? Number(raw.stars) : undefined) as 3 | 4 | 5 | undefined,
        duration: rawDuration,
        departCities: Array.isArray(raw.departCities) ? raw.departCities.map(String) as Array<'Paris' | 'Lyon' | 'Marseille' | 'Bordeaux' | 'Lille' | 'Nantes' | 'Strasbourg'> : [city] as Array<'Paris' | 'Lyon' | 'Marseille' | 'Bordeaux' | 'Lille' | 'Nantes' | 'Strasbourg'>,
        price: Number.isFinite(rawPrice) ? rawPrice : 0,
        includes,
        excludes,
        description: String(raw.description || 'Offre référencée par Al-Wasil. Les conditions sont présentées dans cette fiche et précisées lors de la demande de devis.'),
        departure: String(raw.departure || raw.depart || ''),
        priceDouble: Number(raw.priceDouble ?? raw.prix_double) || undefined,
        priceTriple: Number(raw.priceTriple ?? raw.prix_triple) || undefined,
        priceQuad: Number(raw.priceQuad ?? raw.prix_quad ?? raw.priceQuadruple) || undefined,
        priceSingle: Number(raw.priceSingle ?? raw.prix_single ?? raw.priceIndividuelle) || undefined,
        distanceMasjidHaram: Number(raw.distanceMasjidHaram ?? raw.distance_haram) || undefined,
        distanceMasjidNabawi: Number(raw.distanceMasjidNabawi ?? raw.distance_nabawi) || undefined,
        places: Number(raw.places) || undefined,
        placesRestantes: Number(raw.placesRestantes ?? raw.places_restantes) || undefined,
        promo: typeof raw.promo === 'string' ? raw.promo : undefined,
        featured: raw.featured === true,
        hotelMakkah: typeof raw.hotelMakkah === 'string' ? raw.hotelMakkah : typeof raw.hotel_makkah === 'string' ? raw.hotel_makkah : undefined,
        hotelMadinah: typeof raw.hotelMadinah === 'string' ? raw.hotelMadinah : typeof raw.hotel_madinah === 'string' ? raw.hotel_madinah : undefined,
        sourceUrl: typeof raw.sourceUrl === 'string' ? raw.sourceUrl : typeof raw.url_source === 'string' ? raw.url_source : typeof raw.website === 'string' ? raw.website : undefined,
        airline: typeof raw.airline === 'string' ? raw.airline : typeof raw.compagnie === 'string' ? raw.compagnie : undefined,
        requiredDocuments: Array.isArray(raw.requiredDocuments) ? raw.requiredDocuments.map(String) : Array.isArray(raw.required_documents) ? raw.required_documents.map(String) : Array.isArray(raw.documentsRequis) ? raw.documentsRequis.map(String) : Array.isArray(raw.documents_requis) ? raw.documents_requis.map(String) : undefined,
        lastVerifiedAt: typeof raw.lastVerifiedAt === 'string' ? raw.lastVerifiedAt : typeof raw.derniere_verification === 'string' ? raw.derniere_verification : undefined,
        seasonYear: Number(raw.seasonYear || raw.season || 0) || undefined,
        externalReviews,
      } satisfies HajjPackage;
    });
  }
  catch (error) { if (strict) throw error; return []; }
}
