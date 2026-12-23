-- Isolated test catalog only, after 0002. No changes to prices/stock already saved.
BEGIN;
ALTER TABLE horeca_showcase.netlify_merchandising ADD COLUMN editor jsonb;
-- Expand only test catalog IDs. Existing fixture records and commercial values stay intact.
ALTER TABLE horeca_showcase.netlify_merchandising DROP CONSTRAINT netlify_merchandising_product_id_check;
ALTER TABLE horeca_showcase.netlify_merchandising ADD CONSTRAINT netlify_merchandising_product_id_check CHECK(product_id IN ('salmon','prawns','bass','roe','heads','dorade','hake','mackerel','fillets','salted','smoked','hot') OR product_id ~ '^item-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$');
ALTER TABLE horeca_showcase.netlify_merchandising ADD CONSTRAINT netlify_new_card_editor_required CHECK(product_id !~ '^item-' OR editor IS NOT NULL);
CREATE UNIQUE INDEX netlify_editor_unique_sku ON horeca_showcase.netlify_merchandising (upper(editor->>'sku')) WHERE editor IS NOT NULL;

GRANT SELECT(editor) ON horeca_showcase.netlify_merchandising TO horeca_catalog_netlify_reader;
CREATE TABLE horeca_showcase.netlify_media (
 id text PRIMARY KEY CHECK(id ~ '^media-[0-9a-f]{32}$'),
 body bytea NOT NULL CHECK(octet_length(body) BETWEEN 20 AND 100000)
);
ALTER TABLE horeca_showcase.netlify_media ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON horeca_showcase.netlify_media FROM PUBLIC,anon,authenticated;
GRANT SELECT(id,body) ON horeca_showcase.netlify_media TO horeca_catalog_netlify_reader;
CREATE POLICY netlify_public_media ON horeca_showcase.netlify_media FOR SELECT TO horeca_catalog_netlify_reader USING (
 EXISTS(SELECT FROM horeca_showcase.netlify_merchandising p WHERE p.editor->>'status'<>'withdrawn'
   AND p.editor->'gallery' @> jsonb_build_array(jsonb_build_object('file',netlify_media.id)))
);

CREATE FUNCTION public.horeca_netlify_read_editor() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
 PERFORM public.horeca_netlify_read_merchandising();
 RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('product_id',product_id,'price_kg_cents',price_kg_cents,'display_stock',display_stock,'version',version,'editor',CASE WHEN editor IS NULL THEN NULL ELSE jsonb_set(editor,'{gallery}',(
 SELECT jsonb_agg(CASE WHEN m.id IS NULL THEN shot ELSE jsonb_set(shot,'{file}',to_jsonb('data:image/webp;base64,'||replace(encode(m.body,'base64'),chr(10),''))) END ORDER BY n)
 FROM jsonb_array_elements(editor->'gallery') WITH ORDINALITY AS g(shot,n) LEFT JOIN horeca_showcase.netlify_media m ON m.id=g.shot->>'file'
 )) END)), '[]'::jsonb) FROM horeca_showcase.netlify_merchandising);
