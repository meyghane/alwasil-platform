import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
test('catalog source migration journals committed inserts, updates, deletes, partner updates, rollback and truncate', async()=>{
 const db=new PGlite();
 try{
  await db.exec("CREATE TABLE public.items(id uuid PRIMARY KEY,title text); CREATE TABLE public.partners(id uuid PRIMARY KEY,status text);");
  await db.exec(await readFile(new URL('../docs/catalog-source-revision.sql',import.meta.url),'utf8'));
  const id='11111111-1111-4111-8111-111111111111';
  const rev=async()=>Number((await db.query('SELECT revision FROM catalog_source_revision')).rows[0].revision);
  const changes=async()=> (await db.query('SELECT revision,item_id,full_refresh FROM catalog_item_changes ORDER BY revision')).rows;
  assert.equal(await rev(),1);
  await db.query('INSERT INTO items VALUES($1,$2)',[id,'original']);assert.equal(await rev(),2);
  await db.query('UPDATE items SET title=$1 WHERE id=$2',['updated',id]);assert.equal(await rev(),3);
  await db.exec('BEGIN');await db.query('DELETE FROM items WHERE id=$1',[id]);assert.equal(await rev(),4);await db.exec('ROLLBACK');assert.equal(await rev(),3);
  await db.query('DELETE FROM items WHERE id=$1',[id]);assert.equal(await rev(),4);
  await db.query('INSERT INTO partners VALUES($1,$2)',[id,'verified']);assert.equal(await rev(),5);
  await db.exec('TRUNCATE items');assert.equal(await rev(),6);
  assert.deepEqual((await changes()).map(r=>[Number(r.revision),r.item_id,r.full_refresh]),[[2,id,false],[3,id,false],[4,id,false],[6,null,true]]);
 }finally{await db.close();}
});

