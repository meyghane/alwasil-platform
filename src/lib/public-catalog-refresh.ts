import 'server-only';

import { getEvents } from './db-queries';
import { getNearbyLocations } from './public-nearby';
import { buildPublicCatalog } from './public-catalog-model';
import { listLivePublicListingDetails } from './public-listing-live';

export async function refreshPublicCatalog() {
  const [listings, events] = await Promise.all([listLivePublicListingDetails(), getEvents(true)]);
  const catalog = buildPublicCatalog(listings, events);
  const ids = catalog.events.map(event => event.id);
  return { ...catalog, locations: await getNearbyLocations('event', ids) };
}
