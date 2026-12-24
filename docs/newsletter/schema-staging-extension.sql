-- Staging only. Apply to a new, isolated database; never production.
ALTER TABLE newsletter_memberships ADD COLUMN revision integer NOT NULL DEFAULT 1 CHECK (revision>0);
ALTER TABLE newsletter_memberships ADD COLUMN unsubscribe_sealed text;
CREATE TABLE newsletter_delivery_outbox (
  membership_id uuid NOT NULL,
  revision integer NOT NULL CHECK (revision>0),
  kind text NOT NULL CHECK (kind IN ('confirm-email','sheet-upsert','sheet-delete')),
  sealed text,
  list text,
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (membership_id,revision,kind),
  CHECK (kind='confirm-email' OR sealed IS NULL),
  CHECK (kind<>'sheet-delete' OR (list IS NOT NULL AND list IN ('actualites-public','actualites-pro')))
);
CREATE INDEX newsletter_delivery_pending ON newsletter_delivery_outbox(created_at) WHERE delivered_at IS NULL;
CREATE TABLE newsletter_consent_audit (
 membership_id uuid NOT NULL, revision integer NOT NULL,
 status text NOT NULL, consent_version text NOT NULL, source text NOT NULL,
 recorded_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(membership_id,revision)
);
