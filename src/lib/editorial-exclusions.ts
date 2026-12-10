type ExclusionSubject = {
  category?: string;
  subType?: unknown;
  type?: unknown;
  title?: unknown;
  name?: unknown;
  city?: unknown;
  ville?: unknown;
  address?: unknown;
  adresse?: unknown;
};

const normalize = (value: unknown) => typeof value === 'string'
  ? value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '')
  : '';

/** Durable editorial exclusions used by discovery, import, persistence and public reads. */
export function editorialExclusionReason(subject: ExclusionSubject): string | null {
  const category = (subject.category || '').toLowerCase();
  const subType = normalize(subject.subType) || normalize(subject.type);
  if (category === 'roqya' || ((category === 'health' || category === 'sante') && subType === 'roqya')) {
    return 'Catégorie Roqya retirée du site Al-Wasil.';
  }
  const rawTitle = subject.title || subject.name;
  const topic = typeof rawTitle === 'string' ? rawTitle.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase() : '';
  if (['event', 'evenement', 'institute', 'institut', 'solidarity'].includes(category) &&
      /\b(?:soufisme|sufisme|sufism|tasawwuf|(?:chants?|meditations?|danses?|confreries?|rituels?|voies?|spiritualite|traditions?|pratiques?|poesie|musiques?)\s+(?:soufi(?:e?s?)|sufi(?:e?s?)))\b/.test(topic)) {
    return 'Hors du périmètre éditorial Al-Wasil : activité explicitement consacrée au soufisme.';
  }
  if (!['pool', 'piscine'].includes(category)) return null;

  const title = normalize(subject.title || subject.name);
  const city = normalize(subject.city || subject.ville);
  const address = normalize(subject.address || subject.adresse);
  const isClichyLaGarenne = city === 'clichy' || city.startsWith('clichylagarenne') || city.startsWith('clichy92');
  const isClichyPoolByName = title.includes('clichy') && !city.startsWith('clichysousbois') && /(pisc|aquatiqu|centreaquatique)/.test(title);
  const isNamedAquaticCenterInClichy = isClichyLaGarenne && title.includes('centreaquatique');
  const isPoolFacilityName = /(pisc|aquatiqu|natat|swim)/.test(title);
  const isClichyPoolByCity = (city.startsWith('clichylagarenne') || city.startsWith('clichy92')) && isPoolFacilityName;
  const isClichyPoolByAddress = address.includes('1ruemartre') && (!city || isClichyLaGarenne);

  // The municipal aquatic center is the listed facility in Clichy-la-Garenne; match generic renamed titles too.
  if (isClichyPoolByName || isNamedAquaticCenterInClichy || isClichyPoolByCity || isClichyPoolByAddress) {
    return 'Exclusion permanente : le gestionnaire municipal a confirmé que le Centre aquatique de Clichy ne propose pas de créneau exclusivement féminin. Ne pas réimporter.';
  }
  return null;
}
