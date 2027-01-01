# Public catalogue snapshot publication (candidate, not active)
This change is a transport/persistence component, **not** a production cutover.
No real catalogue is included. This repository is public; never commit private
backups, arbitrary metadata.raw, customer data or credentials.

## Contract
A single v2 UTF-8 JSON object (newline terminated) contains version, publishedAt
(ISO timestamp), revision (decimal string), rawByKey (category:subtype -> array),
hajjPackages, detailsById, homeMapPins, nearbyByCategory, publicItemsById (each
only id/title/categoryPath). Additional named public projections can be included.
The exporter must construct fields explicitly from existing approved public
display types and editorial filters. The publisher rejects forbidden nested keys,
unsafe URLs, duplicate IDs, missing surfaces and unexpectedly low counts, but
cannot infer whether arbitrary free text is private. Source/target count and
eligibility checks remain mandatory before promotion. Zero items is not silently
promoted. Known legitimate bulk withdrawals require separate reviewed threshold.

An immutable object lives at snapshots/<sha256>.json. head.json contains
{version:2,sha256,publishedAt,revision,path,byteLength}; it is replaced only after
new snapshot readback verifies SHA and length. Stale revision and stale expected
head are rejected. The reader must not fall through to Neon or an older head
when the current head does not verify. A matching last-good object may be reused.
Local publisher is for a durable single-filesystem test or worker; production
object-storage requires a real atomic compare-and-swap head (conditional ETag),
not a blind overwrite. Do not use Vercel temporary filesystem as durable storage.
Immutable historical public artifacts must have restricted access or reviewed
retention/deletion: a withdrawal must not leave the withdrawn data publicly
discoverable through archived URLs.

## Capture every write, not just one interface
Current writes include direct SQL in agent store and scripts; application hooks
alone miss updates. catalog-source-revision.sql proposes statement-level
transactional revision bumps for items and partners. This captures direct SQL,
moderation/rejection/deletion, and verified partner changes, without transferring
rows. Ensure all projection-dependent tables are covered before rollout.
The trigger serializes catalogue writes on one small row; stage concurrency and
rollback tests before applying. No application role should be able to reset the
revision. No migration has been applied by this candidate.

Consumer algorithm:
1. Wake after each successful publication/moderation/import via its existing
   authenticated workflow; also schedule a reconciliation poll independent of
   application traffic (short cadence only while necessary). Compare revision
   using a tiny query; if unchanged, do not download catalogue. Deduplicate
   concurrent work. Do not poll from public visitors.
2. In one REPEATABLE READ READ ONLY transaction, read source revision and query
   catalogue sources once; construct explicit allowlisted public projections from
   those rows, no per-item roundtrips. In parallel/backed by same source revision,
   build the restricted all-status internal recovery database (separate private
   destination; absolutely no private fields in the public artifact).
3. Reconcile all source counts, exclusions, approved IDs, projected list/detail/
   search/sitemap IDs. Publish verified immutable data, then CAS current head.
   If a newer revision raced, immediately rerun; never acknowledge a publication
   as synchronized until both public and private copies have verified revision.
   Unchanged revision: no transfer of full catalogue.
4. If either copy fails, alert and retain the prior valid state; publication
   workflow must report **pending sync**, not success. Retry with backoff.
   Withdrawals must be made unavailable promptly even if snapshot writing fails:
   a durable deny-list/tombstone or fail-closed maintenance mode must cover that
   case before production. An old snapshot cannot be represented as current.
5. Periodic time-based eligibility (expiry) must be enforced by reader or an
   expiry-triggered refresh, since time advances without a row update.

## Gates before switching Neon plan
- Build exact public projections from a consistent source; don't commit data to Git.
- Choose already-authorized durable storage supporting conditional head; test
  simultaneous publication, failure between immutable write and head update,
  withdrawal, stale cache, restore and rollback. Wire workflow and poll; verify
  all-status private copy with same revision and independent access in a test.
- Run end-to-end page/SEO/search maps APIs with Neon disabled, count every public
  page and verify source exclusions and registrations; test publication and
  withdrawal across every path, and observe transfer usage before downgrading.
- No production writes, changes of subscription, or deployment were done by this
  candidate. Node tests use synthetic records only.

## Implementation update (candidate)
- `src/lib/catalog-source-projections.ts` builds the v2 projection from a single
  row set and public allowlists. It does not import a live database connection.
- `scripts/sync-catalog-snapshots.ts` first compares the tiny revision, then
  imports full all-status rows only at bootstrap or truncation. Subsequent
  revisions read only journal-changed IDs/rows plus verified partner fields.
  The private SQLite baseline is restored from encrypted recovery when a clean
  runner starts, without reading Neon. The journal must never be pruned without
  a durable retention floor and explicit full-refresh fallback.
- `scripts/public-catalog-github-transport.mjs` refuses any non-private repo,
  stores immutable snapshot and AES-256-GCM encrypted recovery in one Git tree,
  verifies by commit SHA, then advances the ref without force. This CAS prevents
  older/concurrent writers from replacing a newer head. Reader token is scoped
  contents:read; writer token contents:write; encryption key stored separately
  (no key in Git or public environment). The private repo should be dedicated
  with no other data or collaborators; no provisioning was done.
- `docs/catalog-snapshot-sync-workflow.yml` is a workflow candidate, not active:
  move to `.github/workflows/catalog-snapshot-sync.yml` after all configuration
  and security gates. It supports explicit dispatch, repository_dispatch and
  two-hour reconciliation. Set required secrets and public minimum count before
  enabling; public source repository workflow must never expose unencrypted
  data in logs/artifacts. Only ephemeral 0700 directories, no artifact uploads.
- `scripts/request-catalog-sync.mjs <expected committed revision>` is the
  concrete post-write dispatch/acknowledgment helper. All publishers must call
  it after committing the change (or invoke the runner directly). It waits for
  both verified durable heads; nonzero exit means committed write, **sync
  pending**, so retry synchronization, not the original insert. A restricted
  Actions:write token on source repository dispatches only approved workflow.
  Database triggers catch direct SQL changes, with scheduled reconciliation as
  a fallback. Existing call sites are not yet wired to this helper.
- A candidate withdrawal still needs bounded cache invalidation / current-head
  gating at the reader. A private Git repo reader holding a dedicated token
  can fetch historical encrypted archives but cannot decrypt them without
  separate key. Revoke tokens promptly on exposure.
- Real local snapshot test (agent integration) initially gave 835 eligible public
  items, 751 details and 505 Apprentissage raw rows; partner verification requires
  actual verified partner fixture to assert Hajj offers. No live source writes
  or subscription change were performed.
