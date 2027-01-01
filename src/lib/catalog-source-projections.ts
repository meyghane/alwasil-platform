// Producer-only projections, adapted from the existing public readers on main.
// No runtime connection to Neon; all inputs come from one consistent source read.
import type { items, partners } from '@/db/schema';
import type { HajjPackage } from '@/data/hajj';
import type { MapCategory, MapPin } from '@/components/home/HomeNearbyMap';
import { editorialExclusionReason } from '@/lib/editorial-exclusions';
import { itemEventDate, normalizeEventDate } from '@/lib/event-dates';
import { publicationIssues } from '@/lib/publication';
import { point } from '@/lib/nearby';
import { withoutEmDashes } from '@/lib/typography';
import { publicEventPrice } from '@/lib/public-event-price';
import { assessHajjOfferReadiness } from '@/lib/hajj-offer-quality';

export type SourceRow = Pick<typeof items.$inferSelect, 'id'|'category'|'status'|'isSpam'|'title'|'description'|'city'|'department'|'sourceUrl'|'dateStart'|'dateEnd'|'updatedAt'|'lastVerifiedAt'|'metadata'>;
export type PartnerRow = Pick<typeof partners.$inferSelect,'id'|'status'|'email'|'sourceUrl'|'verifiedAt'>;

const categories = ['event', 'library', 'solidarity', 'institute'] as const;
type ListingCategory = typeof categories[number];

const sections = {
  event: { path: '/events', label: 'Événements', singular: 'Événement' },
  library: { path: '/librairies', label: 'Librairies', singular: 'Librairie' },
  solidarity: { path: '/solidarity', label: 'Solidarité', singular: 'Solidarité' },
  institute: { path: '/education', label: 'Apprentissage', singular: 'Institut' },
} as const;

const solidarityTypes = {
  cagnotte: 'Cagnotte',
  association: 'Association',
  initiative: 'Initiative solidaire',
  visite_malade: 'Visite de malades',
  voyage_humanitaire: 'Voyage humanitaire',
} as const;
type SolidarityType = keyof typeof solidarityTypes;
const solidarityType = (value: string): value is SolidarityType =>
  Object.prototype.hasOwnProperty.call(solidarityTypes, value);

export const PUBLIC_LISTING_UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;


function plain(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function httpsUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || !url.hostname.includes('.') ||
      /(^|\.)(example\.(com|net|org)|example|test|localhost|invalid)$/.test(url.hostname)) return;
    if ([...url.searchParams.keys()].some(k=>/token|secret|password|signature|api.?key|access.?key/i.test(k))) return;
    return url.href;
  } catch { return; }
}

const courseNames: Record<string, string> = {
  coran: 'Coran', tajwid: 'Tajwid', arabe: 'Arabe', 'sciences-islamiques': 'Sciences islamiques',
  fiqh: 'Fiqh', aqida: 'Aqida', sirah: 'Sîra', tafsir: 'Tafsir', hadith: 'Hadith',
  enfants: 'Cours pour enfants', memorisation: 'Mémorisation du Coran',
};
const audienceNames: Record<string, string> = {
  hommes: 'Hommes', femmes: 'Femmes', enfants: 'Enfants', adultes: 'Adultes',
  adolescents: 'Adolescents', mixte: 'Mixte', convertis: 'Convertis', debutants: 'Débutants',
};
const formatNames: Record<string, string> = { presentiel: 'En présentiel', distanciel: 'À distance', hybride: 'Hybride', 'en-ligne': 'En ligne' };
const listingValues = (value: unknown) => Array.isArray(value) ? value : typeof value === 'string' ? [value] : [];
const approvedLabels = (value: unknown, labels: Record<string, string>) =>
  [...new Set(listingValues(value).map(entry => labels[slugPart(plain(entry))]).filter((entry): entry is string => typeof entry === 'string'))].slice(0, 12);