END $$;
CREATE FUNCTION public.horeca_netlify_publish_editor(p_id text, p_price_kg_cents integer, p_display_stock integer, p_expected_version bigint, p_editor jsonb) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE image jsonb; lang text; tr jsonb; bytes bytea; media_id text; gallery jsonb := '[]'::jsonb;
BEGIN
 PERFORM public.horeca_netlify_read_merchandising();
 IF p_expected_version IS NULL OR p_expected_version<0 OR p_id IS NULL OR p_price_kg_cents IS NULL OR p_display_stock IS NULL OR p_editor IS NULL OR octet_length(p_editor::text)>750000 OR jsonb_typeof(p_editor)<>'object'
 OR EXISTS(SELECT FROM jsonb_object_keys(p_editor) k WHERE k NOT IN ('gallery','translations','sku','group','kg','minimum','cold','temp','status','weekly','chef','categoryOnly','position','until','previous','species','origin','size','allergens','method','process','expiry'))
 OR NOT (p_editor ?& array['gallery','translations','sku','group','kg','cold','temp','status'])
 OR jsonb_typeof(p_editor->'gallery')<>'array' OR jsonb_typeof(p_editor->'translations')<>'object'
 THEN RAISE invalid_parameter_value; END IF;
 -- Serialize writers to keep catalog and total image quota bounded.
 LOCK TABLE horeca_showcase.netlify_merchandising IN SHARE ROW EXCLUSIVE MODE;
 IF p_editor->>'sku' !~ '^[A-Za-z0-9_-]{1,36}$' OR jsonb_typeof(p_editor->'sku')<>'string'
 OR jsonb_typeof(p_editor->'group')<>'number' OR p_editor->>'group' !~ '^[1-4]$'
 OR jsonb_typeof(p_editor->'kg')<>'number' OR (p_editor->>'kg')::numeric NOT BETWEEN .001 AND 500 OR (p_editor->>'kg')::numeric*1000<>trunc((p_editor->>'kg')::numeric*1000)
 OR jsonb_typeof(p_editor->'cold')<>'number' OR p_editor->>'cold' NOT IN ('0','1')
 OR jsonb_typeof(p_editor->'temp')<>'string' OR length(p_editor->>'temp')>35
 OR jsonb_typeof(p_editor->'status')<>'string' OR p_editor->>'status' NOT IN ('in_stock','out_of_stock','expected','withdrawn')
 OR EXISTS(SELECT FROM jsonb_each(p_editor) kv WHERE
  (key IN ('weekly','chef','categoryOnly') AND jsonb_typeof(value)<>'boolean')
  OR (key IN ('minimum','position','previous','expiry') AND (jsonb_typeof(value)<>'number' OR (value#>>'{}') !~ '^[1-9][0-9]{0,7}$'))
  OR (key IN ('species','origin','size','allergens','method','process','until') AND (jsonb_typeof(value)<>'string' OR length(value#>>'{}')>150)))
 OR length(coalesce(p_editor->>'species',''))>100 OR length(coalesce(p_editor->>'origin',''))>120
 OR length(coalesce(p_editor->>'size',''))>80 OR length(coalesce(p_editor->>'allergens',''))>150
 OR (p_editor ? 'minimum' AND (p_editor->>'minimum')::numeric>1000)
 OR (p_editor ? 'position' AND (p_editor->>'position')::numeric>9999)
 OR (p_editor ? 'previous' AND ((p_editor->>'previous')::numeric>10000000 OR (p_editor->>'previous')::numeric<=round(p_price_kg_cents*(p_editor->>'kg')::numeric)))
 OR (p_editor ? 'expiry' AND (p_editor->>'expiry')::numeric>3650)
 OR (p_editor ? 'process' AND p_editor->>'process' NOT IN ('salt','coldSmoke','hotSmoke','plain'))
 OR (p_editor ? 'method' AND p_editor->>'method' NOT IN ('wild','farm'))
 OR (p_editor ? 'until' AND p_editor->>'until' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
 OR (p_id ~ '^item-' AND NOT(p_editor->'translations' ?& array['ru','fr','en','de','ar']))
 THEN RAISE invalid_parameter_value; END IF;
 IF (SELECT count(*) FROM horeca_showcase.netlify_merchandising WHERE product_id<>p_id)>=99 THEN RAISE program_limit_exceeded; END IF;
 -- Reserve fixture SKUs even before their first publication.
 IF upper(p_editor->>'sku') IN ('RB-101','RB-102','RB-103','RB-104','RB-105','RB-106','RB-107','RB-108','RB-109','RB-110','RB-111','RB-112')
 AND upper(p_editor->>'sku') <> (CASE p_id WHEN 'salmon' THEN 'RB-101' WHEN 'prawns' THEN 'RB-102' WHEN 'bass' THEN 'RB-103' WHEN 'roe' THEN 'RB-104' WHEN 'heads' THEN 'RB-105' WHEN 'dorade' THEN 'RB-106' WHEN 'hake' THEN 'RB-107' WHEN 'mackerel' THEN 'RB-108' WHEN 'fillets' THEN 'RB-109' WHEN 'salted' THEN 'RB-110' WHEN 'smoked' THEN 'RB-111' WHEN 'hot' THEN 'RB-112' ELSE '' END)
 THEN RAISE unique_violation; END IF;
 IF jsonb_array_length(p_editor->'gallery') NOT BETWEEN 1 AND 5 THEN RAISE invalid_parameter_value; END IF;
 FOR image IN SELECT value FROM jsonb_array_elements(p_editor->'gallery') LOOP
  IF jsonb_typeof(image)<>'object' OR (SELECT count(*) FROM jsonb_object_keys(image))<>5 OR NOT (image ?& array['file','x','y','scale','fit'])
   
   OR jsonb_typeof(image->'file')<>'string' OR jsonb_typeof(image->'fit')<>'boolean'
   OR jsonb_typeof(image->'x')<>'number' OR jsonb_typeof(image->'y')<>'number' OR jsonb_typeof(image->'scale')<>'number'
   THEN RAISE invalid_parameter_value; END IF;
  IF image->>'file' NOT IN ('product-0.jpg','product-1.jpg','product-2.jpg','product-3.jpg','salmon-heads-display.jpg','dorade.webp','hake.webp','mackerel.webp','fish-fillet.webp','herring.webp','salmon-fillet.webp','coming-smoked-herring.webp') THEN
   IF image->>'file' !~ '^data:image/webp;base64,UklGR[A-Za-z0-9+/=]+$' THEN RAISE invalid_parameter_value; END IF;
   bytes:=decode(substring(image->>'file' from 24),'base64');
   IF octet_length(bytes) NOT BETWEEN 20 AND 100000 OR substring(bytes from 1 for 4)<>decode('52494646','hex') OR substring(bytes from 9 for 4)<>decode('57454250','hex') THEN RAISE invalid_parameter_value; END IF;
   media_id:='media-'||md5(bytes);
   INSERT INTO horeca_showcase.netlify_media(id,body) VALUES(media_id,bytes) ON CONFLICT(id) DO NOTHING;
   IF NOT EXISTS(SELECT FROM horeca_showcase.netlify_media WHERE id=media_id AND body=bytes) THEN RAISE invalid_parameter_value; END IF;
   image:=jsonb_set(image,'{file}',to_jsonb(media_id));
  END IF;
  gallery:=gallery||jsonb_build_array(image);
  IF (image->>'x')::numeric NOT BETWEEN -50 AND 50 OR (image->>'y')::numeric NOT BETWEEN -50 AND 50 OR (image->>'scale')::numeric NOT BETWEEN 50 AND 300 THEN RAISE invalid_parameter_value; END IF;
 END LOOP;
 FOR lang,tr IN SELECT key,value FROM jsonb_each(p_editor->'translations') LOOP
  IF lang NOT IN ('ru','fr','en','de','ar') OR jsonb_typeof(tr)<>'object' OR (SELECT count(*) FROM jsonb_object_keys(tr))<>2 OR NOT(tr ?& array['name','description'])
   OR jsonb_typeof(tr->'name')<>'string' OR jsonb_typeof(tr->'description')<>'string'
   OR length(trim(tr->>'name')) NOT BETWEEN 1 AND 120 OR length(tr->>'description')>900 THEN RAISE invalid_parameter_value; END IF;
 END LOOP;
 p_editor:=jsonb_set(p_editor,'{gallery}',gallery);
 IF p_expected_version=0 THEN
   INSERT INTO horeca_showcase.netlify_merchandising(product_id,price_kg_cents,display_stock,version,editor)
   VALUES(p_id,p_price_kg_cents,p_display_stock,1,p_editor) ON CONFLICT(product_id) DO NOTHING;
 ELSE
   UPDATE horeca_showcase.netlify_merchandising SET price_kg_cents=p_price_kg_cents,display_stock=p_display_stock,version=version+1,editor=p_editor
   WHERE product_id=p_id AND version=p_expected_version;
 END IF;
 IF NOT FOUND THEN RAISE serialization_failure; END IF;
 IF p_editor ? 'previous' THEN
  UPDATE horeca_showcase.netlify_merchandising SET editor=editor-'previous',version=version+1 WHERE product_id<>p_id AND editor ? 'previous';
 END IF;
 DELETE FROM horeca_showcase.netlify_media m WHERE NOT EXISTS(SELECT FROM horeca_showcase.netlify_merchandising p WHERE p.editor->'gallery' @> jsonb_build_array(jsonb_build_object('file',m.id)));
 IF (SELECT coalesce(sum(octet_length(body)),0) FROM horeca_showcase.netlify_media)>2500000 THEN RAISE program_limit_exceeded; END IF;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.horeca_netlify_read_editor(), public.horeca_netlify_publish_editor(text,integer,integer,bigint,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.horeca_netlify_read_editor(), public.horeca_netlify_publish_editor(text,integer,integer,bigint,jsonb) TO authenticated;
COMMIT;
