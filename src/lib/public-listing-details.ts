import 'server-only';

import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { gzipSync, gunzipSync } from 'node:zlib';
import seedJson from '../data/public-catalog-seed.json';
import { hydrateListing, loadPublishedCatalog, type PublicCatalog } from './public-catalog-model';
import { refreshPublicCatalog } from './public-catalog-refresh';
import { PUBLIC_LISTING_UUID, type ListingCategory } from './public-listing-live';

export { PUBLIC_LISTING_UUID, type PublicListingDetail } from './public-listing-live';

const readCache = unstable_cache(
  async () => gzipSync(JSON.stringify(await refreshPublicCatalog())).toString('base64'),
  ['alwasil-public-catalog-v1'],
  { revalidate: 900, tags: ['alwasil-public-catalog'] },
);

export const readPublicCatalog = cache(() => loadPublishedCatalog(
  async () => JSON.parse(gunzipSync(Buffer.from(await readCache(), 'base64')).toString('utf8')) as PublicCatalog,
  seedJson as PublicCatalog | null,
));

export async function getPublicListingDetail(id: string) {
  if (!PUBLIC_LISTING_UUID.test(id)) return null;
  const catalog = await readPublicCatalog();
  const row = catalog.listings.find(entry => entry.id === id.toLowerCase());
  if (!row && catalog.fallback) throw new Error('Listing unavailable in fallback catalog');
  return row ? hydrateListing(row) : null;
}

export async function getPublicListingLinks(category: ListingCategory): Promise<Record<string, string>> {
  try {
    return Object.fromEntries((await readPublicCatalog()).listings.filter(row => row.category === category).map(({ id, path }) => [id, path]));
  } catch { return {}; }
}

export async function getPublicListingSitemapEntries(): Promise<Array<{ url: string; lastModified?: Date }>> {
  return (await readPublicCatalog()).listings.map(({ path, updatedAt }) => ({
    url: 'https://al-wasil.fr' + path,
    ...(updatedAt ? { lastModified: new Date(updatedAt) } : {}),
  }));
}
