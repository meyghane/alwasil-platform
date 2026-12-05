'use client';

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

export const ANALYTICS_CONSENT_EVENT = 'alwasil:analytics-consent';
export const ANALYTICS_CONSENT_KEY = 'alwasil-cookie-consent';
export const ANALYTICS_CONSENT_AT_KEY = 'alwasil-cookie-consent-at';
const MANAGE_EVENT = 'alwasil:manage-cookies';
const MAX_AGE = 180 * 24 * 60 * 60 * 1000;
const GTM_ENABLED = process.env.NEXT_PUBLIC_ALWASIL_GTM_ENABLED === 'true';
const GTM_ID = process.env.NEXT_PUBLIC_ALWASIL_GTM_ID || 'GTM-PD96NMKQ';
const GTM_SCRIPT_ID = 'alwasil-gtm';
const DENIED = {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
} as const;

type Choice = 'accepted' | 'refused';
type SavedChoice = { choice: Choice; savedAt: number };
type WindowWithDataLayer = Window & { dataLayer?: unknown[] };

function storedChoice(): SavedChoice | null {
  try {
    const choice = window.localStorage.getItem(ANALYTICS_CONSENT_KEY);
    const savedAt = Number(window.localStorage.getItem(ANALYTICS_CONSENT_AT_KEY));
    const age = Date.now() - savedAt;
    if ((choice === 'accepted' || choice === 'refused') && savedAt > 0 && age >= 0 && age < MAX_AGE) {
      return { choice, savedAt };
    }
  } catch {
    // No readable storage means no durable permission to send analytics.
  }
  return null;
}

export function hasAnalyticsConsent(): boolean {
  return typeof window !== 'undefined' && storedChoice()?.choice === 'accepted';
}

function announceConsent(accepted: boolean) {
  window.dispatchEvent(new CustomEvent(ANALYTICS_CONSENT_EVENT, { detail: { accepted } }));
}

function clearMeasurementCookies() {
  const domains = window.location.hostname.split('.');
  const domainScopes = ['', ...domains.slice(0, -1).map((_, i) => '; Domain=' + domains.slice(i).join('.'))];
  for (const pair of document.cookie.split(';')) {
    const name = pair.split('=', 1)[0].trim();
    if (!/^(?:_ga(?:_[\w-]+)?|_gid|_gat(?:_[\w-]+)?|_gac_[\w-]+|_gcl_[\w-]+)$/.test(name)) continue;
    for (const domain of domainScopes) {
      document.cookie = name + '=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT' + domain;
    }
  }
}

function eligiblePage(url: URL) {
  // Start with the only approved neutral route; never send search parameters.
  return url.origin === window.location.origin && url.pathname === '/' && !url.search;
}

function stopGoogle() {
  document.documentElement.removeAttribute('data-alwasil-gtm');
  document.getElementById(GTM_SCRIPT_ID)?.remove();
}

function loadGoogleHomepage() {
  if (!GTM_ENABLED || !/^GTM-[A-Z0-9]+$/.test(GTM_ID) || !hasAnalyticsConsent() || !eligiblePage(new URL(window.location.href))) return;
  // A soft navigation from a sensitive page must not start Google in that document.
  const navigation = performance.getEntriesByType('navigation')[0];
  if (!navigation?.name || !eligiblePage(new URL(navigation.name))) return;
  if (document.getElementById(GTM_SCRIPT_ID)) return;
  const w = window as WindowWithDataLayer;
  w.dataLayer ??= [];
  // Google reads the dataLayer queue in order. Never enqueue a Google update
  // on a denied document, so there is no cookieless Google network traffic.
  function queueConsent(_kind: 'consent', _phase: 'default' | 'update', _settings: Record<string, string>) {
    w.dataLayer!.push(arguments);
  }
  queueConsent('consent', 'default', DENIED);
  queueConsent('consent', 'update', { ...DENIED, analytics_storage: 'granted' });
  w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const script = document.createElement('script');
  script.id = GTM_SCRIPT_ID;
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(GTM_ID);

  // Neither removing a script element nor changing consent unloads already
  // executed code. Never enter an unapproved route with that browsing context.
  const realPush = window.history.pushState;
  const realReplace = window.history.replaceState;
  const sameOriginTarget = (value: string | URL | null | undefined) => {
    try {
      const url = value == null ? null : new URL(value, window.location.href);
      return url && url.origin === window.location.origin && !eligiblePage(url) ? url : null;
    } catch { return null; }
  };
  window.history.pushState = function (data, unused, url) {
    const target = sameOriginTarget(url);
    if (target) { stopGoogle(); window.location.assign(target.href); return; }
    return realPush.call(this, data, unused, url);
  };
  window.history.replaceState = function (data, unused, url) {
    const target = sameOriginTarget(url);
    if (target) { stopGoogle(); window.location.replace(target.href); return; }
    return realReplace.call(this, data, unused, url);
  };
  const hardNavigate = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const target = sameOriginTarget(link.href);
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    stopGoogle();
    window.location.assign(target.href);
  };
  window.addEventListener('click', hardNavigate, { capture: true });
  const reloadIfIneligible = () => {
    if (!eligiblePage(new URL(window.location.href)) || !hasAnalyticsConsent()) {
      stopGoogle();
      if (!hasAnalyticsConsent()) clearMeasurementCookies();
      window.location.reload();
    }
  };
  window.addEventListener('popstate', reloadIfIneligible, { capture: true });
  window.addEventListener('pageshow', reloadIfIneligible);
  script.addEventListener('error', () => document.documentElement.removeAttribute('data-alwasil-gtm'));
  document.documentElement.setAttribute('data-alwasil-gtm', 'on');
  document.head.appendChild(script);
}

