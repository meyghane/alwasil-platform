export const CONSENT_EVENT = 'alwasil:analytics-consent';
export const TRACK_EVENT = 'alwasil:track';
export const ANALYTICS_EVENT = 'alwasil:analytics-event';

const listingCategories = ['event', 'institute', 'library'] as const;
const pages = ['home', 'events', 'education', 'libraries', 'prayer_places', 'blog', 'pools', 'listing_event', 'listing_institute', 'listing_library'] as const;
const sections = ['services', 'events', 'nearby_map'] as const;
const actions = ['website', 'directions', 'register', 'programme', 'instagram', 'facebook', 'source'] as const;
const filters = ['date', 'category', 'course', 'type', 'format', 'department', 'reset'] as const;
export const pinKinds = ['events', 'education', 'mosques', 'libraries', 'pools'] as const;
export type PublicPage = typeof pages[number];
type ListingCategory = typeof listingCategories[number];

function member<const T extends readonly string[]>(values: T, value: unknown): value is T[number] {
  return typeof value === 'string' && values.some(item => item === value);
}

export function publicAnalyticsPage(pathname: string, listingCategory?: unknown): PublicPage | undefined {
  switch (pathname.replace(/\/$/, '') || '/') {
    case '/': return 'home';
    case '/events': return 'events';
    case '/education': return 'education';
    case '/librairies': return 'libraries';
    case '/lieux-priere': return 'prayer_places';
    case '/blog': return 'blog';
    case '/piscines': return 'pools';
    default:
      if (pathname.startsWith('/blog/')) return 'blog';
      if (/^\/fiches\/[a-f0-9-]{36}\/[^/]+$/i.test(pathname) && member(listingCategories, listingCategory)) return `listing_${listingCategory}`;
  }
}

export function publicListingCategory(page: PublicPage): ListingCategory | undefined {
  switch (page) {
    case 'listing_event': return 'event';
    case 'listing_institute': return 'institute';
    case 'listing_library': return 'library';
  }
}

export function publicAnalyticsPayload(page: unknown, detail: unknown): Record<string, string | number> | undefined {
  if (!member(pages, page) || !detail || typeof detail !== 'object') return;
  const event = detail as Record<string, unknown>;
  switch (event.event) {
    case 'page_view':
      return { event: 'page_view', page_group: page };
    case 'section_view':
      if (page === 'home' && member(sections, event.section)) return { event: 'section_view', page_group: page, section: event.section };
      break;
    case 'scroll_depth':
      if (event.depth === 50 || event.depth === 90) return { event: 'scroll_depth', page_group: page, depth_pct: event.depth };
      break;
    case 'listing_open': {
      const category = publicListingCategory(page);
      if (category) return { event: 'listing_open', page_group: page, listing_category: category };
      break;
    }
    case 'listing_action':
      if (member(actions, event.action)) {
        const category = publicListingCategory(page) ?? (page === 'events' ? 'event' : page === 'education' || page === 'prayer_places' ? 'institute' : page === 'libraries' ? 'library' : undefined);
        if (category) return { event: 'listing_action', page_group: page, listing_category: category, action_kind: event.action };
      }
      break;
    case 'filter_apply':
      if ((page === 'events' || page === 'education' || page === 'home') && member(filters, event.filter)) return { event: 'filter_apply', page_group: page, filter_kind: event.filter };
      break;
    case 'results_empty':
      if (page === 'events' || page === 'education') return { event: 'results_empty', page_group: page };
      break;
    case 'map_pin_select':
      if (page === 'home' && member(pinKinds, event.pinKind)) return { event: 'map_pin_select', page_group: page, pin_kind: event.pinKind };
      break;
  }
}
