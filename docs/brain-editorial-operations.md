# Brain editorial operations — target requirements

Proposed schedules, not enabled by this document. Preserve existing workflows and audit their actual configuration before replacing anything.

- Blog: two SEO articles daily, three optimized images per article (WebP/AVIF), source and originality checks, internal links, canonical URLs, metadata, sitemap inclusion; stage before publication.
- Mosque pipeline: enrich existing Google Sheet of cities and mosques daily; use stable identifiers, source URLs, verification timestamps, coverage and duplicate checks; import validated changes into private catalog, publish only approved public fields. Verify Mawaqit links and avoid invented records. Reconcile Sheet and catalog changes without overwriting newer edits. Existing Sheet ID and schema must be verified before connecting.
- Daily discovery/enrichment: events (multiple runs), institutes, associations, libraries, pools, Hajj/Omra, health, justice, employment; preserve editorial rules and urgent updates.
- Link checks in batches, deduplication on every addition, SEO and AI visibility checks, daily publication plus on-demand urgent changes, daily private report of new/changed records and errors only.
- Do not use Neon for repeated editorial reads; keep private Brain data out of public GitHub. No production changes or schedules enabled by this commit.