const choiceButton: CSSProperties = {
  padding: '.55rem .8rem', minHeight: 44, border: '1px solid #7652CA',
  borderRadius: 8, background: '#fff', color: '#3e276f', fontWeight: 700, cursor: 'pointer',
};

export function CookiePreferencesButton() {
  return <button type="button" onClick={() => window.dispatchEvent(new Event(MANAGE_EVENT))} style={{ minHeight: 44, background: 'none', border: 0, padding: 0, font: 'inherit', color: 'inherit', textDecoration: 'underline', cursor: 'pointer' }}>Gérer mes cookies</button>;
}

export default function CookieConsent() {
  const [ready, setReady] = useState(false);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [managing, setManaging] = useState(false);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const lastKnown = useRef<Choice | null>(null);
  const refreshConsent = useRef<(() => void) | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(timer);
      const saved = storedChoice();
      const resolved = saved?.choice ?? null;
      const wasAccepted = lastKnown.current === 'accepted';
      lastKnown.current = resolved;
      setChoice(resolved);
      setReady(true);
      if (resolved === 'accepted') loadGoogleHomepage();
      else {
        const loaded = !!document.getElementById(GTM_SCRIPT_ID);
        stopGoogle();
        // Clear legacy / stale GA cookies even if this document didn't load Google.
        clearMeasurementCookies();
        if (loaded) {
          announceConsent(false);
          window.location.reload();
          return;
        }
      }
      if (resolved !== null || wasAccepted) announceConsent(resolved === 'accepted');
      if (saved) timer = setTimeout(refresh, Math.min(2_147_483_647, saved.savedAt + MAX_AGE - Date.now() + 1));
    };
    const storageChanged = (event: StorageEvent) => {
      if (!event.key || event.key === ANALYTICS_CONSENT_KEY || event.key === ANALYTICS_CONSENT_AT_KEY) refresh();
    };
    const manage = () => {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setManaging(true);
    };
    refreshConsent.current = refresh;
    refresh();
    window.addEventListener('storage', storageChanged);
    window.addEventListener('focus', refresh);
    window.addEventListener(MANAGE_EVENT, manage);
    return () => {
      refreshConsent.current = null;
      clearTimeout(timer);
      window.removeEventListener('storage', storageChanged);
      window.removeEventListener('focus', refresh);
      window.removeEventListener(MANAGE_EVENT, manage);
    };
  }, []);

  useEffect(() => {
    if (managing) dialog.current?.focus();
  }, [managing]);

  const closeManager = () => {
    setManaging(false);
    returnFocus.current?.focus();
  };

  function save(value: Choice) {
    const loaded = !!document.getElementById(GTM_SCRIPT_ID);
    let persisted = false;
    try {
      window.localStorage.setItem(ANALYTICS_CONSENT_AT_KEY, String(Date.now()));
      window.localStorage.setItem(ANALYTICS_CONSENT_KEY, value);
      persisted = storedChoice()?.choice === value;
    } catch {
      try { window.localStorage.removeItem(ANALYTICS_CONSENT_KEY); } catch { /* Storage is disabled. */ }
    }
    const accepted = value === 'accepted' && persisted;
    setStorageUnavailable(value === 'accepted' && !persisted);
    setChoice(accepted ? 'accepted' : 'refused');
    lastKnown.current = accepted ? 'accepted' : 'refused';
    if (value === 'refused' || accepted) closeManager();
    if (persisted && !loaded) refreshConsent.current?.();
    else if (!accepted) {
      stopGoogle();
      clearMeasurementCookies();
      announceConsent(false);
      if (loaded) window.location.reload();
    } else refreshConsent.current?.();
  }

  if (!ready || (choice && !managing && !storageUnavailable)) return null;

  return (
    <div ref={dialog} tabIndex={-1} role="dialog" aria-labelledby="cookie-title" aria-describedby="cookie-description"
      onKeyDown={event => { if (event.key === 'Escape' && managing) closeManager(); }}
      style={{ position: 'fixed', bottom: 16, left: 16, right: 16, zIndex: 100, background: '#fff', color: '#171717', border: '1px solid #d6c27a', borderRadius: 14, padding: '1rem', boxShadow: '0 8px 30px rgba(0,0,0,.16)', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
      <div style={{ flex: '1 1 240px', minWidth: 0, fontSize: '.86rem', lineHeight: 1.5 }}>
        <strong id="cookie-title">Cookies de mesure d’audience</strong>
        <p id="cookie-description">Avec votre accord, nous mesurons la fréquentation pour améliorer Al-Wasil. Sans votre accord, cette mesure reste désactivée et le site fonctionne normalement. Modifiez votre choix à tout moment via « Gérer mes cookies » en bas de page. <a href="/legal#confidentialite" style={{ color: '#59421c', textDecoration: 'underline' }}>En savoir plus</a>.</p>
        {storageUnavailable && <p role="status">Votre navigateur n’a pas enregistré ce choix. La mesure reste désactivée.</p>}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.5rem' }}>
        <button type="button" onClick={() => save('refused')} style={choiceButton}>Refuser</button>
        <button type="button" onClick={() => save('accepted')} style={choiceButton}>Accepter</button>
        {managing && <button type="button" onClick={closeManager} style={{ ...choiceButton, borderColor: '#cfc7ad' }}>Fermer</button>}
      </div>
    </div>
  );
}
