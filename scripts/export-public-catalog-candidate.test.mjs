import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, stat, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { candidateExclusion, buildCandidate, writeCandidate, CANDIDATE_SQL } from './export-public-catalog-candidate.mjs';

const today = '2026-12-18';
const base = {id:'a',category:'institute',sub_type:'mosquee',title:'Fixture',city:'Massy',department:'91',region:null,date_start:null,date_end:null,eligibility:{},source_count:1};
const rule = overrides => candidateExclusion({...base,...overrides},today);
const build = (rows, minimumCount = 1) => buildCandidate(rows.map(row => ({...row,source_count:rows.length})),{minimumCount,today});
test('SQL is read-only and selects explicit eligible fields without raw metadata or contact projection', () => {
  assert.match(CANDIDATE_SQL,/^select /i); assert.match(CANDIDATE_SQL,/is_spam = false/); assert.match(CANDIDATE_SQL,/status::text = 'approved'/);
  assert.match(CANDIDATE_SQL,/count\(\*\) over\(\)/); assert.doesNotMatch(CANDIDATE_SQL,/select\s+\*|metadata\s*,|p\.email\s+as/i);
});
test('rejects explicit metadata flags',()=>{
  assert.equal(rule({requires_enrichment:true}),'editorial_flag'); assert.equal(rule({editorial_excluded:true}),'editorial_flag');
});
test('uses existing editorial predicate with raw subtype, title, city and address',()=>{
  assert.equal(rule({category:'health',sub_type:'roqya'}),'editorial_rule');
  assert.equal(rule({category:'event',sub_type:'event',eligibility:{title:'Conférence sur le soufisme'}}),'editorial_rule');
  assert.equal(rule({category:'pool',sub_type:'piscine',eligibility:{name:'Centre aquatique',ville:'Clichy-la-Garenne'}}),'editorial_rule');
  assert.equal(rule({category:'pool',sub_type:'piscine',city:'Clichy',verified_map_address:'1 rue Martre'}),'editorial_rule');
  assert.equal(rule({category:'pool',sub_type:'piscine',title:'Piscine',city:'Clichy-sous-Bois'}),null);
  assert.equal(rule({category:'institute',eligibility:{type:'mosquee'}}),null);
});
test('rejects unknown categories/subtypes, preserves approved mosque aliases',()=>{
  assert.equal(rule({category:'job'}),'category'); assert.equal(rule({sub_type:'unknown'}),'subtype');
  assert.equal(rule({sub_type:'legacy',eligibility:{type:'mosquee'}}),null);
});
test('rejects expired, missing and inverted dates; accepts upcoming and ongoing events',()=>{
  const event={category:'event',sub_type:'event'};
  assert.equal(rule(event),'event_date'); assert.equal(rule({...event,eligibility:{date:'17 décembre 2026'}}),'event_date');
  assert.equal(rule({...event,eligibility:{date:'19 décembre 2026',endDate:'18 décembre 2026'}}),'event_date');
  assert.equal(rule({...event,date_start:'2026-12-19T10:00:00.000Z'}),null);
  assert.equal(rule({...event,eligibility:{date:'2026-12-17',endDate:'2026-12-19'}}),null);
});
test('fundraising and Hajj partner requirements are conservative',()=>{
  assert.equal(rule({category:'solidarity',sub_type:'cagnotte',eligibility:{isActive:true,campaignStatus:'closed'}}),'inactive_fundraiser');
  assert.equal(rule({category:'solidarity',sub_type:'cagnotte',eligibility:{campaignStatus:'active'}}),null);
  assert.equal(rule({category:'hajj',sub_type:'package',eligibility:{agencyContactVerified:true}}),'unverified_partner');
  assert.equal(rule({category:'hajj',sub_type:'package',eligibility:{agencyContactVerified:true},partner_verified:true}),null);
});
test('allows only eight public fields, counts exclusions and uses public title aliases',()=>{
  const {snapshot,excluded,sourceCount}=build([{...base,eligibility:{name:'Public name',email:'private@example.invalid'},privateField:'secret'}, {...base,id:'b',requires_enrichment:true}]);
  assert.equal(sourceCount,2); assert.deepEqual(excluded,{editorial_flag:1}); assert.equal(snapshot.items[0].title,'Public name');
  assert.deepEqual(Object.keys(snapshot.items[0]).sort(),['id','category','title','city','department','region','date_start','date_end'].sort());
  assert.doesNotMatch(JSON.stringify(snapshot),/secret|private|eligibility/);
});
test('fails closed on truncated, empty, duplicate or below-minimum export',()=>{
  assert.throws(()=>buildCandidate([{...base,source_count:2}],{minimumCount:1,today}),/Incomplete/);
  assert.throws(()=>buildCandidate([],{minimumCount:1,today})); assert.throws(()=>build([base,base]),/Duplicate/);
  assert.throws(()=>build([base],2)); assert.throws(()=>buildCandidate([base],{today}),/MIN_COUNT/);
});
test('atomic writer preserves previous valid export when replacement validation fails',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'candidate-')); const path=join(dir,'snapshot.json');
  try { const {snapshot}=build([base]); await writeCandidate(path,snapshot,1); const good=await readFile(path,'utf8');
    assert.equal((await stat(path)).mode & 0o777,0o600);
    await assert.rejects(writeCandidate(path,{schemaVersion:1,count:0,items:[]},1)); assert.equal(await readFile(path,'utf8'),good);
  } finally {await rm(dir,{recursive:true,force:true});}
});
