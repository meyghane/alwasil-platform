-- Additive, run before deploying the collector that uses the lease.
ALTER TABLE public.agent_runs ADD COLUMN IF NOT EXISTS lease_owner uuid;
ALTER TABLE public.agent_runs ADD COLUMN IF NOT EXISTS lease_expires_at timestamptz;
ALTER TABLE public.agent_runs ADD COLUMN IF NOT EXISTS grounding_reserved_at timestamptz;
ALTER TABLE public.agent_runs ADD COLUMN IF NOT EXISTS attempt_count integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.alwasil_claim_agent_run(p_key text, p_owner uuid)
RETURNS TABLE(run_id uuid, attempt integer)
LANGUAGE plpgsql SET search_path = pg_catalog, public
AS $$
BEGIN
  -- Serializes the shared cursor across scheduled and manual work. The
  -- advisory lock only lives during this statement; the persisted lease then
  -- fences every later side effect across serverless/HTTP connections.
  IF NOT pg_try_advisory_xact_lock(128003001, 1) THEN RETURN; END IF;
  IF EXISTS (
    SELECT 1 FROM public.agent_runs r
    WHERE r.status = 'running'
      AND coalesce(r.lease_expires_at, r.started_at + interval '120 seconds') > clock_timestamp()
  ) THEN RETURN; END IF;

  -- Old different-phase invocations never stay "running" indefinitely.
  UPDATE public.agent_runs r
  SET status = 'attention', completed_at = clock_timestamp(), lease_expires_at = NULL,
      report = coalesce(r.report, '{}'::jsonb) || '{"outcome":"abandoned","errors":["Passage interrompu : bail expiré avant l’enregistrement du rapport."]}'::jsonb
  WHERE r.run_key <> p_key AND r.status = 'running'
    AND coalesce(r.lease_expires_at, r.started_at + interval '120 seconds') <= clock_timestamp();

  RETURN QUERY
  INSERT INTO public.agent_runs AS r(run_key, lease_owner, lease_expires_at, attempt_count)
  VALUES (p_key, p_owner, clock_timestamp() + interval '120 seconds', 1)
  ON CONFLICT (run_key) DO UPDATE
    SET lease_owner = excluded.lease_owner, lease_expires_at = excluded.lease_expires_at,
        attempt_count = r.attempt_count + 1
    WHERE r.status = 'running'
      AND coalesce(r.lease_expires_at, r.started_at + interval '120 seconds') <= clock_timestamp()
  RETURNING r.id, r.attempt_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.alwasil_assert_agent_lease(p_run_id uuid, p_owner uuid)
RETURNS void
LANGUAGE plpgsql SET search_path = pg_catalog, public
AS $$
BEGIN
  PERFORM r.id FROM public.agent_runs r
  WHERE r.id = p_run_id AND r.lease_owner = p_owner AND r.status = 'running'
    AND r.lease_expires_at > clock_timestamp()
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'collector lease lost' USING ERRCODE = '55000'; END IF;
END;
$$;
