import { NextRequest, NextResponse } from 'next/server';
import { verifySessionToken } from '@/lib/admin-auth';
import { verifyUserToken } from '@/lib/user-auth';
import { privateResponse } from '@/lib/private-response';
import { isolatedCataloguePreview, isolatedPreviewAllowed } from '@/lib/catalog-preview-policy';

export async function middleware(request: NextRequest) {
 const { pathname } = request.nextUrl;
 if (isolatedCataloguePreview()) {
  if (!isolatedPreviewAllowed(pathname, request.method)) return privateResponse(NextResponse.json({ error: 'Aperçu de catalogue en lecture seule' }, { status: 403 }));
  return privateResponse(NextResponse.next());
 }
 const originallyPrivate = pathname === '/admin' || pathname.startsWith('/admin/') || pathname === '/modo' || pathname.startsWith('/modo/') || pathname === '/api/admin' || pathname.startsWith('/api/admin/') || pathname === '/api/auth' || pathname.startsWith('/api/auth/');
 if (!originallyPrivate) return NextResponse.next();
 const adminPage = pathname === '/admin' || pathname.startsWith('/admin/');
 if (adminPage && pathname.replace(/\/$/, '') !== '/admin/login') {
  const adminToken = request.cookies.get('aw_admin')?.value;
  if (adminToken && await verifySessionToken(adminToken)) return privateResponse(NextResponse.next());
  const userToken = request.cookies.get('aw_user')?.value;
  if (userToken && (await verifyUserToken(userToken))?.role === 'admin') return privateResponse(NextResponse.next());
  return privateResponse(NextResponse.redirect(new URL('/admin/login', request.url)));
 }
 return privateResponse(NextResponse.next());
}

export const config = {
 matcher: ['/admin/:path*', '/modo/:path*', '/api/:path*'],
};
