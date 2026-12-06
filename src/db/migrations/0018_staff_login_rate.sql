-- Additive. Enable STAFF_SHARED_LOGIN_RATE=1 only after this migration and a preview login.
CREATE TABLE IF NOT EXISTS staff_login_rate (
  bucket text PRIMARY KEY CHECK (bucket ~ '^[0-9a-f]{64}$'),
  attempts integer NOT NULL CHECK (attempts BETWEEN 1 AND 16),
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS staff_login_rate_expiry_idx ON staff_login_rate (expires_at);
