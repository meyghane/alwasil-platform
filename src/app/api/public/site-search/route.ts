import { unstable_cache } from 'next/cache';
import { travelStays, travelPath, isTravelUpcoming } from '@/data/travel-stays';
import { articles } from '@/data/blog-articles';
import { getEmergencyListingSearchEntries, getPublicListingSearchEntries } from '@/lib/public-listing-details';
import { shortPublicDashes } from '@/lib/typography';
import type { SearchEntry } from '@/lib/site-search';

const load = unstable_cache(getPublicListingSearchEntries, ['aw-public-search-v2'], { revalidate: 300 });
const sections: SearchEntry[] = [
  ['/events', 'Événements'], ['/solidarity', 'Solidarité et cagnottes'], ['/education', 'Apprentissage : cours et instituts'],
  ['/lieux-priere', 'Mosquées et lieux de prière'], ['/librairies', 'Librairies'], ['/piscines', 'Piscines : tenues et créneaux'],
  ['/sante', 'Santé et accompagnement'], ['/justice', 'Droit et justice'], ['/convertis', 'Premiers pas et convertis'],
  ['/hajj', 'Hajj et Omra'], ['/voyages','Voyages et séjours'], ['/guide', 'Guide'], ['/blog', 'Blog'], ['/contact', 'Nous contacter'],
].map(([path, title]) => ({ path, title, context: 'Rubrique' }));
const editorial = [...sections, ...travelStays.filter(s=>isTravelUpcoming(s)).map(s=>({path:travelPath(s.slug),title:s.title,context:s.destination+' · '+s.type})), { path: '/hijabi-friendly', title: 'Espace Hijabi friendly', context: 'Salons de coiffure, rideau, hijab, Atelier du Brush à Aulnay-sous-Bois, piscines et burkini' }, ...articles.map(({ slug, title, category }) => ({ path: '/blog/' + slug, title, context: 'Blog · ' + category }))];

function displayEntries(entries: SearchEntry[]) {
  return entries.map(({ title, context, path }) => ({
    title: shortPublicDashes(title), context: shortPublicDashes(context), path,
  }));
}

export async function GET() {
  try {
    return Response.json({ entries: displayEntries([...await load(), ...editorial]), partial: false }, {
      headers: { 'Cache-Control': 'public, max-age=60, s-maxage=120' },
    });
  } catch {
    return Response.json({ entries: displayEntries([...getEmergencyListingSearchEntries(), ...editorial]), partial: true }, {
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