const host = (url: string) => new URL(url).hostname.toLowerCase().replace(/^www\./, '');
const isInstituteSource = (url: string) => {
  const name = host(url);
  return !new URL(url).port && !/\.(?:local|internal|onion)$/i.test(name) && /\.[a-z]{2,}$/.test(name) && !/(^|\.)(mosquee-proche\.com|mosquee\.autour-de-moi\.com|trouvetamosquee\.fr|mapcarta\.com|openstreetmap\.org|google\.[a-z.]+|wikipedia\.org|facebook\.com|instagram\.com|goo\.gl|bit\.ly)$/.test(name);
};
function socialProfile(value: unknown, network: 'instagram' | 'facebook'): string | undefined {
  const checked = httpsUrl(value);
  if (!checked) return;
  const url = new URL(checked);
  const domain = host(checked);
  if (url.port || (network === 'instagram' ? domain !== 'instagram.com' : !['facebook.com','m.facebook.com'].includes(domain))) return;
  if (network === 'facebook' && url.pathname === '/profile.php' && /^\d+$/.test(url.searchParams.get('id') ?? '')) {
    return url.origin + '/profile.php?id=' + url.searchParams.get('id');
  }
  if (!/^\/[\w.-]{2,100}\/?$/.test(url.pathname) ||
      /^\/(?:share|sharer|login|reels?|stories|accounts|redirect|explore|watch|help|groups)\/?$/i.test(url.pathname)) return;
  return url.origin + url.pathname;
}
function slugPart(input: string): string {
  return input.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('fr')
    .replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 100).replace(/-+$/g, '');
}

function localDate(now: Date): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export type PublicListingDetail = {
  id: string;
  category: ListingCategory;
  title: string;
  city: string;
  department: string;
  description: string;
  address: string;
  hours: string;
  slug: string;
  path: string;
  categoryPath: string;
  categoryLabel: string;
  categorySingular: string;
  source: string;
  actionLabel?: string;
  destination?: string;
  website?: string;
  registration?: string;
  education?: { courses: string[]; audience: string[]; format: string[]; courseDetails: string[]; programme?: string; instagram?: string; facebook?: string };
  organizer: string;
  organizerId?: string;
  eventCategory?: string;
  registrationDeadline?: string;
  eventFormat?: 'presentiel' | 'enligne' | 'hybride';
  date?: string;
  endDate?: string;
  timeStart: string;
  timeEnd: string;
  price: string;
  location: string;
  fundraiser?: { raised?: number; goal?: number; currency: 'EUR' | 'USD' | 'GBP' | 'CHF'; checkedAt: string };
  updatedAt: Date | null;
  lastVerifiedAt: Date | null;
};

