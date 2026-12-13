// CI-only empty database fixture for Neon HTTP. Never load in production.
if (process.env.CI !== 'true' || process.env.DATABASE_URL !== 'postgresql://ci:ci@ci.example.invalid/ci') {
  throw new Error('Empty Neon fixture requires the CI-only database sentinel.');
}
const original = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const requestUrl = new URL(input instanceof Request ? input.url : input);
  if (!(requestUrl.hostname === 'example.invalid' || requestUrl.hostname.endsWith('.example.invalid'))) {
    return original(input, init);
  }
  if (requestUrl.pathname !== '/sql' || init?.method?.toUpperCase() !== 'POST') {
    throw new Error('Unexpected request to CI-only database endpoint');
  }
  const headers = new Headers(init.headers);
  if (headers.get('Neon-Connection-String') !== process.env.DATABASE_URL) {
    throw new Error('Unexpected connection string in CI database fixture');
  }
  const query = JSON.parse(init.body);
  if (typeof query.query !== 'string' || !/^\s*select\b/i.test(query.query)) {
    throw new Error('CI database fixture is read-only and supports only single SELECT queries');
  }
  return Response.json({ fields: [], rows: [], rowCount: 0, command: 'SELECT', rowAsArray: true });
};
