const site = new URL('https://al-wasil.fr');
const internalHosts = new Set([site.hostname, 'www.' + site.hostname]);

export function listingLinkOpensInNewTab(href: string): boolean {
  try {
    const url = new URL(href, site);
    return (url.protocol === 'https:' || url.protocol === 'http:') &&
      (!internalHosts.has(url.hostname) || Boolean(url.port));
  } catch {
    return false;
  }
}
