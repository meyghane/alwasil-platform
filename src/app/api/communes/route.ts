import { communeOptions, communeQuery } from '@/lib/commune-search';

export async function GET(request: Request) {
 const query = communeQuery(new URL(request.url).searchParams.get('q') ?? '');
 if (!query) return Response.json([]);
 const url = new URL('https://geo.api.gouv.fr/communes');
 const exactPostalCode = /^\d{5}$/.test(query);
 url.searchParams.set(exactPostalCode ? 'codePostal' : 'nom', query);
 url.searchParams.set('fields', 'nom,code,codeDepartement,centre');
 url.searchParams.set('boost', 'population');
 url.searchParams.set('limit', '8');
 try {
  const response = await fetch(url, { signal: AbortSignal.timeout(3000), redirect: 'error' });
  if (!response.ok) return Response.json([], { status: 503 });
  const result = await response.json();
  if (!Array.isArray(result)) return Response.json([], { status: 503 });
  return Response.json(communeOptions(result), { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=3600' } });
 } catch {
  return Response.json([], { status: 503 });
 }
}
