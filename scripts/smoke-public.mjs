import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const port = '4317';
// Match the loopback hostname normalized by Next when it builds Request.url.
const host = 'localhost';
const origin = `http://${host}:${port}`;
if (process.env.CI !== 'true' || process.env.DATABASE_URL !== 'postgresql://ci:ci@ci.example.invalid/ci') {
  throw new Error('Public and staff smoke checks require the isolated CI fixture.');
}
const fixtureAdmin = { email: 'ci-admin@example.invalid', password: 'synthetic-ci-password-not-a-credential' };
const fixtureModerator = { email: 'ci-moderator@example.invalid', password: 'synthetic-ci-moderator-password-not-a-credential' };
const serverEnv = {
  ...process.env,
  ADMIN_EMAIL: fixtureAdmin.email,
  ADMIN_PASSWORD: fixtureAdmin.password,
  ADMIN_SESSION_SECRET: 'synthetic-ci-signing-secret-not-a-credential-2026',
  APPS_SCRIPT_WEBHOOK_URL: '',
  STAFF_SHARED_LOGIN_RATE: '0',
  MODO_ACCOUNTS: JSON.stringify([{ ...fixtureModerator, id: 'ci-moderator', name: 'CI Modérateur', role: 'modo', permissions: [], actif: true }]),
};
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', host, '-p', port], { stdio: 'inherit', env: serverEnv });
const run = (path, init = {}) => fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(12000), ...init });
async function ready() {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error('Next exited before the smoke test.');
    try { await run('/robots.txt'); return; } catch { await delay(350); }
  }
  throw new Error('Next did not respond on localhost.');
}
const routes = new Map([
  ['/', /Al-Wasil/i],
  ['/events', /[Éé]vénements musulmans/i],
  ['/education', /sciences islamiques/i],
  ['/lieux-priere', /Lieux de prière/i],
  ['/solidarity', /Solidarité musulmane/i],
  ['/hajj', /(?=.*\bHajj\b)(?=.*\bOmra\b)/i],
  ['/librairies', /Librairies arabes et musulmanes/i],
  ['/piscines', /Piscines et créneaux burkini/i],
  ['/blog', /Blog|Articles/i],
  ['/contact', /Contact/i],
]);
try {
  await ready();
  await Promise.all([...routes].map(async ([path, marker]) => {
    const response = await run(path);
    const html = await response.text();
    const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? '';
    if (response.status !== 200 || !marker.test(title) || html.includes('data-dgst="NEXT_HTTP_ERROR_FALLBACK;500"')) {
      throw new Error(path + ' returned HTTP ' + response.status + ', title: ' + title);
    }
    console.log('OK ' + path + ' · ' + title);
  }));

  const requireStatus = async (path, expected, init) => {
    const response = await run(path, init);
    if (response.status !== expected) throw new Error(path + ' returned HTTP ' + response.status + ', expected ' + expected);
    if (!response.headers.get('cache-control')?.includes('no-store')) throw new Error(path + ' must not be cached');
    return response;
  };
  const signIn = async (path, fixture) => {
    const response = await requireStatus(path, 200, {
      method: 'POST', headers: { 'content-type': 'application/json', origin }, body: JSON.stringify(fixture),
    });
    const cookie = response.headers.getSetCookie().find(value => value.startsWith('aw_user='));
    if (!cookie || !/;\s*HttpOnly\b/i.test(cookie)) throw new Error('Missing private staff session');
    return { headers: { cookie: cookie.split(';', 1)[0] } };
  };
  await requireStatus('/api/admin/leads', 401);
  const admin = await signIn('/api/admin/login', fixtureAdmin);
  await requireStatus('/api/admin/leads', 200, admin);
  const moderator = await signIn('/api/auth/login', fixtureModerator);
  await requireStatus('/api/admin/leads', 401, moderator);
  console.log('Staff smoke passed: owner access, role separation and private responses.');
} finally {
  server.kill();
}
