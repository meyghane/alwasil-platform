import { publicAnalyticsPayload } from './public-analytics';

export const MAX_ANALYTICS_BODY = 768;

export function parseAudienceBody(body: unknown) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const b = body as Record<string, unknown>;
  if (b.consent !== true) return null;
  const safe = publicAnalyticsPayload(b.page_group, {
    event: b.event, section: b.section, depth: b.depth_pct, action: b.action_kind, filter: b.filter_kind, pinKind: b.pin_kind,
  });
  if (!safe || Object.keys(b).length !== Object.keys(safe).length + 1) return null;
  if (!Object.entries(safe).every(([key, value]) => b[key] === value)) return null;
  return {
    eventType: String(safe.event),
    group: String(safe.page_group),
    detail: String(safe.section ?? safe.depth_pct ?? safe.action_kind ?? safe.filter_kind ?? safe.pin_kind ?? ''),
  };
}

export function acceptsFirstPartyOrigin(origin: string | null, serviceOrigin: string, fetchSite: string | null) {
  return origin === serviceOrigin && (!fetchSite || fetchSite === 'same-origin');
}