function project(row: SourceRow, now: Date): PublicListingDetail | null {
  if (row.category !== 'event' && row.category !== 'library' && row.category !== 'solidarity' && row.category !== 'institute') return null;
  const meta = row.metadata;
  if (meta?.requiresEnrichment === true || (meta?.editorialExclusion as { excluded?: unknown } | undefined)?.excluded === true) return null;
  const sub = plain(meta?.subType);
  const isSolidarity = row.category === 'solidarity';
  const isInstitute = row.category === 'institute';
  const raw = record(meta?.raw);
  const isMosque = isInstitute && (sub === 'mosquee' || raw.type === 'mosquee');
  if (isInstitute ? !isMosque && sub !== 'institut' : isSolidarity ? !solidarityType(sub) : sub !== (row.category === 'event' ? 'event' : 'librairie')) return null;
  const title = plain(raw.title) || plain(raw.name) || plain(row.title);
  const listedCity = plain(raw.city) || plain(raw.ville) || plain(row.city);
  const scope = (isSolidarity || isInstitute) && /^(?:france(?: entière)?|national(?:e)?|international(?:e)?|en ligne)$/i.test(listedCity) ? listedCity : '';
  const city = scope ? '' : listedCity;
  const department = plain(raw.department) || plain(row.department);
  const description = plain(raw.description) || plain(row.description);
  const map = record(meta?.futureMap);
  const address = isSolidarity || isInstitute
    ? map.status === 'verified' && (map.precision === 'building' || map.precision === 'address') &&
      point(map.latitude, map.longitude) ? plain(map.address) || plain(map.adresse) : ''
    : plain(raw.address) || plain(raw.adresse);
  const site = httpsUrl(raw.website) ?? (isSolidarity && sub === 'association' ? httpsUrl(raw.url) : undefined);
  const publicSource = isInstitute ? [httpsUrl(row.sourceUrl), site].find(url => url && isInstituteSource(url)) : httpsUrl(row.sourceUrl) ?? site;
  if (isSolidarity && sub === 'cagnotte') {
    const status = plain(raw.campaignStatus).toLowerCase();
    if (status ? status !== 'active' : raw.isActive !== true) return null;
  }
  const campaign = isSolidarity && sub === 'cagnotte' ? httpsUrl(raw.campaignUrl) ?? httpsUrl(raw.cagnotteUrl) : undefined;
  const source = publicSource ?? (isSolidarity ? campaign : undefined);
  if (!title || title.length > 200 || description.length < 60 || !source || (!city && !isSolidarity && !(isInstitute && (scope || raw.type === 'en-ligne')))) return null;
  if (isInstitute && (raw.verified === false || (!row.lastVerifiedAt && raw.verified !== true))) return null;
  if (editorialExclusionReason({ category: row.category, subType: sub, type: raw.type, title, city, address })) return null;
  if (row.category === 'library' && !address && !(site && (raw.online === true || raw.type === 'en-ligne' || (Array.isArray(raw.format) && raw.format.some(s => s === 'en ligne' || s === 'vente en ligne'))))) return null;

  const date = row.category === 'event' ? itemEventDate(raw, row.dateStart) ?? undefined : undefined;
  const endDate = row.category === 'event' ? normalizeEventDate(raw.endDate ?? row.dateEnd) ?? undefined : undefined;
  if (row.category === 'event' && (!date || (endDate && endDate < date) || (endDate ?? date) < localDate(now) || publicationIssues(row).length)) return null;
  const slug = slugPart(city && !slugPart(title).includes(slugPart(city)) ? title + ' ' + city : title) || 'fiche';
  const section = isMosque ? { path: '/lieux-priere', label: 'Lieux de prière', singular: 'Mosquée' } : sections[row.category];
  const singular = isSolidarity && solidarityType(sub)
    ? sub === 'initiative' && raw.type === 'maraude' ? 'Maraude' : solidarityTypes[sub]
    : section.singular;
  const hours = plain(raw.horaires) || (Array.isArray(raw.hours) ? raw.hours.filter((value): value is string => typeof value === 'string').join('\n') : '');
  const price = publicEventPrice(raw.price, raw.isFree);
  const reportedReview = record(meta?.editorialReview);
  const operatorReview = record(meta?.operatorReview);
  const reviewedLinks = new Set([...listingValues(reportedReview.sources), ...listingValues(operatorReview.additionalUrls)].map(httpsUrl).filter(Boolean));
  const programmeUrl = httpsUrl(raw.courseUrl) ?? httpsUrl(raw.programmeUrl);
  const registrationUrl = httpsUrl(raw.registrationUrl);
  const sameOfficialHost = (url: string) => [publicSource, site].some(value => value && isInstituteSource(value) && host(url) === host(value));
  const approvedProgramLink = (url: string | undefined) => url && isInstituteSource(url) && (sameOfficialHost(url) || reviewedLinks.has(url)) ? url : undefined;
  const hasPublicProgram = isInstitute && raw.has_courses !== false && Boolean(row.lastVerifiedAt || approvedProgramLink(programmeUrl));
  const education: PublicListingDetail['education'] = isInstitute ? {
    courses: hasPublicProgram ? approvedLabels(raw.courses, courseNames) : [],
    audience: hasPublicProgram ? approvedLabels(raw.audience, audienceNames) : [],
    format: hasPublicProgram ? approvedLabels(raw.format, formatNames) : [],
    courseDetails: hasPublicProgram ? [...new Set(listingValues(raw.courseDetails).map(plain).filter(detail => detail.length > 0 && detail.length <= 280 && !/@|(?:\d[ .-]?){8}/.test(detail)))].slice(0, 12) : [],
    programme: hasPublicProgram ? approvedProgramLink(programmeUrl) : undefined,
    instagram: socialProfile(raw.instagramUrl ?? raw.instagram, 'instagram'),
    facebook: socialProfile(raw.facebookUrl ?? raw.facebook, 'facebook'),
  } : undefined;
  const statsDate = isSolidarity && sub === 'cagnotte' ? normalizeEventDate(raw.campaignStatsCheckedAt) : null;
  const amount = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
  const raised = amount(raw.raised), goal = amount(raw.goal);
  const currency = raw.currency;
  const fundraiser: PublicListingDetail['fundraiser'] = statsDate && (raised !== undefined || goal !== undefined) &&
    (currency === 'EUR' || currency === 'USD' || currency === 'GBP' || currency === 'CHF') ? { raised, goal, currency, checkedAt: statsDate } : undefined;
  return {
    id: row.id, category: row.category, title, city, department, description, address, hours, slug,
    path: '/fiches/' + row.id + '/' + slug,
    categoryPath: section.path, categoryLabel: section.label, categorySingular: singular,
    source, website: isInstitute && site && !isInstituteSource(site) ? undefined : site, education, organizer: plain(raw.organizer) || plain(raw.organisateur),
    actionLabel: isSolidarity && sub === 'cagnotte' ? 'Voir la cagnotte sur le site externe' : undefined,
    destination: isSolidarity ? plain(raw.destination) || plain(raw.campaignDestination) || scope || undefined : undefined,
    registration: row.category === 'event' ? httpsUrl(raw.registrationUrl) ?? httpsUrl(raw.url)
      : isSolidarity ? campaign ?? (sub === 'cagnotte' ? source : raw.registrationVerified === true ? httpsUrl(raw.registrationUrl) : undefined)
      : hasPublicProgram ? approvedProgramLink(registrationUrl) ?? (raw.registrationVerified === true && registrationUrl && isInstituteSource(registrationUrl) ? registrationUrl : undefined) : undefined,
    organizerId: row.category === 'event' && PUBLIC_LISTING_UUID.test(plain(raw.organizerId)) ? plain(raw.organizerId) : undefined,
    eventCategory: row.category === 'event' ? plain(raw.category) : undefined,
    registrationDeadline: row.category === 'event' ? normalizeEventDate(raw.registrationDeadline) ?? undefined : undefined,
    eventFormat: row.category === 'event' && (raw.format === 'presentiel' || raw.format === 'enligne' || raw.format === 'hybride') ? raw.format : undefined,
    date, endDate, timeStart: plain(raw.timeStart), timeEnd: plain(raw.timeEnd), price,
    location: isSolidarity || isInstitute ? '' : plain(raw.location) || plain(raw.venue) || plain(raw.lieu),
    fundraiser,
    updatedAt: row.updatedAt,
    lastVerifiedAt: row.lastVerifiedAt,
  };
}


