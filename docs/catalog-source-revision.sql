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
-- Change journal: IDs only, never duplicate item data in the metered DB.
CREATE TABLE IF NOT EXISTS public.catalog_item_changes (
 revision bigint NOT NULL,
 item_id uuid,
 full_refresh boolean NOT NULL DEFAULT false,
 CHECK ((item_id IS NULL)=full_refresh)
);
CREATE INDEX IF NOT EXISTS catalog_item_changes_revision ON public.catalog_item_changes(revision);
CREATE OR REPLACE FUNCTION public.capture_catalog_item_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,public
AS $$
DECLARE next_revision bigint;
BEGIN
 UPDATE public.catalog_source_revision SET revision=revision+1,changed_at=clock_timestamp()
 WHERE singleton=true RETURNING revision INTO next_revision;
 IF next_revision IS NULL THEN RAISE EXCEPTION 'Catalog revision missing'; END IF;
 IF TG_OP='INSERT' THEN
  INSERT INTO public.catalog_item_changes(revision,item_id) SELECT next_revision,id FROM new_items;
 ELSIF TG_OP='DELETE' THEN
  INSERT INTO public.catalog_item_changes(revision,item_id) SELECT next_revision,id FROM old_items;
 ELSIF TG_OP='UPDATE' THEN
  INSERT INTO public.catalog_item_changes(revision,item_id)
  SELECT next_revision,id FROM (SELECT id FROM old_items UNION SELECT id FROM new_items) changed;
 ELSE
  INSERT INTO public.catalog_item_changes(revision,full_refresh) VALUES(next_revision,true);
 END IF;
 RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.capture_catalog_item_change() FROM PUBLIC;
DROP TRIGGER IF EXISTS catalog_items_revision ON public.items;
DROP TRIGGER IF EXISTS catalog_items_insert ON public.items;
DROP TRIGGER IF EXISTS catalog_items_update ON public.items;
DROP TRIGGER IF EXISTS catalog_items_delete ON public.items;
DROP TRIGGER IF EXISTS catalog_items_truncate ON public.items;
CREATE TRIGGER catalog_items_insert AFTER INSERT ON public.items REFERENCING NEW TABLE AS new_items FOR EACH STATEMENT EXECUTE FUNCTION public.capture_catalog_item_change();
CREATE TRIGGER catalog_items_update AFTER UPDATE ON public.items REFERENCING OLD TABLE AS old_items NEW TABLE AS new_items FOR EACH STATEMENT EXECUTE FUNCTION public.capture_catalog_item_change();
CREATE TRIGGER catalog_items_delete AFTER DELETE ON public.items REFERENCING OLD TABLE AS old_items FOR EACH STATEMENT EXECUTE FUNCTION public.capture_catalog_item_change();
CREATE TRIGGER catalog_items_truncate AFTER TRUNCATE ON public.items FOR EACH STATEMENT EXECUTE FUNCTION public.capture_catalog_item_change();
DROP TRIGGER IF EXISTS catalog_partners_revision ON public.partners;
CREATE TRIGGER catalog_partners_revision
AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON public.partners
FOR EACH STATEMENT EXECUTE FUNCTION public.bump_catalog_source_revision();
COMMIT;
