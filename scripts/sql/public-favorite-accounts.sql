BEGIN;
CREATE TABLE IF NOT EXISTS aw_public_accounts (
  subject text PRIMARY KEY CHECK (length(subject) BETWEEN 1 AND 255),
  consent_version text NOT NULL CHECK (consent_version = 'favoris-v1'),
  consented_at timestamptz NOT NULL DEFAULT now(),
  favorites uuid[] NOT NULL DEFAULT '{}' CHECK (cardinality(favorites) <= 48)
);
CREATE TABLE IF NOT EXISTS aw_public_sessions (
  token_hash text PRIMARY KEY CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  subject text NOT NULL REFERENCES aw_public_accounts(subject) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS aw_public_sessions_subject_idx ON aw_public_sessions(subject);
CREATE INDEX IF NOT EXISTS aw_public_sessions_expiry_idx ON aw_public_sessions(expires_at);
REVOKE ALL ON aw_public_accounts, aw_public_sessions FROM PUBLIC;
COMMIT;
