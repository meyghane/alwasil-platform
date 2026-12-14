import { writeFile } from 'node:fs/promises';
import { buildPublicCatalog } from '../src/lib/public-catalog-model';
if (process.env.VERCEL_ENV !== 'preview') throw new Error('Synthetic catalog is allowed only on Vercel Preview.');
const now = new Date();
const current = new Date(now.getTime() + 4 * 86400_000).toISOString().slice(0, 10);
const past = new Date(now.getTime() - 3 * 86400_000).toISOString().slice(0, 10);
const make = (id: string, slug: string, date: string, title: string) => ({
  id, slug, path: `/fiches/${id}/${slug}`, date, title, category: 'event' as const,
  city: 'Ville fictive', department: '', description: 'Contenu fictif réservé à un test technique.',
  address: '', hours: '', categoryPath: '/events', categoryLabel: 'Événements',
  categorySingular: 'Événement', source: 'https://example.invalid/', registration: 'https://example.invalid/inscription',
  organizer: 'Organisateur fictif', eventFormat: 'enligne' as const, timeStart: '16:00', timeEnd: '',
  price: 'Gratuit', location: '', updatedAt: now, lastVerifiedAt: null,
});
const rows = [
  make('f47a57cc-3cc5-4db4-b833-663ab9b88fe0', 'test-catalogue-fictif', current, 'TEST CATALOGUE FICTIF'),
  make('f47a57cc-3cc5-4db4-b833-663ab9b88fe1', 'test-catalogue-expire', past, 'TEST CATALOGUE EXPIRE'),
];
const events = rows.map(r => ({
  ...r, category: 'conference' as const, format: 'enligne' as const,
  registrationUrl: r.registration, tags: [], isFree: true, featured: false,
}));
await writeFile(new URL('../src/data/public-catalog-seed.json', import.meta.url), JSON.stringify(buildPublicCatalog(rows, events, now))+'\n');
console.log('Synthetic catalog prepared for private preview only.');
