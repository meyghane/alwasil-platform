export function privateResponse<T extends Response>(response: T): T {
 response.headers.set('Cache-Control', 'private, no-store, max-age=0, must-revalidate');
 response.headers.set('CDN-Cache-Control', 'no-store');
 response.headers.set('Vercel-CDN-Cache-Control', 'no-store');
 response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
 response.headers.set('Referrer-Policy', 'no-referrer');
 response.headers.set('X-Frame-Options', 'DENY');
 return response;
}
export function privateJson(body: unknown, init?: ResponseInit) {
 return privateResponse(Response.json(body, init));
}
export function isCrossOriginMutation(request: Request): boolean {
 if (request.headers.get('sec-fetch-site') === 'cross-site') return true;
 const origin = request.headers.get('origin');
 if (!origin) return false;
 try { return new URL(origin).origin !== new URL(request.url).origin; } catch { return true; }
}
