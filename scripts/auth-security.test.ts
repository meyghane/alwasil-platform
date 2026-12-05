import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
test('authentification : aucun secret de secours ni compte permanent dans le code',()=>{
  const source=readFileSync(new URL('../src/lib/user-auth.ts',import.meta.url),'utf8');
  assert.doesNotMatch(source,/const (DIRECT_CREDENTIALS|PERMANENT_ACCOUNTS)/);
  assert.doesNotMatch(source,/fallback_secret/);
});
test('authentification : configuration manquante refuse les sessions',()=>{
  const script=`import assert from 'node:assert/strict';
    const user=await import('./src/lib/user-auth.ts');const admin=await import('./src/lib/admin-auth.ts');
    assert.equal(await user.verifyUserToken('invalid.invalid'),null);
    assert.equal(await admin.verifySessionToken('invalid.invalid'),false);
    assert.equal(await user.authenticateUser('fixture@example.org','fixture-password'),null);
    await assert.rejects(admin.createSessionToken());`;
  execFileSync(process.execPath,['--import','tsx','--input-type=module','-e',script],{cwd:process.cwd(),env:{PATH:process.env.PATH,ADMIN_SESSION_SECRET:''},stdio:'pipe'});
});

test('récupération : aucune réinitialisation via le fournisseur hérité', () => {
  const sources = ['reset-password','change-password'].map(route => readFileSync(
    new URL(`../src/app/api/auth/${route}/route.ts`, import.meta.url), 'utf8'));
  for (const source of sources) {
    assert.doesNotMatch(source, /fallback_secret|updatePassword|RESEND_API_KEY/);
    assert.match(source, /status: 503/);
  }
  assert.equal(existsSync(new URL('../src/app/api/debug-auth/route.ts', import.meta.url)), false);
});
test('authentification : un fournisseur modérateur ne peut pas attribuer le rôle administrateur', () => {
  const script = `import assert from 'node:assert/strict';
    const user = await import('./src/lib/user-auth.ts');
    const email = 'fixture@example.com';
    const mock = (profile) => { globalThis.fetch = async () => Response.json({success:true,user:profile}); };
    mock({id:'s', email, name:'Fixture', role:'admin', permissions:['all']});
    assert.equal(await user.authenticateUser(email,'fixture-password'),null);
    mock({id:'s', email, name:'Fixture', role:'modo', permissions:['all','events']});
    assert.deepEqual((await user.authenticateUser(email,'fixture-password'))?.permissions,['events']);
    mock({id:'s', email:'different@example.com', name:'Fixture', role:'modo', permissions:['events']});
    assert.equal(await user.authenticateUser(email,'fixture-password'),null);
    globalThis.fetch = async () => { throw new Error('Configured admin should not call provider'); };
    const admin = await user.authenticateUser('OWNER@EXAMPLE.COM','fixture-password');
    assert.equal(admin?.role,'admin');
    const token = await user.createUserToken(admin);
    assert.ok(await user.verifyUserToken(token));
    assert.equal(await user.verifyUserToken(token + '.extra'),null);
  `;
  execFileSync(process.execPath,['--import','tsx','--input-type=module','-e',script],{
    cwd:process.cwd(),
    env:{PATH:process.env.PATH,ADMIN_SESSION_SECRET:'test-only-key-at-least-thirty-two-characters',ADMIN_EMAIL:'owner@example.com',ADMIN_PASSWORD:'fixture-password',APPS_SCRIPT_WEBHOOK_URL:'https://fixture.invalid'},
    stdio:'pipe'
  });
});
test('réponses privées : cache désactivé et origine contrôlée', async () => {
  const { privateJson, isCrossOriginMutation } = await import('../src/lib/private-response');
  assert.match(privateJson({ok:true}).headers.get('cache-control') || '', /no-store/);
  assert.match(privateJson({ok:true}).headers.get('x-robots-tag') || '', /noindex/);
  assert.equal(isCrossOriginMutation(new Request('https://al-wasil.fr/api/admin/leads', {headers:{origin:'https://al-wasil.fr'}})), false);
  assert.equal(isCrossOriginMutation(new Request('https://al-wasil.fr/api/admin/leads', {headers:{origin:'https://other.invalid'}})), true);
});