function mapPins(source: SourceRow[], details: Record<string, PublicListingDetail>, now: Date): MapPin[] {
 const rows=source.filter(row=>record(row.metadata?.futureMap).status==='verified').slice(0,400).map(row=>({...row,start:row.dateStart,end:row.dateEnd}));
 const links=['event','library','solidarity','institute'].map(category=>Object.fromEntries(Object.values(details).filter(d=>d.category===category).map(d=>[d.id,d.path])));
 const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const pins: MapPin[] = [];
  for (const row of rows) {
   const meta = record(row.metadata), raw = record(meta.raw), map = record(meta.futureMap);
   if (meta.requiresEnrichment === true || record(meta.editorialExclusion).excluded === true ||
       (map.precision !== 'building' && map.precision !== 'address')) continue;
   const position = point(map.latitude, map.longitude);
   const address = plain(map.address) || plain(map.adresse) || plain(raw.address) || plain(raw.adresse);
   const city = plain(row.city) || plain(raw.city);
   const title = plain(raw.name) || plain(row.title);
   if (!position || !address || !title || editorialExclusionReason({ category: row.category, title, city, address })) continue;
   const push = (kind: MapCategory, path: string, note = '') => pins.push({
    id: row.id + ':' + kind, itemId: row.id, kind, path, title: title.slice(0, 130), city: city.slice(0, 100),
    address: address.slice(0, 220), note, ...position,
   });
   const sub = plain(meta.subType);
   if (row.category === 'institute' && (sub === 'mosquee' || raw.type === 'mosquee')) {
    push('mosques', links[3][row.id] ?? '/lieux-priere');
    if (Array.isArray(raw.courses) && raw.courses.some(course => typeof course === 'string')) push('education', links[3][row.id] ?? '/education', 'Cours annoncés par la mosquée');
   } else if (row.category === 'institute' && sub === 'institut' && raw.type !== 'en-ligne') push('education', links[3][row.id] ?? '/education');
   else if (row.category === 'event' && links[0][row.id]) {
    const start = itemEventDate(raw, row.start);
    const end = normalizeEventDate(raw.endDate ?? raw.dateEnd ?? row.end) ?? start;
    if (start && end && end >= today) {
      const note = new Date(start + 'T12:00:00Z').toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' });
      push('events', links[0][row.id], note);
      if (raw.category === 'maraude' && raw.solidarityType === 'maraude') push('maraudes', links[0][row.id], note);
    }
   } else if (row.category === 'pool' && sub === 'piscine') push('pools', '/piscines', 'Conditions d’accès : consulter la fiche.');
   else if (row.category === 'solidarity' && sub === 'initiative' && raw.type === 'maraude') push('maraudes', links[2][row.id] ?? '/solidarity#maraudes');
   else if (row.category === 'solidarity' && sub === 'association') push('associations', links[2][row.id] ?? '/solidarity#associations');
   else if (row.category === 'library' && links[1][row.id]) push('libraries', links[1][row.id]);
   else if (row.category === 'health' && (sub === 'psy' || sub === 'medical') && raw.verified === true) push('health', '/sante');
   else if (row.category === 'justice' && sub === 'legal_resource') push('justice', '/justice');
  }
  return pins;

}

