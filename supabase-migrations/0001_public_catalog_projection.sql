-- Isolated public showcase only. Do not apply to a commerce or auth database.
BEGIN;
CREATE SCHEMA horeca_showcase;
REVOKE ALL ON SCHEMA horeca_showcase FROM PUBLIC;

CREATE TABLE horeca_showcase.catalog_projection (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  version bigint NOT NULL CHECK (version > 0),
  valid_until timestamptz NOT NULL,
  cards jsonb NOT NULL CHECK (jsonb_typeof(cards) = 'array')
);
REVOKE ALL ON TABLE horeca_showcase.catalog_projection FROM PUBLIC;

CREATE ROLE horeca_catalog_read NOLOGIN;
CREATE ROLE horeca_catalog_publish NOLOGIN;
GRANT USAGE ON SCHEMA horeca_showcase TO horeca_catalog_read, horeca_catalog_publish;
GRANT SELECT (singleton, cards, valid_until) ON horeca_showcase.catalog_projection TO horeca_catalog_read;

CREATE FUNCTION horeca_showcase.publish_catalog(p_version bigint, p_valid_until timestamptz, p_cards jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  item jsonb;
  locale_value jsonb;
  written boolean;
BEGIN
  IF p_version IS NULL OR p_version < 1 OR p_valid_until IS NULL
      OR p_valid_until <= statement_timestamp() OR p_valid_until > statement_timestamp() + interval '7 days'
      OR p_cards IS NULL OR jsonb_typeof(p_cards) <> 'array' OR octet_length(p_cards::text) > 1000000 THEN
    RAISE EXCEPTION 'Invalid public catalog snapshot';
  END IF;
  IF jsonb_array_length(p_cards) > 500 THEN RAISE EXCEPTION 'Invalid public catalog snapshot'; END IF;
  FOR item IN SELECT value FROM jsonb_array_elements(p_cards)
  LOOP
    IF jsonb_typeof(item) <> 'object' OR NOT item ?& ARRAY['id','title','description','category','packageType','imageUrl','translations']
      OR (item - ARRAY['id','title','description','category','origin','species','unitWeight','packageType','imageUrl','storageCondition','storageTemperature','cartonsPerPallet','translations']) <> '{}'::jsonb
      OR jsonb_typeof(item -> 'translations') <> 'object' OR ((item -> 'translations') - ARRAY['fr','en','de','ru','ar']) <> '{}'::jsonb THEN
      RAISE EXCEPTION 'Invalid public catalog fields';
    END IF;
    FOR locale_value IN SELECT value FROM jsonb_each(item -> 'translations')
    LOOP
      IF jsonb_typeof(locale_value) <> 'object' OR NOT locale_value ?& ARRAY['title','description']
          OR (locale_value - ARRAY['title','description']) <> '{}'::jsonb THEN
        RAISE EXCEPTION 'Invalid public catalog fields';
      END IF;
    END LOOP;
  END LOOP;
  INSERT INTO horeca_showcase.catalog_projection AS current_snapshot (singleton, version, valid_until, cards)
  VALUES (true, p_version, p_valid_until, p_cards)
  ON CONFLICT (singleton) DO UPDATE SET version = EXCLUDED.version, valid_until = EXCLUDED.valid_until, cards = EXCLUDED.cards
  WHERE current_snapshot.version < EXCLUDED.version
  RETURNING true INTO written;
  RETURN coalesce(written, false);
END;
$$;

REVOKE ALL ON FUNCTION horeca_showcase.publish_catalog(bigint, timestamptz, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION horeca_showcase.publish_catalog(bigint, timestamptz, jsonb) TO horeca_catalog_publish;
COMMIT;
