-- Review only. Do not apply to production. This is NOT an active migration.
CREATE TABLE newsletter_contacts (
  email text PRIMARY KEY,
  CHECK (email=lower(trim(email)) AND length(email)<=254)
);
CREATE TABLE newsletter_memberships (
  id uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  email text REFERENCES newsletter_contacts(email) ON DELETE CASCADE,
  list text NOT NULL CHECK (list IN ('actualites-public','actualites-pro')),
  scope text NOT NULL,
  status text NOT NULL CHECK (status IN ('pending','active','unsubscribed')),
  consent_version text NOT NULL,
  source text NOT NULL,
  requested_at timestamptz NOT NULL,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  confirm_hash text,
  confirm_expires_at timestamptz,
  unsubscribe_hash text,
  PRIMARY KEY (email,list,scope),
  CHECK ((list='actualites-public' AND scope='public' AND source='public-footer')
    OR (list='actualites-pro' AND scope ~ '^[0-9a-f-]{36}$' AND source='authenticated-pro-settings')),
  CHECK (
    (status='pending' AND confirmed_at IS NULL AND confirm_hash IS NOT NULL AND confirm_expires_at IS NOT NULL AND unsubscribe_hash IS NULL)
    OR (status='active' AND confirmed_at IS NOT NULL AND confirm_hash IS NULL AND confirm_expires_at IS NULL AND unsubscribe_hash IS NOT NULL)
    OR (status='unsubscribed' AND confirmed_at IS NOT NULL AND unsubscribed_at IS NOT NULL AND confirm_hash IS NULL AND unsubscribe_hash IS NULL)
  )
);
-- When activating, use real organization FK/member checks, verify email
-- possession, implement retention and append-only consent event audit per
-- approved privacy policy. No seed, no imports from existing CRM contact lists.

-- Private, transactional CRM change notices, no email payload. A worker reads
-- the latest membership, applies a serialized row upsert by the stable id and
-- marks delivery only after verification. Deletion keeps a non-PII ID tombstone.
CREATE TABLE newsletter_backup_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  membership_id uuid NOT NULL,
  list text NOT NULL CHECK (list IN ('actualites-public','actualites-pro')),
  revision bigint NOT NULL CHECK (revision>0),
  operation text NOT NULL CHECK (operation IN ('upsert','delete')),
  created_at timestamptz NOT NULL DEFAULT now(),
  delivered_at timestamptz,
  UNIQUE (membership_id, revision)
);
