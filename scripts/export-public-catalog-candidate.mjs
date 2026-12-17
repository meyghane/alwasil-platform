import { neon } from '@neondatabase/serverless';
import { writeFile, rename, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { validateCandidate } from './validate-public-catalog-candidate.mjs';

const target = process.argv[2];
if (!target || !process.env.DATABASE_URL) throw new Error('Provide candidate output path and DATABASE_URL');
const sql = neon(process.env.DATABASE_URL);
// Candidate only: never export metadata, contacts, auth, or unreviewed descriptions.
const rows = await sql`select id::text, category::text, title, city, department, region, date_start, date_end
from public.items where status::text='approved' and is_spam is not true and category::text <> 'job' order by id`;
if (!rows.length) throw new Error('Empty export; preserve last good snapshot');
const snapshot = {schemaVersion:1, count:rows.length, items:rows};
validateCandidate(snapshot, Number(process.env.CATALOG_MIN_COUNT ?? 1));
const path = resolve(target);
await mkdir(dirname(path), {recursive:true});
const temp = path + '.' + randomUUID() + '.tmp';
await writeFile(temp, JSON.stringify(snapshot, null, 2), {flag:'wx',mode:0o600});
await rename(temp,path);
console.log(JSON.stringify({candidate:true,count:rows.length}));
