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
    assert.equal(await admin.verifyValidationToken('invalid.invalid'),null);
    assert.equal(await user.authenticateUser('fixture@example.org','fixture-password'),null);
    await assert.rejects(admin.createValidationToken({ id: 'fixture' }));`;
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

test('sessions internes : format versionné, rôle, expiration et invalidation', () => {
 const script = `import assert from 'node:assert/strict';
  const user = await import('./src/lib/user-auth.ts');
  const admin = await import('./src/lib/admin-auth.ts');
  const ownerEmail = 'owner@example.com';
  let providerCalls = 0;
  globalThis.fetch = async () => { providerCalls++; return Response.json({success:true,user:{id:'m1',email:'moderator@example.com',role:'modo',name:'Équipe',permissions:['events']}}); };
  assert.equal(await user.authenticateAdmin('moderator@example.com','fixture-password'), null);
  assert.equal(providerCalls, 0);
  const owner = await user.authenticateAdmin(ownerEmail,'fixture-password');
  assert.equal(owner?.role,'admin');
  const ownerToken = await user.createUserToken(owner);
  assert.match(ownerToken, /^v1\\./);
  assert.deepEqual(await user.verifyUserToken(ownerToken), owner);
  const old = Date.now;
  const issued = old();
  Date.now = () => issued + 9 * 3600000;
  assert.equal(await user.verifyUserToken(ownerToken), null);
  Date.now = () => issued - 2000;
  assert.equal(await user.verifyUserToken(ownerToken), null);
  Date.now = old;
  const mod = await user.authenticateUser('moderator@example.com','fixture-password');
  const modToken = await user.createUserToken(mod);
  assert.equal((await user.verifyUserToken(modToken))?.name,'Équipe');
  assert.equal((await user.verifyUserToken(modToken))?.role,'modo');
  assert.equal(await user.verifyUserToken(ownerToken.replace(/^v1/, 'legacy')),null);
  await assert.rejects(user.createUserToken({...owner,id:'other'}));
  process.env.ADMIN_PASSWORD = 'new-fixture-password';
  assert.equal(await user.verifyUserToken(ownerToken), null);
  const renewedOwner = await user.authenticateAdmin(ownerEmail,'new-fixture-password');
  const renewedToken = await user.createUserToken(renewedOwner);
  assert.ok(await user.verifyUserToken(renewedToken));
  const invite = await admin.createModeratorInvite({email:'moderator@example.com',name:'Équipe',permissions:['events']});
  assert.equal((await admin.readModeratorInvite(invite))?.role,'modo');
  assert.equal(await admin.readModeratorInvite(renewedToken), null);
  assert.equal(await user.verifyUserToken(invite), null);
  const action = await admin.createValidationToken({ id: 'fixture' });
  assert.equal(await user.verifyUserToken(action),null);
  assert.ok(await admin.verifyValidationToken(action));
  process.env.STAFF_SESSION_EPOCH = 'fixture-global-invalidation';
  assert.equal(await user.verifyUserToken(renewedToken), null);
  assert.equal(await user.verifyUserToken(modToken), null);
 `;
 execFileSync(process.execPath,['--import','tsx','--input-type=module','-e',script],{
  cwd:process.cwd(),
  env:{PATH:process.env.PATH,ADMIN_SESSION_SECRET:'test-only-key-at-least-thirty-two-characters',ADMIN_EMAIL:'owner@example.com',ADMIN_PASSWORD:'fixture-password',APPS_SCRIPT_WEBHOOK_URL:'https://fixture.invalid'},
  stdio:'pipe'
 });
});
