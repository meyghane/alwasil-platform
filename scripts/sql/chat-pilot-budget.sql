-- Optional additive migration. Do not enable the owner pilot before staging tests.
CREATE TABLE IF NOT EXISTS public.alwasil_chat_pilot_budget (
  period text PRIMARY KEY CHECK (period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  reserved_nano bigint NOT NULL CHECK (reserved_nano BETWEEN 0 AND 1500000000),
  last_call_at timestamptz NOT NULL
);
