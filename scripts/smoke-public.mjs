import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const port = '4317';
const origin = 'http://127.0.0.1:' + port;
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', port], { stdio: 'inherit' });
const run = path => fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(12000) });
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
  ['/hajj', /Hajj.*Omra/i],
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
} finally {
  server.kill();
}
