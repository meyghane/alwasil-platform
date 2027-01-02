import { ADVERTISER_PAGE_PUBLIC } from '@/lib/public-features';
import { MetadataRoute } from 'next';
import { getHajjPackages } from '@/lib/public-catalog-queries';
import { getPublicListingSitemapEntries } from '@/lib/public-catalog-details';
import { travelStays, travelPath } from '@/data/travel-stays';
import { articles } from '@/data/blog-articles';
import { agendaIssuePath, agendaPath, weeklyAgendas } from '@/data/weekly-agenda';

export const revalidate = 0;

const BASE_URL = 'https://al-wasil.fr';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
 const routes: Array<{ url: string; priority: number; changeFrequency: NonNullable<MetadataRoute.Sitemap[number]['changeFrequency']>; lastModified?: string | Date }> = [
 { url: '/', priority: 1.0, changeFrequency: 'weekly' as const },
 { url: '/education', priority: 0.9, changeFrequency: 'weekly' as const },
 { url: '/convertis', priority: 0.7, changeFrequency: 'monthly' as const },
 { url: '/events', priority: 0.9, changeFrequency: 'daily' as const },
 { url: '/solidarity', priority: 0.9, changeFrequency: 'weekly' as const },
 { url: '/sante', priority: 0.9, changeFrequency: 'monthly' as const },
 { url: '/librairies', priority: 0.8, changeFrequency: 'monthly' as const },
 { url: '/hijabi-friendly', priority: 0.8, changeFrequency: 'monthly' as const },
 { url: '/piscines', priority: 0.8, changeFrequency: 'monthly' as const },
 { url: '/voyages', priority: 0.8, changeFrequency: 'weekly' as const },
 { url: '/hajj', priority: 0.9, changeFrequency: 'weekly' as const },
 { url: '/lieux-priere', priority: 0.8, changeFrequency: 'weekly' as const },
 { url: '/guide', priority: 0.7, changeFrequency: 'monthly' as const },
 { url: '/blog', priority: 0.7, changeFrequency: 'weekly' as const },
 { url: '/blog/idees-cadeaux-islamiques-livres-jeux', priority: 0.65, changeFrequency: 'monthly' as const, lastModified: '2026-12-19' },
 { url: '/blog/librairie-musulmane-mantes-la-jolie', priority: 0.65, changeFrequency: 'monthly' as const, lastModified: '2026-12-15' },
  { url: '/blog/visiter-grande-mosquee-strasbourg', priority: 0.65, changeFrequency: 'monthly' as const, lastModified: '2026-12-13' },
 { url: '/blog/librairie-islamique-corbeil-essonnes', priority: 0.65, changeFrequency: 'monthly' as const, lastModified: '2026-12-12' },
 { url: '/blog/cours-arabe-coran-toulouse-as-salam-mirail', priority: 0.65, changeFrequency: 'monthly' as const, lastModified: '2026-12-12' },
 { url: '/blog/cours-arabe-coran-chelles', priority: 0.65, changeFrequency: 'monthly' as const, lastModified: '2026-12-11' },
 { url: '/blog/debuter-islam-massy-creteil', priority: 0.65, changeFrequency: 'monthly' as const, lastModified: '2026-12-04' },
 { url: '/blog/trouver-conference-evenement-musulman', priority: 0.65, changeFrequency: 'monthly' as const, lastModified: '2026-12-03' },
 { url: '/contact', priority: 0.5, changeFrequency: 'monthly' as const },
 { url: '/legal', priority: 0.3, changeFrequency: 'yearly' as const },
 { url: '/justice', priority: 0.8, changeFrequency: 'monthly' as const },
 ...(ADVERTISER_PAGE_PUBLIC ? [{ url: '/annonceurs', priority: 0.6, changeFrequency: 'monthly' as const }] : []),
 ];

 const [offers, listings] = await Promise.all([getHajjPackages(), getPublicListingSitemapEntries()]);
 const blogRoutes = articles.map(article => ({ url: `/blog/${article.slug}`, priority: 0.65, changeFrequency: 'monthly' as const, lastModified: article.lastUpdated }));
 const weeklyAgendaRoutes = [
    { url: agendaPath, priority: 0.75, changeFrequency: 'weekly' as const, lastModified: weeklyAgendas[0]?.issued },
    ...weeklyAgendas.map(edition => ({ url: agendaIssuePath(edition.week), priority: 0.65, changeFrequency: 'monthly' as const, lastModified: edition.issued })),
  ];
  const travelRoutes = travelStays.map(stay=>({url:travelPath(stay.slug),priority:0.65,changeFrequency:'monthly' as const,lastModified:stay.verified}));
 const existingEntries = [...routes, ...travelRoutes, ...blogRoutes, ...weeklyAgendaRoutes, ...offers.map(offer => ({ url: `/hajj/offres/${encodeURIComponent(offer.id)}`, priority: 0.75, changeFrequency: 'weekly' as const, lastModified: offer.lastVerifiedAt }))].map(route => {
 const sitemapEntry = {
  url: `${BASE_URL}${route.url}`,
  changeFrequency: route.changeFrequency,
  priority: route.priority,
 };
 return route.lastModified ? { ...sitemapEntry, lastModified: route.lastModified } : sitemapEntry;
 });
 return [...existingEntries, ...listings];
}