function hajjPackages(rows: Record<string, unknown>[], verifiedPartners: PartnerRow[]) {
    return rows.filter(raw => assessHajjOfferReadiness(raw).eligible && raw.agencyContactVerified === true && verifiedPartners.some(partner => partner.id === (raw.partnerId || raw.partner_id) && partner.email && partner.sourceUrl && partner.verifiedAt)).map((raw, index) => {
      const title = String(raw.name || raw.title || `Offre Hajj/Omra ${index + 1}`);
      const typeText = `${title} ${String(raw.type || '')}`.toLocaleLowerCase('fr-FR');
      const type = typeText.includes('hajj') ? 'hajj' : typeText.includes('ramadan') ? 'omra-ramadan' : 'omra-hors-saison';
      const city = String(raw.city || raw.ville || '');
      const rawPrice = Number(raw.price ?? raw.prix ?? raw.prix_a_partir ?? 0);
      const rawDuration = Number(raw.duration ?? raw.duree_jours);
      const includes = Array.isArray(raw.includes) ? raw.includes.map(String) : Array.isArray(raw.inclusions) ? raw.inclusions.map(String) : Array.isArray(raw.inclus) ? raw.inclus.map(String) : ['Voir les conditions auprès de l’agence'];
      const excludes = Array.isArray(raw.excludes) ? raw.excludes.map(String) : Array.isArray(raw.exclusions) ? raw.exclusions.map(String) : Array.isArray(raw.exclus) ? raw.exclus.map(String) : [];
      const externalReviews = Array.isArray(raw.externalReviews) ? raw.externalReviews.filter((review): review is Record<string, unknown> => Boolean(review && typeof review === 'object')).map(review => ({ source: cleanUrl(String(review.source || review.url || 'Source externe')) ?? 'Source externe', rating: Number.isFinite(Number(review.rating)) ? Number(review.rating) : undefined, reviewCount: Number.isFinite(Number(review.reviewCount)) ? Number(review.reviewCount) : undefined, summary: typeof review.summary === 'string' ? review.summary : undefined, collectedAt: String(review.collectedAt || review.collected_at || '') })).filter(review => review.collectedAt) : undefined;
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
        sourceUrl: httpsUrl(raw.sourceUrl) ?? httpsUrl(raw.url_source) ?? httpsUrl(raw.website),
        airline: typeof raw.airline === 'string' ? raw.airline : typeof raw.compagnie === 'string' ? raw.compagnie : undefined,
        requiredDocuments: Array.isArray(raw.requiredDocuments) ? raw.requiredDocuments.map(String) : Array.isArray(raw.required_documents) ? raw.required_documents.map(String) : Array.isArray(raw.documentsRequis) ? raw.documentsRequis.map(String) : Array.isArray(raw.documents_requis) ? raw.documents_requis.map(String) : undefined,
        lastVerifiedAt: typeof raw.lastVerifiedAt === 'string' ? raw.lastVerifiedAt : typeof raw.derniere_verification === 'string' ? raw.derniere_verification : undefined,
        seasonYear: Number(raw.seasonYear || raw.season || 0) || undefined,
        externalReviews,
      } satisfies HajjPackage;
    });
}

