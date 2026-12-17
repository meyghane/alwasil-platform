// GitHub Actions delegates to the same authorized-source pipeline as Vercel.
// No unrestricted Google search, RSS fallback or independent publication path.
class DiagnosticError extends Error {
  constructor(public readonly reason: 'config_missing' | 'network_error' | 'http_error' | 'invalid_json' | 'invalid_report' | 'report_error', public readonly status?: number) {
    super(reason);
  }
}
async function main() {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new DiagnosticError('config_missing');
  let response: Response;
  try {
    response = await fetch('https://al-wasil.fr/api/cron/agents', {
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(60000),
    });
  } catch { throw new DiagnosticError('network_error'); }
  if (!response.ok) throw new DiagnosticError('http_error', response.status);
  let payload: unknown;
  try { payload = await response.json(); } catch { throw new DiagnosticError('invalid_json'); }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new DiagnosticError('invalid_report');
  const result = payload as {ok?: unknown;alreadyRun?: unknown;report?: unknown};
  if (result.alreadyRun === true) { console.log('Veille quotidienne déjà revendiquée ; aucune relance ni notification répétée.'); return; }
  if (!result.report || typeof result.report !== 'object' || Array.isArray(result.report)) throw new DiagnosticError('invalid_report');
  if (result.ok !== true) throw new DiagnosticError('report_error');
  const report = result.report as Record<string, unknown>;
  const counts = Object.fromEntries(['found', 'added', 'published', 'duplicates'].map(key => {
    const value = report[key];
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) throw new DiagnosticError('invalid_report');
    return [key, value];
  }));
  console.log(JSON.stringify(counts));
}
main().catch((error: unknown) => {
  const reason = error instanceof DiagnosticError ? error.reason : 'unexpected_error';
  const status = error instanceof DiagnosticError ? error.status : undefined;
  console.error(JSON.stringify({ event: 'veille_non_confirmee', reason, status }));
  process.exitCode = 1;
});
