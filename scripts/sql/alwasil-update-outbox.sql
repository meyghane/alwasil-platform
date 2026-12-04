-- Apply once to the production database before enabling the delivery cron.
CREATE TABLE IF NOT EXISTS public.alwasil_update_outbox (
  event_key varchar(160) PRIMARY KEY,
  kind varchar(30) NOT NULL CHECK (kind IN ('work_started','work_blocked','listing_published','listing_updated','blog_published','seo_live','mail_contact','mail_agency','mail_inbox')),
  summary varchar(240),
  public_path varchar(240),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (public_path IS NULL OR public_path ~ '^/[a-zA-Z0-9/_-]{0,239}$'),
  CHECK (kind NOT LIKE 'mail_%' OR (summary IS NULL AND public_path IS NULL))
);
REVOKE ALL ON TABLE public.alwasil_update_outbox FROM PUBLIC;
