// Read-only audit. Inputs: authoritative public projection and observed public URLs.
// Never infer publication eligibility from a sitemap or from a missing source row.
const pathPattern = /^\/fiches\/([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})\/[a-z0-9]+(?:-[a-z0-9]+)*$/;
const states = new Set(['active', 'expired', 'withdrawn', 'excluded']);
const canonical = value => typeof value === 'string' ? pathPattern.exec(value) : null;

export function compareCatalogue({ projection, indexedPaths, observations = [] }) {
  if (![projection, indexedPaths, observations].every(Array.isArray)) throw new TypeError('Expected three input arrays');
  const expected = new Map(), observed = new Map(), pathsById = new Map(), duplicates = new Set();
  const indexed = new Set();
  for (const row of projection) {
    const id = canonical(row.path)?.[1];
    if (!id || !states.has(row.state) || expected.has(id)) throw new Error('Invalid or duplicate projection entry');
    expected.set(id, row);
  }
  for (const path of indexedPaths) {
    const id = canonical(path)?.[1];
    if (!id) throw new Error('Invalid indexed fiche path');
    if (indexed.has(path) || (pathsById.has(id) && pathsById.get(id) !== path)) duplicates.add(id);
    indexed.add(path);
    pathsById.set(id, path);
  }
  for (const record of observations) {
    if (!canonical(record.path) || observed.has(record.path) ||
      !Number.isInteger(record.status) || record.status < 100 || record.status > 599) {
      throw new Error('Invalid or duplicate HTTP observation');
    }
    observed.set(record.path, record);
  }
  const findings = [];
  for (const [id, row] of expected) {
    const sample = observed.get(row.path);
    if (row.state === 'active') {
      if (!indexed.has(row.path)) findings.push({ path: row.path, kind: pathsById.has(id) ? 'canonical-mismatch' : 'missing-active' });
      if (!sample) findings.push({ path: row.path, kind: 'unchecked-active' });
      else if (sample.status !== 200 || sample.canonicalPath !== row.path || sample.indexable !== true)
        findings.push({ path: row.path, kind: 'failed-active' });
    } else {
      if (pathsById.has(id)) findings.push({ path: row.path, kind: 'inactive-indexed', state: row.state });
      if (sample?.status === 200) findings.push({ path: row.path, kind: 'inactive-still-served', state: row.state });
    }
  }
  for (const path of indexed) if (!expected.has(canonical(path)[1])) findings.push({ path, kind: 'unknown-indexed' });
  for (const id of duplicates) findings.push({ path: pathsById.get(id), kind: 'duplicate-index' });
  const counts = Object.fromEntries([...new Set(findings.map(f => f.kind))].sort()
    .map(kind => [kind, findings.filter(f => f.kind === kind).length]));
  const active = [...expected.values()].filter(r => r.state === 'active').length;
  return { active, indexed: indexed.size, counts, findings, allActiveVerified: active > 0 && findings.length === 0 };
}
