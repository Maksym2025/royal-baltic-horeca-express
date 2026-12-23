-- HoReCa Express project rvefhqqlchnqjrnxzpnh ONLY. Run once as database owner.
-- TEST catalog only: password-only mode explicitly enabled by deployment owner.
-- Does not modify catalog_projection, warehouse, orders, commerce or other projects.
BEGIN;
-- Deployment operator supplies the two settings locally HERE within this transaction.
-- Example (synthetic placeholders only):
-- SELECT set_config('horeca.netlify_root_id', '<verified-auth-user-uuid>', true);
-- SELECT set_config('horeca.netlify_root_email', '<verified-auth-user-email>', true);
-- Never commit actual account identifiers in this migration.
CREATE TABLE horeca_showcase.netlify_admin_config (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  root_id uuid NOT NULL UNIQUE,
  root_email text NOT NULL CHECK (root_email = lower(root_email) AND root_email <> '')
);
DO $$
DECLARE root uuid;
DECLARE root_mail text := lower(nullif(current_setting('horeca.netlify_root_email',true),''));
DECLARE root_uuid uuid := nullif(current_setting('horeca.netlify_root_id',true),'')::uuid;
BEGIN
  SELECT id INTO STRICT root FROM auth.users
    WHERE id = root_uuid AND lower(email) = root_mail AND email_confirmed_at IS NOT NULL;
  INSERT INTO horeca_showcase.netlify_admin_config(root_id,root_email) VALUES (root,root_mail);
END $$;
CREATE TABLE horeca_showcase.netlify_merchandising (
  product_id text PRIMARY KEY CHECK(product_id IN ('salmon','prawns','bass','roe','heads','dorade','hake','mackerel','fillets','salted','smoked','hot')),
  price_kg_cents integer NOT NULL CHECK(price_kg_cents BETWEEN 0 AND 1000000),
  display_stock integer NOT NULL CHECK(display_stock BETWEEN 0 AND 10000),
  available boolean GENERATED ALWAYS AS (display_stock > 0) STORED,
  version bigint NOT NULL CHECK(version BETWEEN 1 AND 9007199254740991)
);
ALTER TABLE horeca_showcase.netlify_admin_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE horeca_showcase.netlify_merchandising ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON horeca_showcase.netlify_admin_config, horeca_showcase.netlify_merchandising FROM PUBLIC, anon, authenticated;
CREATE POLICY netlify_public_read ON horeca_showcase.netlify_merchandising FOR SELECT TO horeca_catalog_netlify_reader USING (true);
GRANT SELECT(product_id, price_kg_cents, available) ON horeca_showcase.netlify_merchandising TO horeca_catalog_netlify_reader;
CREATE FUNCTION public.horeca_netlify_read_merchandising() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
 IF NOT EXISTS (SELECT FROM horeca_showcase.netlify_admin_config c JOIN auth.users u ON u.id=c.root_id
     WHERE c.root_id=auth.uid() AND auth.jwt()->>'aal' IN ('aal1','aal2') AND lower(u.email)=c.root_email
       AND u.email_confirmed_at IS NOT NULL
       AND EXISTS (SELECT FROM jsonb_array_elements(CASE WHEN jsonb_typeof(auth.jwt()->'amr')='array' THEN auth.jwt()->'amr' ELSE '[]'::jsonb END) m
         WHERE m->>'method'='password' AND CASE WHEN m->>'timestamp' ~ '^[0-9]{1,12}$'
           THEN (m->>'timestamp')::bigint BETWEEN extract(epoch FROM now())::bigint - 899 AND extract(epoch FROM now())::bigint ELSE false END)) THEN RAISE insufficient_privilege; END IF;
 RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('product_id',product_id,'price_kg_cents',price_kg_cents,'display_stock',display_stock,'version',version)), '[]'::jsonb) FROM horeca_showcase.netlify_merchandising);
END $$;
CREATE FUNCTION public.horeca_netlify_publish_merchandising(p_id text, p_price_kg_cents integer, p_display_stock integer, p_expected_version bigint) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
 -- Performs the same identity and recent-password check before any write.
 PERFORM public.horeca_netlify_read_merchandising();
 IF p_expected_version IS NULL OR p_expected_version < 0 OR p_id IS NULL OR p_price_kg_cents IS NULL OR p_display_stock IS NULL THEN RAISE invalid_parameter_value; END IF;
 IF p_expected_version=0 THEN
   INSERT INTO horeca_showcase.netlify_merchandising(product_id, price_kg_cents, display_stock, version)
   VALUES(p_id,p_price_kg_cents,p_display_stock,1) ON CONFLICT DO NOTHING;
 ELSE
   UPDATE horeca_showcase.netlify_merchandising SET price_kg_cents=p_price_kg_cents, display_stock=p_display_stock, version=version+1
     WHERE product_id=p_id AND version=p_expected_version;
 END IF;
 RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.horeca_netlify_read_merchandising(), public.horeca_netlify_publish_merchandising(text,integer,integer,bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.horeca_netlify_read_merchandising(), public.horeca_netlify_publish_merchandising(text,integer,integer,bigint) TO authenticated;
COMMIT;
