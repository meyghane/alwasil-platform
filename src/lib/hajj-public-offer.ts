import type { DepartCity, HajjPackage } from '../data/hajj';

const CITIES: readonly DepartCity[] = ['Paris', 'Lyon', 'Marseille', 'Bordeaux', 'Lille', 'Nantes', 'Strasbourg'];
const ITEM_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const verificationDate = (value?: string) => value && /^20\d{2}-\d{2}-\d{2}(?:T[\d:.]+(?:Z|[+-]\d{2}:\d{2}))?$/.test(value) && !Number.isNaN(Date.parse(value)) ? value : undefined;
const number = (value?: number) => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;

export const VOYAGE_TYPE_LABELS = {
 hajj: 'Hajj 2027', 'omra-ramadan': 'Omra Ramadan', 'omra-hors-saison': 'Omra hors saison', 'omra-express': 'Omra Express',
};
export const VOYAGE_TYPE_COLORS = {
 hajj: '#7652CA', 'omra-ramadan': '#4a0e58', 'omra-hors-saison': '#6540b5', 'omra-express': '#543398',
};
export function publicOfferReference(id: string) {
 return ITEM_ID.test(id) ? `AW-${id.replace(/-/g, '').slice(0, 12).toUpperCase()}` : undefined;
}

const SERVICE_LABELS: Array<[RegExp, string]> = [
 [/^(?:vols?(?: aller[ -]retour)?|billets? d['’]avion)$/i,'Vol'],
 [/^(?:h[ôo]tels?|h[ée]bergement|logement)$/i,'Hébergement'],
 [/^(?:transferts?(?: a[ée]roport(?:uaires?)?)?|transport local)$/i,'Transferts'],
 [/^(?:guide(?: francophone)?|accompagnement(?: francophone)?)$/i,'Accompagnement'],
 [/^(?:petits?[ -]d[ée]jeuners?)$/i,'Petit-déjeuner'],
 [/^(?:pension compl[èe]te|demi[ -]pension)$/i,'Pension'],
 [/^(?:visa(?: omra)?|frais de visa)$/i,'Visa'],
 [/^(?:assurance(?: voyage)?)$/i,'Assurance'],
 [/^(?:visites?(?: guid[ée]es?)?|ziyarat)$/i,'Visites'],
];
function neutralServices(values: string[]) {
 return [...new Set(values.flatMap(value => {
  const match = SERVICE_LABELS.find(([pattern]) => pattern.test(value.trim()));
  return match ? [match[1]] : [];
 }))];
}
function publicPeriod(value?: string) {
 if (!value || value.length > 100) return undefined;
 const rest = value.toLowerCase().replace(/\b(?:janvier|f[ée]vrier|mars|avril|mai|juin|juillet|ao[uû]t|septembre|octobre|novembre|d[ée]cembre|du|au|de|à|et|ramadan)\b/g, '');
 return /[0-9]/.test(value) && /^[\d\s/.:,–\u2014-]*$/.test(rest) ? value : undefined;
}
function reviewSource(value: string) {
 const label = value.trim().toLowerCase();
 if (['google','google maps','avis google'].includes(label)) return 'Google';
 if (label === 'trustpilot') return 'Trustpilot';
 try {
   const url = new URL(value);
   if (url.protocol !== 'https:' || url.username || url.password) return undefined;
   if (['trustpilot.com','www.trustpilot.com','fr.trustpilot.com'].includes(url.hostname)) return 'Trustpilot';
   if (['google.fr','www.google.fr','google.com','www.google.com','maps.google.com','maps.app.goo.gl'].includes(url.hostname)) return 'Google';
 } catch { /* no public source label */ }
 return undefined;
}

export function toPublicHajjOffer(input: HajjPackage) {
 const reference = publicOfferReference(input.id);
 if (!reference || !Object.prototype.hasOwnProperty.call(VOYAGE_TYPE_LABELS, input.type)) return null;
 const departCities = CITIES.filter(city => input.departCities.includes(city));
 const label = VOYAGE_TYPE_LABELS[input.type];
 const name = `${label} · ${reference}`;
 const externalReviews = (input.externalReviews || []).flatMap(review => {
  const source = reviewSource(review.source);
  const collectedAt = verificationDate(review.collectedAt);
  const rating = number(review.rating);
  const reviewCount = number(review.reviewCount);
  return source && collectedAt && rating && rating <= 5 && reviewCount && Number.isInteger(reviewCount)
   ? [{ source, collectedAt, rating, reviewCount }] : [];
 });
 return {
   id: input.id, reference, type: input.type, name, departCities,
   description: departCities.length ? `${label}, départ : ${departCities.join(', ')}. Offre sur demande auprès d’Al-Wasil.` : `${label}. Offre sur demande auprès d’Al-Wasil.`,
   duration: number(input.duration) ?? 0, price: number(input.price) ?? 0,
   priceDouble: number(input.priceDouble), priceTriple: number(input.priceTriple),
   priceQuad: number(input.priceQuad), priceSingle: number(input.priceSingle),
   stars: input.stars === 3 || input.stars === 4 || input.stars === 5 ? input.stars : undefined,
   departure: publicPeriod(input.departure),
   distanceMasjidHaram: number(input.distanceMasjidHaram), distanceMasjidNabawi: number(input.distanceMasjidNabawi),
   includes: neutralServices(input.includes), excludes: neutralServices(input.excludes),
   lastVerifiedAt: verificationDate(input.lastVerifiedAt),
   seasonYear: number(input.seasonYear), externalReviews,
 };
}
export type PublicHajjOffer = NonNullable<ReturnType<typeof toPublicHajjOffer>>;

export function publicQuotePath(offer: Pick<PublicHajjOffer, 'id'>) {
 return `/contact?type=hajj-devis&offer_id=${encodeURIComponent(offer.id)}`;
}

