CREATE TABLE IF NOT EXISTS public.audience_daily_metrics (
  day date NOT NULL,
  event_type text NOT NULL,
  page_group text NOT NULL,
  detail text NOT NULL DEFAULT '',
  total integer NOT NULL DEFAULT 0 CHECK (total >= 0),
  PRIMARY KEY (day, event_type, page_group, detail)
);
