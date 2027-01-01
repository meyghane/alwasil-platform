-- PROPOSED MIGRATION ONLY; run only after review, backup, staging and approval.
-- A transactional, single-row revision is commit ordered, unlike a bare sequence.
-- Every committed statement changing catalogue sources bumps the revision.
-- No data copies, PII or event payloads are added to Neon.
BEGIN;
CREATE TABLE IF NOT EXISTS public.catalog_source_revision (
 singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
 revision bigint NOT NULL CHECK (revision >= 0),
 changed_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
INSERT INTO public.catalog_source_revision(singleton,revision)
VALUES(true,1) ON CONFLICT(singleton) DO NOTHING;
CREATE OR REPLACE FUNCTION public.bump_catalog_source_revision()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
 UPDATE public.catalog_source_revision
 SET revision=revision+1, changed_at=clock_timestamp()
 WHERE singleton=true;
 IF NOT FOUND THEN RAISE EXCEPTION 'Catalog revision missing'; END IF;
 RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.bump_catalog_source_revision() FROM PUBLIC;
DROP TRIGGER IF EXISTS catalog_items_revision ON public.items;
CREATE TRIGGER catalog_items_revision
AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON public.items
FOR EACH STATEMENT EXECUTE FUNCTION public.bump_catalog_source_revision();
DROP TRIGGER IF EXISTS catalog_partners_revision ON public.partners;
CREATE TRIGGER catalog_partners_revision
AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON public.partners
FOR EACH STATEMENT EXECUTE FUNCTION public.bump_catalog_source_revision();
COMMIT;
