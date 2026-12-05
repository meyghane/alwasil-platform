'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { CONSENT_EVENT, TRACK_EVENT, publicAnalyticsPage, publicAnalyticsPayload, publicListingCategory } from '@/lib/public-analytics';

const key = 'alwasil-cookie-consent';
const expiresKey = 'alwasil-cookie-consent-at';
const maxAge = 180 * 24 * 60 * 60 * 1000;

function hasConsent() {
  try {
    const now = Date.now();
    const recorded = Number(window.localStorage.getItem(expiresKey));
    return window.localStorage.getItem(key) === 'accepted' && recorded > 0 && recorded <= now && now - recorded < maxAge;
  } catch {
    return false;
  }
}

function ship(payload: Record<string, string | number>) {
  void fetch('/api/audience', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ consent: true, ...payload }),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true,
  }).catch(() => undefined);

  if (document.documentElement.dataset.alwasilGtm === 'on' && window.location.pathname === '/' && !window.location.search && !window.location.hash
    && payload.page_group === 'home' && ['page_view', 'section_view', 'scroll_depth'].includes(String(payload.event))) {
    const gtmEvent = { event: 'aw_' + payload.event,
      ...(payload.event === 'section_view' ? { section: payload.section } : {}),
      ...(payload.event === 'scroll_depth' ? { depth_pct: payload.depth_pct } : {}),
    };
    (window as Window & { dataLayer?: unknown[] }).dataLayer?.push(gtmEvent);
  }
}

export default function AlWasilAnalytics() {
  const pathname = usePathname();
  const navigation = useRef({ pathname: '', seen: new Set<string>() });

  useEffect(() => {
    if (navigation.current.pathname !== pathname) navigation.current = { pathname, seen: new Set<string>() };
    const seen = navigation.current.seen;
    let sectionObserver: IntersectionObserver | undefined;
    let frame = 0;
    let allowedFilterUsed = false;
    const page = () => window.location.pathname === pathname
      ? publicAnalyticsPage(pathname, document.querySelector<HTMLElement>('[data-aw-listing-category]')?.dataset.awListingCategory)
      : undefined;

    function send(detail: unknown, once?: string) {
      if (!hasConsent() || (once && seen.has(once))) return;
      const payload = publicAnalyticsPayload(page(), detail);
      if (!payload) return;
      if (once) seen.add(once);
      ship(payload);
    }

    function start() {
      sectionObserver?.disconnect();
      const group = page();
      if (!hasConsent() || !group) return;
      send({ event: 'page_view' }, 'view');
      if (publicListingCategory(group)) send({ event: 'listing_open' }, 'listing');
      if (group !== 'home' || !('IntersectionObserver' in window)) return;
      sectionObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const section = (entry.target as HTMLElement).dataset.awSection;
          send({ event: 'section_view', section }, 'section:' + section);
          sectionObserver?.unobserve(entry.target);
        }
      }, { rootMargin: '-15% 0px -15% 0px' });
      document.querySelectorAll('[data-aw-section]').forEach(node => sectionObserver?.observe(node));
    }

    function scroll() {
      if (!hasConsent() || frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const top = window.scrollY;
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        if (scrollable < window.innerHeight || top <= 0) return;
        for (const depth of [50, 90]) if (top / scrollable >= depth / 100) send({ event: 'scroll_depth', depth }, 'depth:' + depth);
      });
    }

    function interact(event: Event) {
      if (!(event.target instanceof Element)) return;
      const signal = event.target.closest<HTMLElement>('[data-aw-action],[data-aw-filter],[data-aw-pin]');
      if (!signal) return;
      const { awAction, awFilter, awPin } = signal.dataset;
      if (awAction) send({ event: 'listing_action', action: awAction });
      else if (awFilter && publicAnalyticsPayload(page(), { event: 'filter_apply', filter: awFilter })) {
        allowedFilterUsed = hasConsent();
        send({ event: 'filter_apply', filter: awFilter });
      }
      else if (awPin) send({ event: 'map_pin_select', pinKind: awPin });
    }

    function custom(event: Event) {
      if (!(event instanceof CustomEvent) || !event.detail || typeof event.detail !== 'object') return;
      if (event.detail.event === 'results_empty' && allowedFilterUsed) send({ event: 'results_empty' }, 'empty');
      else if (event.detail.event === 'filter_apply') send({ event: 'filter_apply', filter: event.detail.filter });
    }

    const emptyResultObserver = new MutationObserver(() => {
      if (allowedFilterUsed && document.querySelector('[data-aw-results-empty]')) send({ event: 'results_empty' }, 'empty');
      if (pathname.startsWith('/fiches/') && !seen.has('view') && page()) start();
    });
    if (page() === 'events' || page() === 'education' || pathname.startsWith('/fiches/')) {
      const container = document.querySelector('main');
      if (container) emptyResultObserver.observe(container, { childList: true, subtree: true });
    }
    start();
    document.addEventListener('click', interact, true);
    document.addEventListener(TRACK_EVENT, custom);
    window.addEventListener(CONSENT_EVENT, start);
    document.addEventListener(CONSENT_EVENT, start);
    window.addEventListener('storage', start);
    window.addEventListener('scroll', scroll, { passive: true });

    return () => {
      emptyResultObserver.disconnect();
      sectionObserver?.disconnect();
      window.cancelAnimationFrame(frame);
      document.removeEventListener('click', interact, true);
      document.removeEventListener(TRACK_EVENT, custom);
      window.removeEventListener(CONSENT_EVENT, start);
      document.removeEventListener(CONSENT_EVENT, start);
      window.removeEventListener('storage', start);
      window.removeEventListener('scroll', scroll);
    };
  }, [pathname]);

  return null;
}
