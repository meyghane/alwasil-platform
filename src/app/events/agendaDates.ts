export type DateFilter = 'all' | 'today' | 'weekend' | 'week';
type Window = [string, string];
type DatedEvent = { date: string; endDate?: string; timeStart?: string | null };
const DAY_MS = 86400000;
const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
const fromDay = (day: string) => new Date(day + 'T12:00:00Z');
const isoDay = (time: Date) => time.toISOString().slice(0, 10);
const parisDate = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
const headingDate = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' });
const cardDate = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', weekday: 'long', month: 'short', day: 'numeric' });
const dayOf = (value: string) => {
 if (typeof value !== 'string') return null;
 const day = value.slice(0, 10);
 const parsed = fromDay(day);
 return dayPattern.test(day) && Number.isFinite(parsed.getTime()) && isoDay(parsed) === day ? day : null;
};
function shift(day: string, offset: number) {
 return isoDay(new Date(fromDay(day).getTime() + offset * DAY_MS));
}
export function eventBounds(event: Pick<DatedEvent,'date'|'endDate'>): Window | null {
 const start = dayOf(event.date);
 if (!start) return null;
 const end = event.endDate ? dayOf(event.endDate) : start;
 return [start, end && end >= start ? end : start];
}
export function parisDay(now: Date) {
 const parts = parisDate.formatToParts(now);
 return ['year', 'month', 'day'].map(key => parts.find(part => part.type === key)?.value).join('-');
}
export function eventWindow(filter: DateFilter, today: string): Window | null {
 if (filter === 'all') return null;
 if (filter === 'today') return [today, today];
 if (filter === 'week') return [today, shift(today, 6)];
 const weekday = fromDay(today).getUTCDay();
 return weekday === 0 ? [today,today] : [shift(today, 6-weekday),shift(today, 7-weekday)];
}
export function headingFor(day: string, today: string) {
 const label = headingDate.format(fromDay(day));
 return label[0].toLocaleUpperCase('fr-FR') + label.slice(1) + (day.slice(0,4) === today.slice(0,4) ? '' : ' ' + day.slice(0,4));
}
export function dateParts(day: string) {
 const parts = cardDate.formatToParts(fromDay(day));
 return { day: parts.find(p => p.type === 'day')?.value, month: parts.find(p => p.type === 'month')?.value, weekday: parts.find(p => p.type === 'weekday')?.value };
}
function minutes(value?: string | null) {
 if (typeof value !== 'string') return Infinity;
 const match = /^(\d{1,2})\s*(?:[:hH]\s*(\d{0,2}))?$/.exec(value.trim());
 if (!match) return Infinity;
 const hour = Number(match[1]), minute = Number(match[2] || 0);
 return hour < 24 && minute < 60 ? hour * 60 + minute : Infinity;
}
export function agendaGroups<T extends DatedEvent>(events: T[], today: string, window: Window | null, compare?: (a: T,b: T) => number) {
 const groups = new Map<string,T[]>();
 for (const event of events) {
  const bounds = eventBounds(event);
  if (!bounds) continue;
  const [start,end] = bounds;
  const first = [today, start, window?.[0] ?? today].sort().at(-1)!;
  const last = window && window[1] < end ? window[1] : end;
  if (first > last) continue;
  // A week-long event can genuinely span several agenda days. Longer
  // programmes appear on the first relevant day, with their full date range.
  const finalDay = (fromDay(end).getTime() - fromDay(start).getTime()) / DAY_MS > 6 ? first : last;
  for (let day = first; day <= finalDay; day = shift(day,1)) {
   const items = groups.get(day) ?? [];
   items.push(event);
   groups.set(day,items);
  }
 }
 return [...groups].sort(([a],[b]) => a.localeCompare(b)).map(([day,items]) => ({
  day,
  items: items.sort((a,b) => compare?.(a,b) || (minutes(a.timeStart) - minutes(b.timeStart)) || 0),
 }));
}
