-- Isolated lab only. No production migration.
ALTER TABLE aw_pro_lab.offers ADD COLUMN revision integer NOT NULL DEFAULT 0 CHECK(revision>=0);
CREATE TABLE aw_pro_lab.quota_audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 listing_id uuid NOT NULL,
 offer_id text NOT NULL,
 subject text NOT NULL,
 previous_quota integer NOT NULL,
 new_quota integer NOT NULL,
 revision integer NOT NULL,
 occurred_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(listing_id,offer_id) REFERENCES aw_pro_lab.offers(listing_id,offer_id),
 UNIQUE(listing_id,offer_id,revision)
);
-- Synthetic local test sessions only, not a production authentication scheme.
CREATE TABLE aw_pro_lab.test_sessions (
 token_hash text PRIMARY KEY CHECK(length(token_hash)=64),
 subject text NOT NULL,
 email text NOT NULL,
 email_verified boolean NOT NULL,
 role text NOT NULL CHECK(role IN ('member','reviewer')),
 expires_at timestamptz NOT NULL,
 revoked_at timestamptz
);

-- Reviewed public offer settings; only internal reviewed publishing writes.
CREATE TABLE aw_pro_lab.public_offer_settings (
 listing_id uuid NOT NULL,
 offer_id text NOT NULL,
 reviewed_at timestamptz NOT NULL,
 payment_kind text NOT NULL CHECK(payment_kind IN ('paid','free-trial','contact-only')),
 contact_allowed boolean NOT NULL DEFAULT false,
 active boolean NOT NULL DEFAULT false,
 PRIMARY KEY(listing_id,offer_id),
 FOREIGN KEY(listing_id,offer_id) REFERENCES aw_pro_lab.offers(listing_id,offer_id)
);
-- Synthetic capability fixture; production writer must use verified Stripe
-- account retrieval or signed webhook, never browser/dashboard fields.
CREATE TABLE aw_pro_lab.stripe_capability (
 listing_id uuid PRIMARY KEY REFERENCES aw_pro_lab.workspaces(listing_id),
 connected boolean NOT NULL,
 details_submitted boolean NOT NULL,
 charges_enabled boolean NOT NULL,
 payouts_enabled boolean NOT NULL,
 verified_at timestamptz NOT NULL
);

-- Global explicit opt-in, OFF when workspace is provisioned. No auto-enrollment.
ALTER TABLE aw_pro_lab.workspaces ADD COLUMN ticketing_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE aw_pro_lab.workspaces ADD COLUMN ticketing_revision integer NOT NULL DEFAULT 0 CHECK(ticketing_revision>=0);
CREATE TABLE aw_pro_lab.ticketing_audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 listing_id uuid NOT NULL REFERENCES aw_pro_lab.workspaces(listing_id),
 subject text NOT NULL,
 previous_enabled boolean NOT NULL,
 new_enabled boolean NOT NULL,
 revision integer NOT NULL CHECK(revision>0),
 occurred_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(listing_id,revision)
);
-- External booking is a publicly visible source approved by editorial review,
-- never a private contact or an invented URL.
ALTER TABLE aw_pro_lab.public_offer_settings ADD COLUMN external_booking_url text;
ALTER TABLE aw_pro_lab.public_offer_settings ADD COLUMN external_booking_verified_at timestamptz;
