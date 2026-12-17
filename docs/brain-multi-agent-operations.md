# Brain multi-agent operations

2026-12-17. Target architecture, not deployed. Three existing hourly ChatGPT triggers are the initial dispatch lanes; do not assume additional slots or simultaneous execution. No new spend without owner approval.

## Roles and queues
- Brain coordinator: prioritize dependencies, assign work, reconcile checkpoints, report evidence and mobile readiness.
- Architect: shared API contracts, catalogue independence, staging.
- Recovery: export allowlisted public records, reconcile URLs, restore catalogue and map/agenda/sitemap.
- DevOps: CI, backups, rollback, quota monitoring, deployment gates.
- Backend: auth, tenant isolation, API, payment sandbox.
- Frontend: web, CRM, accessibility, preserve brand.
- Mobile: PWA, iOS/Android, TestFlight/Play gates per mobile-delivery-gates.md.
- Prayer: authorized calendars, calculation benchmark, mosque screens.
- Learning: institute/teacher CRM, cohorts, student spaces.
- Mosque research: exact 1054-row Sheet, official sources, dedup, bidirectional sync, verified counts.
- Events: daily discovery, dates, source links, expiry.
- Catalogue: solidarity, libraries, pools, health, travel, learning, other approved categories; no employment expansion.
- Data quality: provenance, stale links, duplicate review, retrospective enrichment.
- SEO: GSC query/page intent, CTR, existing page improvements, local pages.
- Editorial: useful articles, evidence, optimized images, internal links.
- Analytics: GA4 and consent-specific Clarity, aggregate metrics.
- UX: journeys, accessible navigation, brand consistency.
- QA: independent acceptance, regression, outage tests, release evidence.
- Security/privacy: secrets, consent, tenant boundaries, sensitive data, minors.
- Payments: Stripe sandbox, reconciliation, refunds, legal gates.
- Business: partner research, demos, brochures, no unsolicited outreach without approval.
- Ads: contextual self-service advertising, budget controls and moderation.

## Durable task protocol
Each task has ID, role, priority, dependencies, acceptance criteria, status (queued/claimed/blocked/review/done), base commit, branch, lease expiry, cursor, evidence, next action. Owner instructions become tasks with deduplication, not necessarily new scheduled triggers. Public repo stores only non-sensitive task metadata; private data and secrets stay in authorized private storage. Use atomic claims and leases before enabling parallel writers; expired leases recover only after checking prior side effects. Separate branches and single integration authority; rebase/check conflicts, idempotent imports, no concurrent overwrite. QA independent review and CI before merge/deploy. Blocked roles pick other ready tasks; no repeated audit-only loops. Record actual run timestamps and evidence; dashboard must never simulate activity.

## Dispatch
Existing :07 mosque lane; :22 engineering/recovery and product lane; :37 events/catalogue/SEO lane. Permanent content operations continue during recovery. First priority recovery and validated production restoration. Implement task ledger, then safe dispatcher and dashboard; evaluate GitHub Actions/private runner or other approved infrastructure for real parallel jobs, quotas, secrets and costs before activation. Do not claim agents running until verified. No production deployment without tests; no spending without approval. Report new milestones, blockers and decisions only.
