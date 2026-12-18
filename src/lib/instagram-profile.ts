const reserved = new Set(['accounts', 'about', 'developer', 'direct', 'explore', 'help', 'legal', 'p', 'reel', 'reels', 'share', 'stories', 'tv', 'web']);

export function instagramProfile(value: unknown): { handle: string; href: string } | null {
 if (typeof value !== 'string') return null;
 try {
  const url = new URL(value);
  if (url.protocol !== 'https:' || !['instagram.com', 'www.instagram.com'].includes(url.hostname) ||
      url.username || url.password || url.port) return null;
  const handle = /^\/([A-Za-z0-9._]{1,30})\/?$/.exec(url.pathname)?.[1];
  if (!handle || !/[A-Za-z0-9_]/.test(handle) || reserved.has(handle.toLowerCase())) return null;
  return { handle, href: 'https://www.instagram.com/' + handle + '/' };
 } catch { return null; }
}
