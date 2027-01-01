import test from 'node:test';
import assert from 'node:assert/strict';
import {isolatedCataloguePreview,isolatedPreviewAllowed} from '../src/lib/catalog-preview-policy';

test('isolation needs explicit flag and preview environment, never production',()=>{
 assert.equal(isolatedCataloguePreview({VERCEL_ENV:'preview',ALWASIL_CATALOG_PREVIEW_ISOLATED:'true'}),true);
 assert.equal(isolatedCataloguePreview({VERCEL_ENV:'production',ALWASIL_CATALOG_PREVIEW_ISOLATED:'true'}),false);
 assert.equal(isolatedCataloguePreview({VERCEL_ENV:'preview',ALWASIL_CATALOG_PREVIEW_ISOLATED:'false'}),false);
});
test('isolated preview permits only read catalogue APIs and deterministic chat POST',()=>{
 for(const route of ['/api/evenements','/api/cagnottes','/api/mosques','/api/justice','/api/communes','/api/public/site-search','/api/public/items/11111111-1111-4111-8111-111111111111']){
  assert.equal(isolatedPreviewAllowed(route,'GET'),true);assert.equal(isolatedPreviewAllowed(route,'HEAD'),true);assert.equal(isolatedPreviewAllowed(route,'POST'),false);
 }
 assert.equal(isolatedPreviewAllowed('/api/chat','POST'),true);
 for(const route of ['/api/admin/database','/api/admin/agents','/api/contact','/api/audience','/api/cron/catalog-sync','/api/cron/agents','/api/auto/cleanup','/api/auth/login','/api/telegram-setup','/api/telegram-webhook','/api/revalidate','/api/scraper/ingest-events','/api/moderate','/api/ajout-rapide','/api/pusher-auth','/api/chat-interne','/admin','/admin/login','/modo','/modo/login']){
  for(const method of ['GET','HEAD','POST','PATCH','DELETE'])assert.equal(isolatedPreviewAllowed(route,method),false,route+' '+method);
 }
 assert.equal(isolatedPreviewAllowed('/education','GET'),true);
});

