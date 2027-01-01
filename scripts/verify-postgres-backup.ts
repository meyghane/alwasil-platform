// Restore to an ephemeral PGlite database only; never reads DATABASE_URL or writes a remote server.
// Output is aggregate counts and checksum; no records, SQL, auth data or credentials are logged.
import {PGlite} from '@electric-sql/pglite';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const [dump,expected]=process.argv.slice(2);if(!dump||!expected||!/^[a-f0-9]{64}$/i.test(expected))throw Error('Usage: tsx scripts/verify-postgres-backup.ts <private dump path> <expected SHA256>');
const pgRestore=process.env.PG_RESTORE_BIN || 'pg_restore';
const actual=createHash('sha256').update(readFileSync(dump)).digest('hex');
if(actual!==expected.toLowerCase())throw Error('Dump SHA mismatch');
let stage='start';
const db=new PGlite();
const args=['--no-owner','--no-acl','--no-comments','--no-tablespaces','--no-security-labels'];
const extract=(section:string)=>execFileSync(pgRestore,[...args,'--section='+section,'--file=-',dump],{encoding:'utf8',maxBuffer:30*1024*1024,stdio:['ignore','pipe','pipe']});
const sanitize=(sql:string)=>sql.split('\n').filter(line=>!/^\\(?:un)?restrict\s/.test(line)&&!/^SET transaction_timeout\s*=/.test(line)).join('\n');
try{
 stage='pre-data';
 await db.exec(sanitize(extract('pre-data')));
 stage='data';
 const lines=extract('data').split('\n');let plain:string[]=[],tables=0,rows=0,publicTables=0;
 const flush=async()=>{if(plain.length){const sql=sanitize(plain.join('\n'));plain=[];if(sql.trim())await db.exec(sql);}};
 for(let i=0;i<lines.length;i++){
  const m=lines[i].match(/^COPY (.+) FROM stdin;$/);
  if(!m){plain.push(lines[i]);continue;}
  await flush();const data:string[]=[];
  for(i++;i<lines.length&&lines[i]!=='\\.';i++)data.push(lines[i]);
  if(i>=lines.length)throw Error('Unterminated COPY');
  const body=data.length?data.join('\n')+'\n':'';
  stage='copy-table-'+(tables+1);
  const out=await db.query("COPY "+m[1]+" FROM '/dev/blob';",[],{blob:new Blob([body])});
  tables++;rows+=out.affectedRows??data.length;if(m[1].startsWith('public.'))publicTables++;
 }
 await flush();
 stage='post-data';
 await db.exec(sanitize(extract('post-data')));
 stage='integrity';
 const [counts,constraints,schemas]=await Promise.all([
  db.query("SELECT status,count(*)::int count FROM public.items GROUP BY status ORDER BY status"),
  db.query("SELECT count(*)::int count FROM pg_constraint WHERE connamespace='public'::regnamespace"),
  db.query("SELECT table_schema,count(*)::int count FROM information_schema.tables WHERE table_schema IN ('public','drizzle','neon_auth') AND table_type='BASE TABLE' GROUP BY table_schema ORDER BY table_schema")
 ]);
 console.log(JSON.stringify({ok:true,sha256:actual,tables,publicTables,rows,schemas:schemas.rows,itemStatuses:counts.rows,publicConstraints:constraints.rows[0]?.count}));
}catch(e){console.error(JSON.stringify({ok:false,stage,code:(e as {code?:string})?.code||'unknown'}));process.exitCode=1;}finally{await db.close();}

