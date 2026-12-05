import { getPublicListingDetail } from '@/lib/public-listing-details';
import { isFavoriteId } from '@/app/favoris/storage';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store' };
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isFavoriteId(id)) return Response.json({ error: 'Introuvable' }, { status: 404, headers });
  try {
    const listing = await getPublicListingDetail(id);
    if (!listing) return Response.json({ error: 'Introuvable' }, { status: 404, headers });
    return Response.json({
      id: listing.id, title: listing.title, path: listing.path, categoryPath: listing.categoryPath,
    }, { headers });
  } catch {
    return Response.json({ error: 'Indisponible' }, { status: 503, headers });
  }
}
