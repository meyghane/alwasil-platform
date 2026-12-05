import { NextRequest, NextResponse } from 'next/server';
import { verifySessionToken } from '@/lib/admin-auth';
import { verifyUserToken } from '@/lib/user-auth';
import { privateResponse } from '@/lib/private-response';

export async function middleware(request: NextRequest) {
 const { pathname } = request.nextUrl;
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
 matcher: ['/admin/:path*', '/api/admin/:path*', '/modo/:path*', '/api/auth/:path*'],
};
