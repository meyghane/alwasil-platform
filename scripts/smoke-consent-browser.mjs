import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const origin = new URL(process.env.SMOKE_ORIGIN ?? 'http://127.0.0.1:4317');
if (!['127.0.0.1', 'localhost'].includes(origin.hostname) || origin.protocol !== 'http:') {
  throw new Error('Consent smoke is local-only; never aim it at production.');
}
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const page = await context.newPage();
  const posts = [];
  const analytics = [];
  const vendors = /(?:googletagmanager|google-analytics|doubleclick|vercel-insights)\.com$|(?:vercel-scripts|va\.vercel-scripts)\.com$/i;
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === origin.origin && url.pathname === '/api/audience') {
      posts.push({ method: request.method(), body: request.postDataJSON() });
      return route.fulfill({ status: 204 });
    }
    if (vendors.test(url.hostname) || /\/_vercel\/insights(?:\/|$)/.test(url.pathname)) analytics.push(request.url());
    if (url.origin !== origin.origin || analytics.includes(request.url())) return route.abort();
    return route.continue();
  });
  const click = label => page.getByRole('button', { name: label, exact: true }).click();
  async function checkQuiet(expected, stage) {
    await page.waitForTimeout(700);
    assert.equal(posts.length, expected, 'Unexpected audience POST count after ' + stage);
    assert.deepEqual(analytics, [], 'External analytics request after ' + stage);
  }
  await page.goto(origin.href);
  await page.getByRole('button', { name: 'Accepter', exact: true }).waitFor();
  await checkQuiet(0, 'loading without a choice');
  await click('Refuser');
  await page.reload();
  await checkQuiet(0, 'refusal and reload');
  await click('Gérer mes cookies');
  const sent = page.waitForRequest(request => request.url() === new URL('/api/audience', origin).href && request.method() === 'POST');
  await click('Accepter');
  await sent;
  await page.waitForTimeout(700);
  assert.equal(posts.filter(post => post.body?.event === 'page_view').length, 1, 'Opt-in should count one page view.');
  assert.equal(posts[0].body?.consent, true);
  assert.equal(posts[0].body?.page_group, 'home');
  assert.equal(posts[0].method, 'POST');
  assert.deepEqual(analytics, [], 'External analytics request after opted-in first-party tracking.');
  await click('Gérer mes cookies');
  await click('Refuser');
  const beforeNavigation = posts.length;
  await page.goto(new URL('/events', origin).href);
  await checkQuiet(beforeNavigation, 'withdrawal and navigation');
  console.log('Consent smoke passed: no collection until opt-in, first-party only, and withdrawal blocks later collection.');
} finally {
  await browser.close();
}
