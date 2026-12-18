const longSeparator = /[ \t\u00a0\u202f]*[\u2012-\u2015][ \t\u00a0\u202f]*/gu;
const alternateHyphen = /[\u2010\u2011]/gu;

export function shortPublicDashes(value: string): string {
  return value.replace(alternateHyphen, '-').replace(longSeparator, ' - ');
}

// Catalogue projection only: preserve machine strings and original records.
export function withoutEmDashes<T>(value: T): T {
  if (typeof value === 'string') {
    return (/^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(value.trim()) ? value : shortPublicDashes(value)) as T;
  }
  if (Array.isArray(value)) return value.map(withoutEmDashes) as T;
  if (value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [
        key, /(?:url|href|slug|path|email|^id$|^phone$)$/i.test(key) ? entry : withoutEmDashes(entry),
      ]),
    ) as T;
  }
  return value;
}
