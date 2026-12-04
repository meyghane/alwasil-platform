import { revalidatePath } from 'next/cache';
import { runAgents } from '@/lib/agents/pipeline';
import { boundedAgentDb, registeredSources, saveAgentRecord, rollbackInvisible, saveAgentReport, claimRun, recordSourceCheck, existingRun, lastDiscoveryCursor, rememberQualifiedSource } from '@/lib/agents/store';
import { fetchOfficialPage } from '@/lib/agents/security';
import { formatAgentReport } from '@/lib/agents/report';
import { deliverOnce } from '@/lib/delivery-ledger';
import { telegramStore } from '@/lib/telegram-delivery';
import { moderationChatId, sendModerationText } from '@/lib/telegram-moderation';
import { reviewAgentFreshness } from '@/lib/agents/freshness';

export async function handleAgents(request: Request, phase: 'morning' | 'midday' | 'evening') {
  if (!process.env.CRON_SECRET || request.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return Response.json({ error: 'Non autorisé' }, { status: 401 });
  const now = new Date();
  const workDeadline = now.getTime() + 42000;
  const reportDeadline = now.getTime() + 51000;
  try {
    const params = new URL(request.url).searchParams;
    const manual = params.get('manual') === '1';
    if (manual && phase !== 'morning') return Response.json({ error: 'Passage inconnu' }, { status: 400 });
    const dateParts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
    const date = `${dateParts.find(part => part.type === 'year')?.value}-${dateParts.find(part => part.type === 'month')?.value}-${dateParts.find(part => part.type === 'day')?.value}`;
    const key = `agents:${date}${manual ? ':manual' : phase === 'morning' ? '' : `:${phase}`}`;
    const workDb = () => boundedAgentDb(workDeadline);
    const id = await claimRun(key, workDb());
    if (!id) {
      const status = await existingRun(key, workDb());
      return Response.json({ ok: status !== 'running', alreadyRun: true, status }, { status: status === 'running' ? 409 : 200 });
    }
    const cursor = await lastDiscoveryCursor(workDb());
    const report = await runAgents({
      sources: () => registeredSources(workDb()),
      fetch: url => fetchOfficialPage(url, Math.min(5000, Math.max(1, workDeadline - Date.now() - 1000))),
      save: (record, assessment) => saveAgentRecord(record, assessment, workDb()),
      sourceChecked: (sourceId, code) => recordSourceCheck(sourceId, code, boundedAgentDb(reportDeadline)),
      rememberSource: (source, department) => rememberQualifiedSource(source, department, workDb()),
      async verifyPublic(itemId) {
        const deadline = Math.min(reportDeadline - 4000, Date.now() + 6500);
        const read = (url: string) => fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(Math.max(1, deadline - Date.now())) });
        for (const path of ['/', '/education', '/events', '/solidarity', '/librairies', '/piscines', '/lieux-priere', '/hajj', '/sante', '/justice', '/api/justice', '/api/mosques', `/api/public/items/${itemId}`]) revalidatePath(path);
        const response = await read(`https://al-wasil.fr/api/public/items/${itemId}`);
        if (!response.ok) return false;
        const visibleItem = await response.json() as { id?: string; categoryPath?: string };
        if (visibleItem.id !== itemId || !visibleItem.categoryPath) return false;
        if (visibleItem.categoryPath === '/justice') {
          const listing = await read('https://al-wasil.fr/api/justice');
          if (!listing.ok) return false;
          const resources = await listing.json() as Array<{ id?: string }>;
          if (!Array.isArray(resources) || !resources.some(resource => resource.id === itemId)) return false;
        }
        const page = await read(`https://al-wasil.fr${visibleItem.categoryPath}`);
        if (!page.ok) return false;
        const rendered = await page.text();
        return rendered.includes(`data-item-id="${itemId}"`) || rendered.includes(`data-item-id='${itemId}'`);
      },
      rollback: itemId => rollbackInvisible(itemId, boundedAgentDb(reportDeadline)),
      finish: report => saveAgentReport(report, boundedAgentDb(reportDeadline + 3000)),
    }, now, id, cursor, { slots: 1, deadline: workDeadline, allowGrounding: !manual });

    // The durable report is already saved. Optional work must not hold up the collector.
    if (!manual && phase === 'morning' && Date.now() < now.getTime() + 31500) {
      try {
        report.actions.push(...await reviewAgentFreshness(4000));
        await saveAgentReport(report, boundedAgentDb(now.getTime() + 38000));
      } catch { /* Leave the already-saved report intact. */ }
    }
    const recipient = !manual && phase === 'morning' && Date.now() < now.getTime() + 32000 ? moderationChatId() : null;
    if (recipient) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        await Promise.race([
          deliverOnce(telegramStore(), { key: `report:${recipient}:${id}`, source: 'agent:report', recipient, type: 'daily_report' }, () => sendModerationText(formatAgentReport(report))),
          new Promise<void>(resolve => { timer = setTimeout(resolve, 12000); }),
        ]);
      } catch { /* Telegram does not determine persistence of the collector. */ }
      finally { clearTimeout(timer); }
    }
    return Response.json({ ok: !report.errors.length, report });
  } catch { return Response.json({ error: 'Veille indisponible. Vérifier le journal administrateur.' }, { status: 503 }); }
}
