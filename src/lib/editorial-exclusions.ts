type ExclusionSubject = {
  category?: string;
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
  if (!['pool', 'piscine'].includes((subject.category || '').toLowerCase())) return null;

  const title = normalize(subject.title || subject.name);
  const city = normalize(subject.city || subject.ville);
  const address = normalize(subject.address || subject.adresse);
  const isClichyLaGarenne = city === 'clichy' || city.startsWith('clichylagarenne') || city.startsWith('clichy92');
  const isClichyPoolByName = title.includes('clichy') && !city.startsWith('clichysousbois') && /(pisc|aquatiqu|centreaquatique)/.test(title);
  const isClichyPoolByCity = isClichyLaGarenne;
  const isClichyPoolByAddress = address.includes('1ruemartre');

  // Keep the permanent exclusion effective across renamed listings and city/address variants.
  if (isClichyPoolByName || isClichyPoolByCity || isClichyPoolByAddress) {
    return 'Exclusion permanente : le gestionnaire municipal a confirmé que le Centre aquatique de Clichy ne propose pas de créneau exclusivement féminin. Ne pas réimporter.';
  }
  return null;
}
