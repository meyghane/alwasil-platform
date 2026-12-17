// Read-only recovery inventory. No database or network access.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const pathPattern = /^\/fiches\/([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})\/([^/]+)$/i;
export function reconcile(paths, entries) {
  const historical = new Map();
  for (const path of paths) {
    const match = typeof path === 'string' && path.match(pathPattern);
    if (!match) throw new Error('Invalid historical listing path');
    if (historical.has(path)) throw new Error('Duplicate historical path');
    historical.set(path, match[1].toLowerCase());
  }
  const byId = new Map();
  for (const entry of entries) {
    const path = '/fiches/' + entry.id + '/' + entry.slug;
    if (!pathPattern.test(path)) throw new Error('Invalid recovery entry');
    const id = entry.id.toLowerCase();
    if (byId.has(id)) throw new Error('Duplicate recovery ID');
    byId.set(id, path);
  }
  const historicalIds = new Set(historical.values());
  const matched = [...historical].filter(([, id]) => byId.has(id));
  return {
    historicalPaths: historical.size,
    recoveryEntries: byId.size,
    matchedById: matched.length,
    exactPaths: matched.filter(([path,id]) => byId.get(id) === path).length,
    renamedPaths: matched.filter(([path,id]) => byId.get(id) !== path).map(([path,id]) => ({ historicalPath: path, recoveryPath: byId.get(id) })),
    missingPaths: [...historical].filter(([,id]) => !byId.has(id)).map(([path]) => path),
    newRecoveryPaths: [...byId].filter(([id]) => !historicalIds.has(id)).map(([,path]) => path),
  };
}
export function readRecoveryEntries(source) {
  const start = source.indexOf('const selection: Entry[] = [');
  const end = source.indexOf('\n];', start);
  if (start < 0 || end < 0) throw new Error('Recovery selection not found');
  // Existing selection uses JSON object literals; fail closed if format changes.
  return JSON.parse(source.slice(source.indexOf('[', start + 'const selection: Entry[] = '.length), end + 2));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const paths = JSON.parse(readFileSync(new URL('../src/data/emergency-sitemap-dec14.json', import.meta.url), 'utf8'));
  const entries = readRecoveryEntries(readFileSync(new URL('../src/lib/emergency-catalog-dec14.ts', import.meta.url), 'utf8'));
  const report = reconcile(paths, entries);
  console.log(JSON.stringify(report, null, 2));
}
