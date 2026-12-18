import { unstable_cache } from 'next/cache';
import { articles } from '@/data/blog-articles';
import { getEmergencyListingSearchEntries, getPublicListingSearchEntries } from '@/lib/public-listing-details';
import type { SearchEntry } from '@/lib/site-search';

const load = unstable_cache(getPublicListingSearchEntries, ['aw-public-search-v1'], { revalidate: 300 });
const sections: SearchEntry[] = [
  ['/events', 'Événements'], ['/solidarity', 'Solidarité et cagnottes'], ['/education', 'Apprentissage : cours et instituts'],
  ['/lieux-priere', 'Mosquées et lieux de prière'], ['/librairies', 'Librairies'], ['/piscines', 'Piscines'],
  ['/sante', 'Santé et accompagnement'], ['/justice', 'Droit et justice'], ['/convertis', 'Premiers pas et convertis'],
  ['/hajj', 'Hajj et Omra'], ['/guide', 'Guide'], ['/blog', 'Blog'], ['/contact', 'Nous contacter'],
].map(([path, title]) => ({ path, title, context: 'Rubrique' }));
const editorial = [...sections, ...articles.map(({ slug, title, category }) => ({ path: '/blog/' + slug, title, context: 'Blog · ' + category }))];

export async function GET() {
  try {
    return Response.json({ entries: [...await load(), ...editorial], partial: false }, {
      headers: { 'Cache-Control': 'public, max-age=60, s-maxage=120' },
    });
  } catch {
    return Response.json({ entries: [...getEmergencyListingSearchEntries(), ...editorial], partial: true }, {
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
