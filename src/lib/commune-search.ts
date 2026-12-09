import { point, type GeoPoint } from './nearby';

export type CommuneOption = { code: string; label: string; center: GeoPoint };

export function communeQuery(input: string): string | null {
 const query = input.normalize('NFC').trim().replace(/\s+/g, ' ');
 return query.length >= 2 && query.length <= 60 &&
  /^(?:[0-9]{5}|[\p{L}][\p{L}\p{M} .’'-]+)$/u.test(query) ? query : null;
}

export function communeOptions(payload: unknown): CommuneOption[] {
 if (!Array.isArray(payload)) return [];
 const seen = new Set<string>();
 const options: CommuneOption[] = [];
 for (const candidate of payload.slice(0, 12)) {
  if (!candidate || typeof candidate !== 'object') continue;
  const { code, nom, codeDepartement, centre } = candidate;
  if (typeof code !== 'string' || !/^[0-9A-Z]{5}$/.test(code) || seen.has(code) ||
      typeof nom !== 'string' || !nom.trim() || nom.length > 120 || centre?.type !== 'Point' ||
      !Array.isArray(centre.coordinates)) continue;
  const [lng, lat] = centre.coordinates;
  const center = point(lat, lng);
  if (!center) continue;
  const department = typeof codeDepartement === 'string' && /^[0-9A-Z]{2,3}$/.test(codeDepartement) ? ' (' + codeDepartement + ')' : '';
  seen.add(code);
  options.push({ code, label: nom.trim() + department, center });
 }
 return options.slice(0, 8);
}
