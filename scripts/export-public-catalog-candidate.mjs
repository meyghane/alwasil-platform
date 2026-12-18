import { writeFile, rename, mkdir, unlink } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { validateCandidate } from './validate-public-catalog-candidate.mjs';
import { editorialExclusionReason } from '../src/lib/editorial-exclusions.ts';
import { itemEventDate, normalizeEventDate } from '../src/lib/event-dates.ts';

// One read-only, narrow projection. The JSON fields below are used in memory
// for eligibility only and must never be serialized into the public candidate.
export const CANDIDATE_SQL = `select id::text, category::text, title, city, department, region,
  to_char(date_start at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as date_start,
  to_char(date_end at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as date_end,
  metadata->'subType' as sub_type,
  metadata->'requiresEnrichment' as requires_enrichment,
  metadata #> '{editorialExclusion,excluded}' as editorial_excluded,
  jsonb_build_object('type', metadata #> '{raw,type}', 'title', metadata #> '{raw,title}',
    'name', metadata #> '{raw,name}', 'city', metadata #> '{raw,city}', 'ville', metadata #> '{raw,ville}',
    'address', metadata #> '{raw,address}', 'adresse', metadata #> '{raw,adresse}',
    'date_iso', metadata #> '{raw,date_iso}', 'date', metadata #> '{raw,date}',
    'endDate', metadata #> '{raw,endDate}', 'dateEnd', metadata #> '{raw,dateEnd}',
    'campaignStatus', metadata #> '{raw,campaignStatus}', 'isActive', metadata #> '{raw,isActive}',
    'agencyContactVerified', metadata #> '{raw,agencyContactVerified}') as eligibility,
  case when metadata #>> '{futureMap,status}' = 'verified'
    and metadata #>> '{futureMap,precision}' in ('building','address')
    then coalesce(metadata #>> '{futureMap,address}', metadata #>> '{futureMap,adresse}') end as verified_map_address,
  case when category::text = 'hajj' and metadata->>'subType' = 'package' then exists (
    select 1 from public.partners p where p.id::text = coalesce(nullif(items.metadata #>> '{raw,partnerId}', ''), items.metadata #>> '{raw,partner_id}')
      and p.status = 'verified' and nullif(btrim(p.email), '') is not null
      and nullif(btrim(p.source_url), '') is not null and p.verified_at is not null
  ) else false end as partner_verified,
  count(*) over()::int as source_count
from public.items where status::text = 'approved' and is_spam = false
  and category::text in ('event','solidarity','institute','health','library','pool','hajj','justice')
order by id`;

const subtypes = {
  event: ['event'], solidarity: ['cagnotte','association','initiative','visite_malade','voyage_humanitaire'],
  institute: ['institut','mosquee'], health: ['psy','hijama','medical'], library: ['librairie'],
  pool: ['piscine'], hajj: ['agence','package'], justice: ['legal_resource'],
};
const plain = value => typeof value === 'string' ? value.trim() : '';
const record = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const parisDate = () => new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Paris', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());

export function candidateExclusion(row, today) {
  if (row.requires_enrichment === true || row.editorial_excluded === true) return 'editorial_flag';
  const raw = record(row.eligibility);
  if (!Object.hasOwn(subtypes, row.category)) return 'category';
  // Reuse the production editorial predicate rather than duplicating its patterns.
  const subject = {category:row.category, subType:row.sub_type, type:raw.type,
    title:plain(raw.title) || plain(raw.name) || row.title,
    city:plain(raw.city) || plain(raw.ville) || row.city,
    address:plain(raw.address) || plain(raw.adresse)};
  if (editorialExclusionReason(subject) || editorialExclusionReason({...subject, title:row.title, city:row.city || subject.city}) ||
      (row.verified_map_address && editorialExclusionReason({...subject, address:row.verified_map_address}))) return 'editorial_rule';
  if (!subtypes[row.category].includes(row.sub_type) && !(row.category === 'institute' && raw.type === 'mosquee')) return 'subtype';
  if (row.category === 'event') {
    const start = itemEventDate(raw, row.date_start == null ? null : new Date(row.date_start));
    const end = normalizeEventDate(raw.endDate ?? raw.dateEnd ?? row.date_end);
    if (!start || (end && end < start) || (end ?? start) < today) return 'event_date';
  }
  if (row.category === 'solidarity' && row.sub_type === 'cagnotte') {
    const state = plain(raw.campaignStatus).toLowerCase();
    if (state ? state !== 'active' : raw.isActive !== true) return 'inactive_fundraiser';
  }
  if (row.category === 'hajj' && row.sub_type === 'package' && (row.partner_verified !== true || raw.agencyContactVerified !== true)) return 'unverified_partner';
  return null;
}

export function buildCandidate(rows, {minimumCount, today = parisDate()} = {}) {
  if (!Number.isSafeInteger(minimumCount) || minimumCount < 1) throw new Error('Provide verified CATALOG_MIN_COUNT');
  if (!Array.isArray(rows) || !rows.length || rows.some(row => row.source_count !== rows.length)) throw new Error('Incomplete source result; preserve last good snapshot');
  const items = [], excluded = {}, seen = new Set();
  for (const row of rows) {
    if (typeof row.id !== 'string' || seen.has(row.id)) throw new Error('Duplicate or invalid source ID');
    seen.add(row.id);
    const reason = candidateExclusion(row, today);
    if (reason) { excluded[reason] = (excluded[reason] || 0) + 1; continue; }
    const raw = record(row.eligibility);
    // Explicit allowlist: never spread the query row or metadata.
    items.push({id:row.id, category:row.category, title:plain(raw.title) || plain(raw.name) || row.title,
      city:plain(raw.city) || plain(raw.ville) || row.city, department:row.department, region:row.region,
      date_start:row.date_start, date_end:row.date_end});
  }
  const snapshot = {schemaVersion:1, count:items.length, items};
  validateCandidate(snapshot, minimumCount);
  return {snapshot, excluded, sourceCount:rows.length};
}

export async function writeCandidate(target, snapshot, minimumCount) {
  validateCandidate(snapshot, minimumCount);
  const path = resolve(target);
  await mkdir(dirname(path), {recursive:true, mode:0o700});
  const temp = path + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temp, JSON.stringify(snapshot, null, 2), {flag:'wx',mode:0o600});
    await rename(temp,path);
  } catch (error) {
    await unlink(temp).catch(() => {});
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const target = process.argv[2];
  const minimumCount = Number(process.env.CATALOG_MIN_COUNT);
  if (!target || !process.env.DATABASE_URL || !Number.isSafeInteger(minimumCount) || minimumCount < 1) throw new Error('Provide private candidate output path, DATABASE_URL and verified CATALOG_MIN_COUNT');
  const { neon } = await import('@neondatabase/serverless');
  const sql = neon(process.env.DATABASE_URL);
  const rows = await sql.query(CANDIDATE_SQL);
  const {snapshot, excluded, sourceCount} = buildCandidate(rows, {minimumCount});
  await writeCandidate(target, snapshot, minimumCount);
  console.log(JSON.stringify({candidate:true,count:snapshot.count,sourceCount,excluded}));
}
