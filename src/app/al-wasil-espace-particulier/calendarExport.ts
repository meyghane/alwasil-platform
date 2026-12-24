import type { DemoDate } from './nextDates';

function utc(value: string) {
  // Refuse ambiguous local wall-clock timestamps.
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) return null;
  const parsed = new Date(value);
  return Number.isFinite(parsed.valueOf()) ? parsed.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z') : null;
}
function escapeText(value: string) {
  return value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g,'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
}
function fold(line: string) {
  const encoder = new TextEncoder();
  const result: string[] = [];
  let part = '', size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) { result.push(part); part = ' '; size = 1; }
    part += char; size += bytes;
  }
  return [...result, part].join('\r\n');
}
export function eventCalendar(item: DemoDate, now: string): string | null {
  if (item.kind !== 'event' || !/^[a-z0-9-]+$/i.test(item.id) || !item.title.trim() || !item.place.trim() || /^(à confirmer|inconnu)$/i.test(item.place.trim())) return null;
  const start = utc(item.startsAt), end = utc(item.endsAt), stamp = utc(now);
  if (!start || !end || !stamp || end <= start) return null;
  const state = {confirmed:'Inscription fictive confirmée',payment_pending:'Paiement fictif en attente',favorite:'Favori, non réservé'}[item.state];
  const lines = [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Al-Wasil//Apercu particulier//FR','CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', 'UID:demo-' + item.id + '@al-wasil.fr', 'DTSTAMP:' + stamp,
    'DTSTART:' + start, 'DTEND:' + end,
    'SUMMARY:' + escapeText('[DÉMO] ' + item.title),
    'LOCATION:' + escapeText(item.place),
    'DESCRIPTION:' + escapeText(state + '. Exemple fictif : aucune inscription ni paiement réel.'),
    'TRANSP:TRANSPARENT', 'END:VEVENT','END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n')+'\r\n';
}
