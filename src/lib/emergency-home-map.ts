import 'server-only';

import type { MapPin } from '@/components/home/HomeNearbyMap';
import { emergencyListings } from './emergency-catalog-dec14';

// Building markers independently verified against public addresses. Never use city centroids.
const verifiedBuildings: Record<string, { lat: number; lng: number }> = {
  'mosquee-de-massy': { lat: 48.7260917, lng: 2.2720556 }, // Official contact address; OSM way 248123702 and Wikimedia Commons.
  'grande-mosquee-de-lyon-badr-eddine': { lat: 45.7367889, lng: 4.8902417 }, // Ville de Lyon and Wikimedia Commons.
  'mosquee-de-l-union-umh-montpellier': { lat: 43.62217, lng: 3.84543 }, // UMH contact and OSM node 3173159710.
  'mosquee-aicha-de-montpellier': { lat: 43.58188, lng: 3.86816 }, // Centre Aïcha contact and OSM way 74292525.
  'mosquee-al-ihsane-strasbourg-port-du-rhin': { lat: 48.57317, lng: 7.79410 }, // Al Ihsane Port du Rhin and OSM way 48299281.
};

export function emergencyHomeMapPins(): MapPin[] {
  return emergencyListings('mosque').flatMap((row): MapPin[] => {
    const position = verifiedBuildings[row.slug];
    if (!position || !row.address) return [];
    return [{ ...position, id: row.id + ':mosques', itemId: row.id, kind: 'mosques',
      path: row.path, title: row.title, city: row.city, address: row.address, note: '' }];
  });
}
