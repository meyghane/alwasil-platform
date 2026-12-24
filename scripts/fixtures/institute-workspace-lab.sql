-- Isolated test schema. Never apply to production or an existing catalogue.
CREATE SCHEMA aw_pro_lab;
CREATE TABLE aw_pro_lab.catalog (
 listing_id uuid PRIMARY KEY,
 category text NOT NULL CHECK(category='institute'),
 published jsonb NOT NULL,
 published_version integer NOT NULL DEFAULT 0 CHECK(published_version>=0)
);
CREATE TABLE aw_pro_lab.workspaces (
 listing_id uuid PRIMARY KEY REFERENCES aw_pro_lab.catalog(listing_id),
 lifecycle text NOT NULL DEFAULT 'unclaimed' CHECK(lifecycle IN ('unclaimed','active')),
 draft jsonb NOT NULL,
 draft_version integer NOT NULL DEFAULT 0 CHECK(draft_version>=0)
);
CREATE TABLE aw_pro_lab.memberships (
 listing_id uuid NOT NULL REFERENCES aw_pro_lab.workspaces(listing_id),
 subject text NOT NULL,
 role text NOT NULL CHECK(role IN ('owner','editor')),
 verified_at timestamptz NOT NULL,
 revoked_at timestamptz,
 PRIMARY KEY (listing_id,subject)
);
CREATE TABLE aw_pro_lab.claims (
 token_hash text PRIMARY KEY CHECK(length(token_hash)=64),
 listing_id uuid NOT NULL REFERENCES aw_pro_lab.workspaces(listing_id),
 expected_email text NOT NULL,
 role text NOT NULL CHECK(role IN ('owner','editor')),
 expires_at timestamptz NOT NULL,
 consumed_at timestamptz
);
CREATE TABLE aw_pro_lab.audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 listing_id uuid NOT NULL REFERENCES aw_pro_lab.workspaces(listing_id),
 subject text NOT NULL,
 action text NOT NULL CHECK(action IN ('claim','edit','publish','revoke')),
 draft_version integer NOT NULL,
 occurred_at timestamptz NOT NULL DEFAULT now()
);
-- Future quota/purchase rows are tenant scoped; not hooked to payments in this lab.
CREATE TABLE aw_pro_lab.offers (
 listing_id uuid NOT NULL REFERENCES aw_pro_lab.workspaces(listing_id),
 offer_id text NOT NULL,
 quota integer NOT NULL DEFAULT 0 CHECK(quota BETWEEN 0 AND 1000),
 PRIMARY KEY(listing_id,offer_id)
);
CREATE TABLE aw_pro_lab.seat_holds (
 listing_id uuid NOT NULL,
 offer_id text NOT NULL,
 booking_id text NOT NULL,
 status text NOT NULL CHECK(status IN ('pending','confirmed','cancelled')),
 expires_at timestamptz,
 PRIMARY KEY(listing_id,offer_id,booking_id),
 FOREIGN KEY(listing_id,offer_id) REFERENCES aw_pro_lab.offers(listing_id,offer_id)
);
