# Brain dispatch index

OPS-ORCH-20261217 | Brain coordinator | 17 December 2026 Europe/Paris

The original operations document was absent on main but identical on refactor/catalog-neon-independence and growth/editorial-2026-12-17 (blob e23f3312796c468d49edb1c386511543ad2e1250). Restore it unchanged on ops/brain-orchestration, an operational documentation branch separate from production. Always pass the explicit ref when reading files; do not assume main contains these documents. Keep this branch; it is not an application release.

## Read at every run

1. On ops/brain-orchestration read docs/brain-multi-agent-operations.md, this index, docs/deterministic-automation-roadmap.md; technical lane also reads docs/mobile-delivery-gates.md. If the branch is unavailable, the original documents can be read from refactor/catalog-neon-independence or the documented immutable repair commit; verify the ref before work. Do not silently use missing or stale instructions.
2. Read the relevant lane's latest checkpoint and pending handoffs from their actual refs below. Try the role-specific latest pointer then discover newer dated checkpoints on that branch via comparison against main; do not stop at these anchors when newer verified evidence exists. If a latest pointer is missing, use the most recent verified dated checkpoint instead. Reconcile task IDs and commit SHAs, not chat summaries alone.
3. Pick one ready incremental task and record results before starting independent work. Reserve time for a durable checkpoint. On a new blocker select another ready, safe task when possible; notify only genuinely new evidence or blockers.
4. Work on distinct role/task branches. Do not claim a distributed task ledger or atomic leases are implemented. Until they are, maintain one writer per lane, inspect current head and ownership, use SHA-guarded updates, avoid concurrent writes to shared data, and stop on conflicts. The technical lane alone integrates validated lots after tests. Do not merge an entire unreleased branch to recover documents.

## Lane registry and verified starting anchors

| Lane | Working / handoff ref | Latest pointer | Verified existing starting checkpoint |
| --- | --- | --- | --- |
| 07 mosque research, quality, local SEO | research/mosques | docs/checkpoints/mosques-latest.md | docs/checkpoints/mosques-latest.md (initial reported handoff) |
| 22 engineering, recovery, QA, product | refactor/catalog-neon-independence | docs/checkpoints/recovery-latest.md | docs/checkpoints/recovery-2026-12-17-2031.md (REC-EXPORT-02) |
| 37 events, catalogue, editorial, SEO | growth/editorial-2026-12-17 | docs/checkpoints/growth-latest.md | docs/checkpoints/growth-2026-12-17-2336.md (GROW-LEARN-20261217-05) |

Technical roadmap references remain on refactor/catalog-neon-independence: docs/catalog-independence-plan.md, docs/product-roadmap-dec16.md, docs/catalog-recovery-checkpoint-dec17.md, and other relevant product documents on their verified branches. For each task inspect actual code and current main head before implementation.

Verified existing editorial lots on growth/editorial-2026-12-17: docs/editorial-lots/2026-12-17-1937.json, docs/editorial-lots/2026-12-17-2037-seo.md, docs/editorial-lots/2026-12-17-2141-quality.md, docs/editorial-lots/2026-12-17-2336-learning.json. Massy urgent; confirm historical duplicate status and source before import. ELA address and programme pending. No lot is presumed integrated.

Recovery starting status: candidate exporter/validator/fixtures exist; tests were authored but were not executed in REC-EXPORT-02. Latest reported run noted an editorial exclusion filter still to correct. Verify actual code/test state, then run targeted tests and safe private export, reconcile exact coverage, outage behavior and rollback before any release.

## Checkpoint contract

Each lane owns its latest pointer on its handoff ref and keeps individual dated receipts; preserve earlier checkpoints, and update the pointer only after reading its current blob SHA. Record task ID, role, status, timestamp, base and work branch, actual commit(s) or none, tests actually executed and results or not run, evidence, cursor, blockers, next action, candidate lot path and explicit handoff/acceptance criterion. If the working branch changes, register its exact ref and checkpoint in the lane's handoff pointer before moving on. Readers may read other lanes; they do not overwrite their checkpoints. If a branch is deleted or diverges, confirm preservation of prior work before selecting a successor. Do not recreate blindly.

Public repository: non-sensitive metadata and allowlisted public candidate fields only. Keep Sheet IDs, private operational data, secrets, credentials and raw database output in authorized private storage. Verified denominators only; no invented counts. Zero spending without owner approval; no production deployment before validation; only approved categories, no employment expansion; no em dashes in UI.

Repair itself is documentation only. No app build, integration tests, catalogue changes or production deployment claimed. Next: verify remote docs/blob equality and docs-only diff; update the three existing automation prompts without changing schedules; reread saved prompts and resume work at the registered checkpoints. Review real execution at the next scheduled run.


## Public delivery rule (owner instruction, 18 December 2026)

The goal is a real public result on https://al-wasil.fr, not a research report or a commit alone. Routine approved public catalogue additions, enrichment, local SEO fixes and validated editorial content should be published without a separate owner approval per item; preserve release gates, existing editorial scope, no new spending, privacy and security. Do not expose private records, internal dashboards, raw databases, account data or credentials. Product features affecting authentication, payments, consent, sensitive data or costs still require their specific gates and approvals.

- Research and editorial lanes: complete source verification, deduplicate, create/update durable candidate lot and hand it off on the registered refs with expiry/priority, existing ID if found, evidence and acceptance criteria. Reserve enough time to save the lot; do not report a discovery alone when the handoff can be completed.
- Technical lane owns delivery end to end. At the start of every run, check the two handoff refs and the pending release queue. Prioritize time-sensitive validated candidates (Massy before 19 December), then small independent batches of verified items and recovery work. Do not let a blocked large recovery task prevent an independent safe content release. Use the existing supported publication path, independent QA, targeted tests and required release checks; preserve rollback. Do not expose incomplete snapshots as complete or bypass required tests.
- A task is 'published' only after public unauthenticated verification on the real production domain, with canonical URL, expected content/no 404 and listing discoverability (agenda or relevant category; sitemap and map where applicable). A write, PR, merge or deployment alone is not public verification. Verify the served page is not an error/maintenance placeholder. Keep statuses distinct: found, verified, candidate/handoff, tests passed, deployed, public verified, blocked, expired. Retry failed public checks within bounded limits; keep pending tasks visible and resume automatically at the next run. Do not re-publish duplicates.
- Record each receipt in its lane checkpoint: actual public links, confirmation time and tests; else exact blocker/next action. Distinguish the total public verified count from candidate/enriched/integrated counts. Notify the owner primarily on confirmed public releases or a new blocker needing her decision. Lead with 'Publié et vérifié' plus direct site links; a draft or pending batch is not to be presented as published. No repeated reports about the same unfinished work.
