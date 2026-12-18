export type SearchEntry = { title: string; path: string; context: string };

export function normalizeSearch(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function searchEntries(entries: SearchEntry[], query: string, limit = 12) {
  const key = normalizeSearch(query.slice(0, 100));
  if (key.length < 2) return [];
  const tokens = [...new Set(key.split(' '))];
  const found = new Map<string, { entry: SearchEntry; score: number }>();
  for (const entry of entries) {
    if (!/^\/(?!\/)[a-z0-9/%-]*$/i.test(entry.path)) continue;
    const title = normalizeSearch(entry.title), context = normalizeSearch(entry.context);
    if (!tokens.every(token => title.includes(token) || context.includes(token))) continue;
    const score = (title === key ? 100 : title.startsWith(key) ? 80 : title.includes(key) ? 60 : 0)
      + tokens.reduce((sum, token) => sum + (title.split(' ').includes(token) ? 7 : title.includes(token) ? 4 : 1), 0);
    if ((found.get(entry.path)?.score ?? -1) < score) found.set(entry.path, { entry, score });
  }
  return [...found.values()].sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title, 'fr') || a.entry.path.localeCompare(b.entry.path))
    .slice(0, limit).map(({ entry }) => entry);
}
