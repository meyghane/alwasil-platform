export type Registration = 'confirmed' | 'payment_pending';
export type DatedItem = { id:string; startsAt:string; endsAt:string; kind:'event'|'course'; title:string; place:string };
export type DemoDate = DatedItem & { state:'confirmed'|'payment_pending'|'favorite' };
export function upcomingDates(items: DatedItem[], favorites: string[], registrations: Readonly<Record<string,Registration>>, reference:string): DemoDate[] {
 const now=Date.parse(reference);
 if (!Number.isFinite(now)) return [];
 const unique = new Map<string, DemoDate>();
 for(const item of items) {
  const starts=Date.parse(item.startsAt), ends=Date.parse(item.endsAt);
  if(!Number.isFinite(starts)||!Number.isFinite(ends)||ends<=starts||starts<now||unique.has(item.id)) continue;
  const registration=Object.hasOwn(registrations,item.id)?registrations[item.id]:undefined;
  const state=registration??(favorites.includes(item.id)?'favorite':undefined);
  if(state) unique.set(item.id,{...item,state});
 }
 return [...unique.values()].sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt)||a.id.localeCompare(b.id));
}
export const dateStatusLabels: Record<DemoDate['state'],string> = {confirmed:'Inscription confirmée',payment_pending:'Paiement en attente',favorite:'Favori • non réservé'};
export const DEMO_REFERENCE = '2026-12-22T00:00:00+01:00';
export const fixtures: DatedItem[] = [
 {id:'event-a', title:'Atelier de calligraphie', kind:'event', place:'Paris', startsAt:'2026-12-26T14:00:00+01:00', endsAt:'2026-12-26T16:00:00+01:00'},
 {id:'event-b', title:'Rencontre et découverte', kind:'event', place:'Orly', startsAt:'2026-12-27T15:00:00+01:00', endsAt:'2026-12-27T17:00:00+01:00'},
 {id:'event-c', title:'Cercle de lecture', kind:'event', place:'Paris', startsAt:'2026-12-27T11:00:00+01:00', endsAt:'2026-12-27T12:00:00+01:00'},
 {id:'course-a', title:'Initiation au tajwid', kind:'course', place:'En ligne', startsAt:'2026-12-23T09:00:00+01:00', endsAt:'2026-12-23T10:00:00+01:00'},
 {id:'previous',title:'Atelier passé (exemple)',kind:'event',place:'Paris',startsAt:'2026-12-20T09:00:00+01:00',endsAt:'2026-12-20T10:00:00+01:00'},
];
export const registrations: Readonly<Record<string,Registration>> = {'event-a':'confirmed','event-b':'payment_pending','course-a':'confirmed','previous':'confirmed'};
export function formatDemoDate(value:string) {
 return new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}).format(new Date(value));
}