export const RAW_KEYS = ['event:event','institute:institut','library:librairie','pool:piscine','health:psy','health:hijama','health:medical','health:roqya','justice:legal_resource','solidarity:cagnotte','solidarity:initiative','solidarity:visite_malade','solidarity:voyage_humanitaire','solidarity:association','hajj:agence'] as const;
type RawKey = typeof RAW_KEYS[number];
const common = 'id title name description city ville department departement type tags imageUrl website address adresse verified featured';
const rawFields: Record<RawKey,string> = {
 'event:event': 'category date endDate dateEnd timeStart timeEnd location venue lieu organizer organisateur organizerUrl organizerId address registrationUrl registrationDeadline isFree price format imageUrl solidarityType contactUrl availability soldOut',
 'institute:institut': 'coords courses audience format courseDetails courseCard postalCode territoire latitude longitude phone email horaires instagram instagramUrl facebook facebookUrl telegram courseUrl programmeUrl registrationUrl registrationVerified convertsUrl has_courses rating reviewCount',
 'library:librairie': 'arrondissement horaires hours fermeture phone instagram maps specialites langues online livraison rating reviews note format',
 'pool:piscine': 'creneaux tarif phone maps confirmed lastVerified lastVerifiedAt note active',
 'health:psy': 'specialites langues location visio tariف tarif conventionné secteur approche muslimFocus arabophone gender contact rating reviews phone email format qualification',
 'health:hijama': 'location visio tarif gender certifié certifOrg disponibilité contact instagram phone email format qualification',
 'health:medical': 'location visio tarif conventionné secteur gender contact phone email format qualification specialites langues disponibilité profession medicalSubtype',
 'health:roqya': 'location visio tarif gender école langues disponibilité contact warning phone email format qualification',
 'justice:legal_resource': 'justiceSubtype serviceArea accessConditions justiceQualification contact phone email format hours horaires registrationUrl',
 'solidarity:cagnotte': 'organizer platform url campaignUrl cagnotteUrl instagramUrl category raised goal currency backers imageKeyword country daysLeft isActive campaignStatus statsCheckedAt campaignStatsCheckedAt',
 'solidarity:initiative': 'instagramUrl commercialOffer actionThemes registrationUrl registrationVerified organizer contactUrl phone imageKeyword recurring nextDate',
 'solidarity:visite_malade': 'registrationUrl registrationVerified lieu typeLieu organizer contactUrl phone recurring nextDate',
 'solidarity:voyage_humanitaire': 'destination organizer organizerUrl duration nextDeparture price places imageKeyword',
 'solidarity:association': 'domaine url officialLogoUrl officialLogoVerified instagramUrl national logoEmoji',
 'hajj:agence': 'logoEmoji location since rating reviews agrée phone',
};
const cleanUrl = (v: string) => {
 if (!/^(?:https?:|postgres(?:ql)?:)/i.test(v)) return v;
 try {
  const u=new URL(v);
  if (!['https:','http:'].includes(u.protocol)||u.username||u.password||[...u.searchParams.keys()].some(k=>/token|secret|password|signature|api.?key|access.?key/i.test(k))) return undefined;
  return v;
 } catch { return undefined; }
};
function scalar(v:unknown) { return typeof v==='string' ? cleanUrl(v) : typeof v==='boolean' || (typeof v==='number' && Number.isFinite(v)) ? v : undefined; }
// No generic object pass-through: nested objects require their own explicit schema.
function publicValue(key:string, value:unknown): unknown {
 if(key==='coords') {const c=record(value);return point(c.lat,c.lng)??undefined;}
 if(key==='creneaux') return Array.isArray(value)?value.flatMap(entry=>{const x=record(entry);return typeof x.jour==='string'&&typeof x.horaire==='string'?[{jour:x.jour,horaire:x.horaire}]:[]}):undefined;
 if(key==='courseCard') {
  const c=record(value); const result:Record<string,unknown>={};
  for(const name of ['title','name','subject','programme','program','description','duration','schedule','price','tarif','level','niveau','audience','format','startDate','registrationUrl','courseUrl','courses','details','levels','prices','modalities']) {
   const v=c[name]; if(Array.isArray(v))result[name]=v.map(scalar).filter(x=>x!==undefined);
   else {const x=scalar(v);if(x!==undefined)result[name]=x;}
  }
  return Object.keys(result).length?result:undefined;
 }
 if(Array.isArray(value))return value.map(scalar).filter(x=>x!==undefined);
 return scalar(value);
}
function sourceRaw(row: SourceRow): Record<string,unknown> {
 const raw=record(row.metadata?.raw);
 return { ...raw,id:row.id,title:raw.title||row.title,description:raw.description||row.description,city:raw.city||row.city,department:raw.department||row.department,sourceUrl:raw.sourceUrl||row.sourceUrl };
}
function isEligible(row:SourceRow,now:Date) {
 const m=record(row.metadata), r=sourceRaw(row);
 if(row.status!=='approved'||row.isSpam||m.requiresEnrichment===true||record(m.editorialExclusion).excluded===true) return false;
 if(editorialExclusionReason({category:row.category,subType:m.subType,type:r.type,title:r.title||r.name,city:r.city||r.ville,address:r.address||r.adresse})) return false;
 if(row.category==='event') {
  const start=itemEventDate(r,row.dateStart),end=normalizeEventDate(r.endDate??r.dateEnd??row.dateEnd)??start;
  if(!start||!end||end<start||end<localDate(now)||publicationIssues(row).length)return false;
 }
 if(row.category==='solidarity'&&m.subType==='cagnotte'&&(r.campaignStatus ? r.campaignStatus!=='active' : r.isActive!==true))return false;
 return true;
}
function rawKey(row:SourceRow):RawKey|undefined {
 const m=record(row.metadata),r=record(m.raw);
 const sub=row.category==='institute'&&(m.subType==='mosquee'||r.type==='mosquee')?'institut':m.subType;
 const key=row.category+':'+sub;
 return RAW_KEYS.find(k=>k===key);
}
function normalizedRaw(row:SourceRow,key:RawKey): Record<string,unknown> {
 const raw=sourceRaw(row); const out:Record<string,unknown>={};
 for(const k of (common+' '+rawFields[key]).split(' ')) {
  const v=publicValue(k,raw[k]);if(v!==undefined)out[k]=v;
 }
 return withoutEmDashes(out);
}
const categoryPaths: Record<string,string> = {event:'/events',institute:'/education',library:'/librairies',solidarity:'/solidarity',pool:'/piscines',hajj:'/hajj',justice:'/justice',health:'/sante'};
export function buildCatalogProjection(input:SourceRow[], partnerInput:PartnerRow[], revision:string, now=new Date()) {
 if(!/^(0|[1-9][0-9]*)$/.test(revision)||!Number.isFinite(now.getTime()))throw new Error('Invalid source revision/date');
 if(new Set(input.map(row=>row.id)).size!==input.length)throw new Error('Duplicate source IDs');
 const eligible=input.filter(row=>isEligible(row,now));
 const rawByKey=Object.fromEntries(RAW_KEYS.map(k=>[k,[] as Record<string,unknown>[]])) as Record<RawKey,Record<string,unknown>[]>;
 const detailsById:Record<string,PublicListingDetail>={};
 const publicItemsById:Record<string,{id:string,title:string,categoryPath:string}>={};
 const nearbyByCategory:Record<string,Record<string,{lat:number,lng:number}>>={institute:{},event:{},pool:{},solidarity:{}};
 const packages=hajjPackages(eligible.filter(row=>row.category==='hajj'&&row.metadata?.subType==='package').map(sourceRaw),partnerInput.filter(p=>p.status==='verified'));
 const packageIDs=new Set(packages.map(p=>p.id));
 for(const row of eligible) {
  const key=rawKey(row);
  if(!key&&!packageIDs.has(row.id))continue;
  if(key)rawByKey[key].push(normalizedRaw(row,key));
  const detail=project(row,now);
  if(detail)detailsById[row.id]=withoutEmDashes(detail);
  const title=plain(row.title);
  if(!title)throw new Error('Public row has no title');
  const mosque=row.category==='institute'&&(row.metadata?.subType==='mosquee'||record(row.metadata?.raw).type==='mosquee');
  publicItemsById[row.id]={id:row.id,title,categoryPath:mosque?'/lieux-priere':categoryPaths[row.category]};
  const map=record(row.metadata?.futureMap);
  if(nearbyByCategory[row.category]&&map.status==='verified'&&['address','building'].includes(String(map.precision))) {
   const p=point(map.latitude,map.longitude);if(p)nearbyByCategory[row.category][row.id]=p;
  }
 }
 const homeMapPins=mapPins(eligible.filter(row=>Object.hasOwn(publicItemsById,row.id)),detailsById,now);
 return {version:2 as const,publishedAt:now.toISOString(),revision,rawByKey,hajjPackages:packages,detailsById,homeMapPins,nearbyByCategory,publicItemsById};
}
