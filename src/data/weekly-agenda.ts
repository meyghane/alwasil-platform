import edition20261221 from './weekly-agenda-editions/2026-12-21';
import edition20261207 from './weekly-agenda-editions/2026-12-07';

import edition20261214 from './weekly-agenda-editions/2026-12-14';

export type AgendaImage = { src: string; alt: string; width: number; height: number; bytes: number };
export type AgendaGroup = 'week' | 'weekend' | 'solidarity';
export type AgendaItem = {
  group: AgendaGroup; date: string; when: string; city: string; title: string; by: string; place?: string;
  desc: string; fee?: string; href: string; cta: string; listingHref?: string; image?: AgendaImage;
};
export type WeeklyAgenda = {
  week: string; end: string; issued: string; updated?: string; range: string; title: string; excerpt: string;
  intro: string; tags: string[]; featured: boolean; readTime: string; cover: AgendaImage; items: AgendaItem[];
};

export const weeklyAgendas: WeeklyAgenda[] = [edition20261221, edition20261214, edition20261207].sort((a, b) => b.week.localeCompare(a.week));
export const agendaPath = '/blog/agenda-evenements-musulmans';
export const agendaIssuePath = (week: string) => `${agendaPath}/${week}`;
