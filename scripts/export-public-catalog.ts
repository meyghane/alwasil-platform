import { rename, writeFile } from 'node:fs/promises';

if (process.env.VERCEL_ENV === 'production' || process.env.ALWASIL_EXPORT_PUBLIC_CATALOG === '1') {
  const { refreshPublicCatalog } = await import('../src/lib/public-catalog-refresh');
  const snapshot = await refreshPublicCatalog();
  if (!snapshot.listings.length) throw new Error('Public catalog export refused: no listing.');
  const path = new URL('../src/data/public-catalog-seed.json', import.meta.url);
  const temp = new URL('../src/data/public-catalog-seed.json.tmp', import.meta.url);
  await writeFile(temp, JSON.stringify(snapshot) + '\n');
  await rename(temp, path);
  console.info(`Prepared public snapshot: ${snapshot.listings.length} listings, ${snapshot.events.length} event records.`);
}
