# Catalog independence migration
Status: audit started; no runtime changes approved or deployed.

## Evidence
Graphify index 0bc2d07 (2026-12-15), corroborated by main source reads:
- src/lib/db-queries.ts: getRaw reads approved category rows before subtype filtering; Hajj also checks verified partners.
- src/lib/agents/store.ts: saveAgentRecord fetches category rows for duplicate detection on each invocation; source registry and reports use database.
- src/lib/public-listing-details.ts: detail and list readers use DB first; emergency fallback is partial.
- src/lib/public-home-map.ts: direct database query and link lookups; failure returns empty pins.
- src/app/sitemap.ts: depends on listing and Hajj readers.
- src/lib/emergency-catalog-dec14.ts and src/data/emergency-sitemap-dec14.json are recovery candidates, not a proven complete export.

## Migration gates
1. Inventory all DB callers, workflows, exports and published IDs/URLs; reconcile counts by category and record provenance. Do not query production repeatedly.
2. Keep private operational catalog and agent memory in access-controlled storage. This repository is public: never commit raw metadata, credentials, private submissions, partner contact records or internal reports. Only explicitly allowlisted public projections may enter this repo.
3. Build immutable versioned public snapshots with schema validation, unique stable IDs, canonical URL parity, category counts, checksums and atomic activation. Never replace a complete snapshot with a partial or empty export. Retain last known good version.
4. Preserve current editorial rules, verified partner checks, moderation, exclusions, event expiration and canonical routes. Migrate public readers behind a tested interface, without changing UI. Keep accounts and transactional data in Neon.
5. Move agent deduplication and source checks to private indexed catalog; use idempotent change journal with explicit tombstones and durable cursor. No full scans per candidate. Reconcile concurrent edits before publishing.
6. CI on isolated branch: schema tests, existing tests, typecheck/build, URL and category parity, map and agenda checks, SEO metadata, database unavailable simulation with network denied. Check no public read hits Neon. No production deploy until gates pass and reviewed.
7. Schedule daily publication only after validation; skip unchanged snapshots, retain rollback version, emit private report with additions, changes, errors, counts and resource usage. Do not publish private Brain data.
8. Measure Neon transfer before/after and confirm quota metric. No promised savings until measured.

## Open blockers
Complete authoritative catalog not yet recovered; latest deployed commit and all DB callers not yet verified. No production changes or tests executed by this audit.
