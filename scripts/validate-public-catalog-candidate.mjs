// Candidate validation only; does not certify publication parity.
export function validateCandidate(snapshot, minimumCount = 1) {
  if (!Number.isSafeInteger(minimumCount) || minimumCount < 1) throw new Error('Invalid minimum count');
  if (snapshot?.schemaVersion !== 1 || !Array.isArray(snapshot.items) || snapshot.count !== snapshot.items.length || snapshot.count < minimumCount) throw new Error('Invalid candidate envelope or count');
  const allowed = new Set(['id','category','title','city','department','region','date_start','date_end']);
  const ids = new Set();
  for (const row of snapshot.items) {
    if (!row || typeof row !== 'object' || Array.isArray(row) || Object.keys(row).some(k => !allowed.has(k))) throw new Error('Unexpected candidate field');
    if (typeof row.id !== 'string' || !row.id.trim() || ids.has(row.id) || typeof row.title !== 'string' || !row.title.trim() || typeof row.category !== 'string' || !row.category.trim() || row.category === 'job') throw new Error('Invalid candidate record');
    for (const key of ['city','department','region','date_start','date_end']) if (row[key] != null && typeof row[key] !== 'string') throw new Error('Invalid candidate field type');
    ids.add(row.id);
  }
  return snapshot.count;
}
