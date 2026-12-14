# Public catalog and database outages

Neon remains the authoritative source. The public listing detail, event agenda
and detailed listing sitemap use the same copy. No new hosting service, account,
secret, or dependency is required.

- The existing Vercel data cache normally serves the copy and refreshes it after
  15 minutes. A failed refresh throws; it does not publish an empty catalog.
- A production build first writes a server-side seed from the existing database.
  The production build fails if no valid export can be produced; it does not
  replace a known-good deployment with an unusable one. Preview and ordinary
  local builds do not export production data. Never commit a filled seed file.
- A cold cache and unavailable database use the packaged seed for up to 21
  days. Missing addresses and links are not invented. A missing ID in the
  fallback is not treated as proof of deletion. Expired events are filtered
  again at request time, using the Paris calendar date.
- Only data already intended for public display enters the seed, using a field
  allowlist. It must not include raw metadata, contact messages or admin data.
  Confirm no sensitive or token-bearing links are present before first release.
- Check time-sensitive changes and withdrawals against the updated model. For
  urgent corrections during an outage, do not rely on the seed: roll back or
  publish a reviewed rejection rule before allowing the affected link to show.
- Nearby points are optional; agenda results remain usable without them.
  Forms, admin tools, transaction flows and other listing cards are not moved
  to the copy and can still fail if their own database access is unavailable.

Before production, create a synthetic test deployment with a known approved,
unpublished, expired and withdrawn entry. Test with both reachable and
deliberately unavailable database settings in that isolated deployment, never
against real contacts. Verify existing canonical URLs, site sitemap, deep links,
event participation URLs, sitemap exclusion, and new edits after the cache
window. Record CI/build and preview success, then verify the same updated routes
in production. If a valid seed cannot be built, stop rather than merging.
