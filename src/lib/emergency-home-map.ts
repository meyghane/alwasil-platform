import 'server-only';

import type { MapPin } from '@/components/home/HomeNearbyMap';
import { point } from './nearby';
import { emergencyListings } from './emergency-catalog-dec14';

// Building markers independently verified against public addresses. Never use city centroids.
const verifiedBuildings: Record<string, { lat: number; lng: number; publicAddress: string }> = {
  'ecd5e689-e6ba-4757-a2ad-e9b34b498b09': { lat: 48.7260917, lng: 2.2720556, publicAddress: "123 avenue de Paris, 91300 Massy" }, // Official contact address; OSM way 248123702 and Wikimedia Commons.
  'a0fb1e3a-ddd2-4319-b517-436934bfab1a': { lat: 45.7367889, lng: 4.8902417, publicAddress: "146 boulevard Pinel, 69008 Lyon" }, // Ville de Lyon and Wikimedia Commons.
  'df98125a-696e-4689-8131-9ab24fbcea24': { lat: 43.62217, lng: 3.84543, publicAddress: "949 avenue du Professeur Louis Ravas, 34080 Montpellier" }, // UMH contact and OSM node 3173159710.
  '53ec8d3e-1aff-4e7a-a93b-6c31527b16e9': { lat: 43.58188, lng: 3.86816, publicAddress: "4832 rue de la Jeune Parque, 34070 Montpellier" }, // Centre Aïcha contact and OSM way 74292525.
  'cedb146c-5242-433a-a33f-6e6a185069a2': { lat: 48.57317, lng: 7.79410, publicAddress: "10 rue Coulaux, 67000 Strasbourg" }, // Al Ihsane Port du Rhin and OSM way 48299281.
};

type MosquePositionInput = Pick<ReturnType<typeof emergencyListings>[number], 'id' | 'path' | 'title' | 'city' | 'address'>;
const key = (address: string) => address.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase();

export function projectEmergencyMosquePins(rows: readonly MosquePositionInput[]): MapPin[] {
  const claimed = new Set<string>();
  const duplicated = new Set<string>();
  for (const row of rows) {
    if (claimed.has(row.id)) duplicated.add(row.id);
    claimed.add(row.id);
  }
  return rows.flatMap((row): MapPin[] => {
    const known = verifiedBuildings[row.id];
    const canonical = /^\/fiches\/([0-9a-f-]{36})\/[a-z0-9]+(?:-[a-z0-9]+)*$/.exec(row.path);
    if (!known || duplicated.has(row.id) || canonical?.[1] !== row.id ||
        key(row.address) !== key(known.publicAddress)) return [];
    const location = point(known.lat, known.lng);
    if (!location) return [];
    return [{ ...location, id: row.id + ':mosques', itemId: row.id, kind: 'mosques',
      path: row.path, title: row.title, city: row.city, address: row.address, note: '' }];
  });
}

export function emergencyHomeMapPins(): MapPin[] {
  return projectEmergencyMosquePins(emergencyListings('mosque'));
}
