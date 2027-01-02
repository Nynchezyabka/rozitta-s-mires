-- Топи Розитты: обновление уже работающей базы.
-- Для тех, кто когда-то выполнил supabase-setup.sql и хочет получить новые возможности:
-- корзину, быстрые решения, защиту одновременных правок, место хранения одежды, метку «На продажу» и до 10 фото на сундук.
-- Выполните файл целиком в SQL Editor своей базы. Его можно запускать повторно: данные не удаляются и не меняются.
-- ===== 0012_box_decisions_and_trash.sql =====
CREATE OR REPLACE FUNCTION public.k_trash(_token text) RETURNS json LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE h uuid := public.k_hid(_token);
BEGIN
 RETURN coalesce((SELECT json_agg(b ORDER BY b.deleted_at DESC) FROM (SELECT id,number,note,location,deleted_at FROM public.boxes WHERE household_id=h AND deleted_at IS NOT NULL) b),'[]'::json);
END $$;
CREATE OR REPLACE FUNCTION public.k_decide_box(_token text, _id uuid, _date date) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE h uuid := public.k_hid(_token);
BEGIN
 UPDATE public.boxes SET decide_by=_date WHERE id=_id AND household_id=h AND deleted_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'Сундук не найден'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.k_trash(text), public.k_decide_box(text,uuid,date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.k_trash(text), public.k_decide_box(text,uuid,date) TO anon, authenticated, service_role;

-- ===== 0013_box_revision_guard.sql =====
ALTER TABLE public.boxes ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 1;
CREATE OR REPLACE FUNCTION public.k_bump_box_revision() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN NEW.revision := OLD.revision + 1; RETURN NEW; END $$;
DROP TRIGGER IF EXISTS bump_box_revision ON public.boxes;
CREATE TRIGGER bump_box_revision BEFORE UPDATE ON public.boxes FOR EACH ROW EXECUTE FUNCTION public.k_bump_box_revision();
CREATE OR REPLACE FUNCTION public.k_get(_token text) RETURNS json LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE h uuid := k_hid(_token);
BEGIN RETURN json_build_object(
'household', (SELECT json_build_object('id',id,'name',name) FROM households WHERE id=h),
'groups', coalesce((SELECT json_agg(g ORDER BY g.position) FROM (SELECT id,name,color,icon,position FROM groups WHERE household_id=h) g),'[]'),
'boxes', coalesce((SELECT json_agg(b ORDER BY b.number) FROM (SELECT id,number,group_id,photo_path,photo_paths,note,decide_by,kid_size,kid_season,location,created_at,revision FROM boxes WHERE household_id=h AND deleted_at IS NULL) b),'[]'),
'items', coalesce((SELECT json_agg(i ORDER BY i.created_at) FROM (SELECT it.id,it.box_id,it.name,it.kind,it.author,it.needs_review,it.category,it.created_at FROM items it JOIN boxes bx ON bx.id=it.box_id WHERE it.household_id=h AND bx.deleted_at IS NULL) i),'[]'),
'notes', coalesce((SELECT json_agg(n ORDER BY n.updated_at DESC) FROM (SELECT id,title,body,updated_at FROM notes WHERE household_id=h) n),'[]')); END $$;
CREATE OR REPLACE FUNCTION public.k_save_box_checked(_token text, _box json, _items json, _revision integer) RETURNS json LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE h uuid := k_hid(_token); bid uuid := nullif(_box->>'id','')::uuid; current_revision integer; gone timestamptz; restoring boolean := coalesce((_box->>'restore')::boolean,false);
BEGIN
IF bid IS NOT NULL AND NOT restoring THEN
 SELECT revision,deleted_at INTO current_revision,gone FROM public.boxes WHERE id=bid AND household_id=h FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Сундук не найден в этом доме'; END IF;
 IF gone IS NOT NULL OR _revision IS NULL OR current_revision <> _revision THEN RAISE EXCEPTION 'BOX_CONFLICT'; END IF;
END IF;
bid := public.k_save_box(_token,_box,_items);
RETURN (SELECT json_build_object('id',id,'revision',revision) FROM public.boxes WHERE id=bid AND household_id=h);
END $$;
REVOKE ALL ON FUNCTION public.k_save_box_checked(text,json,json,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.k_save_box_checked(text,json,json,integer) TO anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION public.k_move_box(_token text, _id uuid, _location text, _revision integer) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE h uuid := k_hid(_token); current_revision integer; gone timestamptz; next_revision integer;
BEGIN
SELECT revision,deleted_at INTO current_revision,gone FROM public.boxes WHERE id=_id AND household_id=h FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Сундук не найден в этом доме'; END IF;
IF gone IS NOT NULL OR _revision IS NULL OR current_revision <> _revision THEN RAISE EXCEPTION 'BOX_CONFLICT'; END IF;
UPDATE public.boxes SET location=left(nullif(trim(coalesce(_location,'')),''),80) WHERE id=_id AND household_id=h RETURNING revision INTO next_revision;
RETURN next_revision;
END $$;
REVOKE ALL ON FUNCTION public.k_move_box(text,uuid,text,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.k_move_box(text,uuid,text,integer) TO anon, authenticated, service_role;

-- ===== 0014_household_address.sql =====
ALTER TABLE public.households ADD COLUMN IF NOT EXISTS address text;
CREATE OR REPLACE FUNCTION public.k_address(_token text) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT address FROM households WHERE id = k_hid(_token);
$$;
CREATE OR REPLACE FUNCTION public.k_set_address(_token text, _address text) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE households SET address = nullif(left(trim(_address),200),'') WHERE id = k_hid(_token);
$$;
REVOKE ALL ON FUNCTION public.k_address(text), public.k_set_address(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.k_address(text), public.k_set_address(text,text) TO anon, authenticated, service_role;

-- ===== 0015_cloth_location.sql =====
ALTER TABLE public.clothes ADD COLUMN IF NOT EXISTS location text NOT NULL DEFAULT '';

CREATE OR REPLACE FUNCTION public.k_clothes(_token text) RETURNS json LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(json_agg(c ORDER BY c.created_at DESC),'[]') FROM (SELECT id,owner,name,layer,season,status,size,box_id,photo_path,category,color,location,created_at FROM clothes WHERE household_id=k_hid(_token)) c;
$$;

CREATE OR REPLACE FUNCTION public.k_save_cloth(_token text, _c json) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE h uuid := k_hid(_token); nid uuid := nullif(_c->>'id','')::uuid; pp text := nullif(_c->>'photo_path',''); bx uuid := nullif(_c->>'box_id','')::uuid;
BEGIN
  IF h IS NULL THEN RAISE EXCEPTION 'Дом не найден'; END IF;
  IF pp IS NOT NULL AND split_part(pp,'/',1) <> h::text THEN RAISE EXCEPTION 'Фото не сохранилось'; END IF;
  IF bx IS NOT NULL AND NOT EXISTS (SELECT 1 FROM boxes WHERE id=bx AND household_id=h) THEN bx := NULL; END IF;
  IF nid IS NOT NULL THEN
    UPDATE clothes SET owner=left(coalesce(_c->>'owner',''),40), name=left(coalesce(_c->>'name',''),120),
      layer=left(coalesce(_c->>'layer','top'),20), season=left(coalesce(_c->>'season','all'),20),
      status=left(coalesce(_c->>'status','closet'),20), size=left(coalesce(_c->>'size',''),30),
      category=left(coalesce(_c->>'category',''),40), color=left(coalesce(_c->>'color',''),30),
      location=left(coalesce(_c->>'location',''),100),
      box_id=bx, photo_path=coalesce(pp, photo_path)
    WHERE id=nid AND household_id=h;
    IF NOT FOUND THEN RAISE EXCEPTION 'Вещь не найдена'; END IF;
  ELSE
    INSERT INTO clothes(household_id,owner,name,layer,season,status,size,category,color,location,box_id,photo_path)
    VALUES (h,left(coalesce(_c->>'owner',''),40),left(coalesce(_c->>'name',''),120),left(coalesce(_c->>'layer','top'),20),
      left(coalesce(_c->>'season','all'),20),left(coalesce(_c->>'status','closet'),20),left(coalesce(_c->>'size',''),30),
      left(coalesce(_c->>'category',''),40),left(coalesce(_c->>'color',''),30),left(coalesce(_c->>'location',''),100),bx,pp)
    RETURNING id INTO nid;
  END IF;
  RETURN nid;
END $$;

REVOKE ALL ON FUNCTION public.k_clothes(text), public.k_save_cloth(text,json) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.k_clothes(text), public.k_save_cloth(text,json) TO anon, authenticated, service_role;

-- ===== 0016_for_sale_marks.sql =====
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS for_sale boolean NOT NULL DEFAULT false;
ALTER TABLE public.boxes ADD COLUMN IF NOT EXISTS for_sale boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.k_get(_token text) RETURNS json LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE h uuid := k_hid(_token);
BEGIN RETURN json_build_object(
'household', (SELECT json_build_object('id',id,'name',name) FROM households WHERE id=h),
'groups', coalesce((SELECT json_agg(g ORDER BY g.position) FROM (SELECT id,name,color,icon,position FROM groups WHERE household_id=h) g),'[]'),
'boxes', coalesce((SELECT json_agg(b ORDER BY b.number) FROM (SELECT id,number,group_id,photo_path,photo_paths,note,decide_by,kid_size,kid_season,location,created_at,revision,for_sale FROM boxes WHERE household_id=h AND deleted_at IS NULL) b),'[]'),
'items', coalesce((SELECT json_agg(i ORDER BY i.created_at) FROM (SELECT it.id,it.box_id,it.name,it.kind,it.author,it.needs_review,it.category,it.for_sale,it.created_at FROM items it JOIN boxes bx ON bx.id=it.box_id WHERE it.household_id=h AND bx.deleted_at IS NULL) i),'[]'),
'notes', coalesce((SELECT json_agg(n ORDER BY n.updated_at DESC) FROM (SELECT id,title,body,updated_at FROM notes WHERE household_id=h) n),'[]')); END $$;

CREATE OR REPLACE FUNCTION public.k_save_box(_token text, _box json, _items json) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE h uuid := k_hid(_token); bid uuid := nullif(_box->>'id','')::uuid; n int; pp text := nullif(_box->>'photo_path','');
  pps text[]; restoring boolean := coalesce((_box->>'restore')::boolean,false); p text; selling text[];
BEGIN
  IF _box->'photo_paths' IS NOT NULL AND json_typeof(_box->'photo_paths')='array' THEN
    SELECT coalesce(array_agg(x),'{}') INTO pps FROM (SELECT json_array_elements_text(_box->'photo_paths') x LIMIT 5) s;
    FOREACH p IN ARRAY pps LOOP
      IF split_part(p,'/',1) <> h::text THEN RAISE EXCEPTION 'Фото не сохранилось'; END IF;
    END LOOP;
    pp := pps[1];
  ELSIF pp IS NOT NULL THEN
    IF split_part(pp,'/',1) <> h::text THEN RAISE EXCEPTION 'Фото не сохранилось'; END IF;
    pps := ARRAY[pp];
  END IF;
  IF restoring THEN
    IF bid IS NULL OR (_box->>'number') IS NULL THEN RAISE EXCEPTION 'В копии нет номера сундука'; END IF;
    IF EXISTS (SELECT 1 FROM boxes WHERE id=bid AND household_id=h) THEN RETURN bid; END IF;
    IF EXISTS (SELECT 1 FROM boxes WHERE id=bid) THEN RAISE EXCEPTION 'Сундук из копии уже есть в другом доме'; END IF;
    IF EXISTS (SELECT 1 FROM boxes WHERE household_id=h AND number=(_box->>'number')::int) THEN RAISE EXCEPTION 'Номер % уже занят в этом доме', _box->>'number'; END IF;
    INSERT INTO boxes(id,household_id,number,group_id,note,decide_by,kid_size,kid_season,location,for_sale)
    VALUES (bid,h,(_box->>'number')::int,nullif(_box->>'group_id','')::uuid,_box->>'note',nullif(_box->>'decide_by','')::date,
      nullif(_box->>'kid_size',''),nullif(_box->>'kid_season',''),left(nullif(trim(coalesce(_box->>'location','')),''),80),
      coalesce((_box->>'for_sale')::boolean,false));
  ELSIF bid IS NOT NULL THEN
    UPDATE boxes SET group_id=nullif(_box->>'group_id','')::uuid, note=_box->>'note', decide_by=nullif(_box->>'decide_by','')::date,
      kid_size=nullif(_box->>'kid_size',''), kid_season=nullif(_box->>'kid_season',''),
      location=left(nullif(trim(coalesce(_box->>'location','')),''),80),
      photo_path=CASE WHEN pps IS NULL THEN photo_path ELSE pp END,
      photo_paths=coalesce(pps,photo_paths)
    WHERE id=bid AND household_id=h;
    IF NOT FOUND THEN RAISE EXCEPTION 'Коробка не найдена'; END IF;
  ELSE
    SELECT coalesce(max(number),0)+1 INTO n FROM boxes WHERE household_id=h;
    INSERT INTO boxes(household_id,number,group_id,note,decide_by,kid_size,kid_season,location,photo_path,photo_paths)
    VALUES (h,n,nullif(_box->>'group_id','')::uuid,_box->>'note',nullif(_box->>'decide_by','')::date,
      nullif(_box->>'kid_size',''),nullif(_box->>'kid_season',''),left(nullif(trim(coalesce(_box->>'location','')),''),80),pp,coalesce(pps,'{}')) RETURNING id INTO bid;
  END IF;
  -- A writer that does not know about sale marks (older app, retagging) must not erase them: keep by name.
  SELECT coalesce(array_agg(lower(name)),'{}') INTO selling FROM items WHERE box_id=bid AND for_sale;
  DELETE FROM items WHERE box_id=bid;
  INSERT INTO items(box_id,household_id,name,kind,author,needs_review,category,for_sale)
  SELECT bid,h,left(trim(x->>'name'),200), CASE WHEN x->>'kind'='book' THEN 'book' ELSE 'item' END,
    nullif(trim(coalesce(x->>'author','')),''), coalesce((x->>'needs_review')::boolean,false),
    left(nullif(trim(coalesce(x->>'category','')),''),40),
    coalesce((x->>'for_sale')::boolean, lower(left(trim(x->>'name'),200)) = ANY(selling))
  FROM json_array_elements(coalesce(_items,'[]')) x WHERE trim(coalesce(x->>'name',''))<>'';
  RETURN bid;
END $$;

CREATE OR REPLACE FUNCTION public.k_set_sale(_token text, _box uuid, _item uuid, _on boolean) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE h uuid := k_hid(_token); next_revision integer;
BEGIN
  PERFORM 1 FROM public.boxes WHERE id=_box AND household_id=h AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Сундук не найден'; END IF;
  IF _item IS NULL THEN
    UPDATE public.boxes SET for_sale=coalesce(_on,false) WHERE id=_box AND household_id=h RETURNING revision INTO next_revision;
  ELSE
    UPDATE public.items SET for_sale=coalesce(_on,false) WHERE id=_item AND box_id=_box AND household_id=h;
    IF NOT FOUND THEN RAISE EXCEPTION 'Вещь не найдена'; END IF;
    UPDATE public.boxes SET id=id WHERE id=_box AND household_id=h RETURNING revision INTO next_revision;
  END IF;
  RETURN next_revision;
END $$;

CREATE OR REPLACE FUNCTION public.k_sell_item(_token text, _item uuid) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE h uuid := k_hid(_token); bid uuid; next_revision integer;
BEGIN
  SELECT it.box_id INTO bid FROM public.items it JOIN public.boxes bx ON bx.id=it.box_id
    WHERE it.id=_item AND it.household_id=h AND bx.deleted_at IS NULL;
  IF bid IS NULL THEN RAISE EXCEPTION 'Вещь не найдена'; END IF;
  DELETE FROM public.items WHERE id=_item AND household_id=h;
  UPDATE public.boxes SET id=id WHERE id=bid AND household_id=h RETURNING revision INTO next_revision;
  RETURN next_revision;
END $$;

REVOKE ALL ON FUNCTION public.k_set_sale(text,uuid,uuid,boolean), public.k_sell_item(text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.k_set_sale(text,uuid,uuid,boolean), public.k_sell_item(text,uuid) TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';

-- ===== Защита параллельной продажи =====
CREATE OR REPLACE FUNCTION public.k_sell_item(_token text, _item uuid) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE h uuid := k_hid(_token); bid uuid; next_revision integer;
BEGIN
  SELECT it.box_id INTO bid FROM public.items it JOIN public.boxes bx ON bx.id=it.box_id
    WHERE it.id=_item AND it.household_id=h AND bx.deleted_at IS NULL;
  IF bid IS NULL THEN RAISE EXCEPTION 'Вещь не найдена'; END IF;
  PERFORM 1 FROM public.boxes WHERE id=bid AND household_id=h AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Сундук не найден'; END IF;
  DELETE FROM public.items WHERE id=_item AND box_id=bid AND household_id=h;
  IF NOT FOUND THEN RAISE EXCEPTION 'Вещь уже изменили — обновите сундук'; END IF;
  UPDATE public.boxes SET id=id WHERE id=bid AND household_id=h RETURNING revision INTO next_revision;
  RETURN next_revision;
END $$;
REVOKE ALL ON FUNCTION public.k_sell_item(text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.k_sell_item(text,uuid) TO anon, authenticated, service_role;
-- ===== 0018_ten_box_photos.sql =====
-- ===== До 10 фото на сундук =====
CREATE OR REPLACE FUNCTION public.k_save_box(_token text, _box json, _items json) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE h uuid := k_hid(_token); bid uuid := nullif(_box->>'id','')::uuid; n int; pp text := nullif(_box->>'photo_path','');
  pps text[]; restoring boolean := coalesce((_box->>'restore')::boolean,false); p text; selling text[];
BEGIN
  IF _box->'photo_paths' IS NOT NULL AND json_typeof(_box->'photo_paths')='array' THEN
    SELECT coalesce(array_agg(x),'{}') INTO pps FROM (SELECT json_array_elements_text(_box->'photo_paths') x LIMIT 10) s;
    FOREACH p IN ARRAY pps LOOP
      IF split_part(p,'/',1) <> h::text THEN RAISE EXCEPTION 'Фото не сохранилось'; END IF;
    END LOOP;
    pp := pps[1];
  ELSIF pp IS NOT NULL THEN
    IF split_part(pp,'/',1) <> h::text THEN RAISE EXCEPTION 'Фото не сохранилось'; END IF;
    pps := ARRAY[pp];
  END IF;
  IF restoring THEN
    IF bid IS NULL OR (_box->>'number') IS NULL THEN RAISE EXCEPTION 'В копии нет номера сундука'; END IF;
    IF EXISTS (SELECT 1 FROM boxes WHERE id=bid AND household_id=h) THEN RETURN bid; END IF;
    IF EXISTS (SELECT 1 FROM boxes WHERE id=bid) THEN RAISE EXCEPTION 'Сундук из копии уже есть в другом доме'; END IF;
    IF EXISTS (SELECT 1 FROM boxes WHERE household_id=h AND number=(_box->>'number')::int) THEN RAISE EXCEPTION 'Номер % уже занят в этом доме', _box->>'number'; END IF;
    INSERT INTO boxes(id,household_id,number,group_id,note,decide_by,kid_size,kid_season,location,for_sale)
    VALUES (bid,h,(_box->>'number')::int,nullif(_box->>'group_id','')::uuid,_box->>'note',nullif(_box->>'decide_by','')::date,
      nullif(_box->>'kid_size',''),nullif(_box->>'kid_season',''),left(nullif(trim(coalesce(_box->>'location','')),''),80),
      coalesce((_box->>'for_sale')::boolean,false));
  ELSIF bid IS NOT NULL THEN
    UPDATE boxes SET group_id=nullif(_box->>'group_id','')::uuid, note=_box->>'note', decide_by=nullif(_box->>'decide_by','')::date,
      kid_size=nullif(_box->>'kid_size',''), kid_season=nullif(_box->>'kid_season',''),
      location=left(nullif(trim(coalesce(_box->>'location','')),''),80),
      photo_path=CASE WHEN pps IS NULL THEN photo_path ELSE pp END,
      photo_paths=coalesce(pps,photo_paths)
    WHERE id=bid AND household_id=h;
    IF NOT FOUND THEN RAISE EXCEPTION 'Коробка не найдена'; END IF;
  ELSE
    SELECT coalesce(max(number),0)+1 INTO n FROM boxes WHERE household_id=h;
    INSERT INTO boxes(household_id,number,group_id,note,decide_by,kid_size,kid_season,location,photo_path,photo_paths)
    VALUES (h,n,nullif(_box->>'group_id','')::uuid,_box->>'note',nullif(_box->>'decide_by','')::date,
      nullif(_box->>'kid_size',''),nullif(_box->>'kid_season',''),left(nullif(trim(coalesce(_box->>'location','')),''),80),pp,coalesce(pps,'{}')) RETURNING id INTO bid;
  END IF;
  -- A writer that does not know about sale marks (older app, retagging) must not erase them: keep by name.
  SELECT coalesce(array_agg(lower(name)),'{}') INTO selling FROM items WHERE box_id=bid AND for_sale;
  DELETE FROM items WHERE box_id=bid;
  INSERT INTO items(box_id,household_id,name,kind,author,needs_review,category,for_sale)
  SELECT bid,h,left(trim(x->>'name'),200), CASE WHEN x->>'kind'='book' THEN 'book' ELSE 'item' END,
    nullif(trim(coalesce(x->>'author','')),''), coalesce((x->>'needs_review')::boolean,false),
    left(nullif(trim(coalesce(x->>'category','')),''),40),
    coalesce((x->>'for_sale')::boolean, lower(left(trim(x->>'name'),200)) = ANY(selling))
  FROM json_array_elements(coalesce(_items,'[]')) x WHERE trim(coalesce(x->>'name',''))<>'';
  RETURN bid;
END $$;


-- Окончательное удаление выбранных сундуков из корзины (1.19.0)
CREATE OR REPLACE FUNCTION public.k_purge_boxes(_token text, _ids uuid[]) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE h uuid := public.k_hid(_token); affected integer;
BEGIN
  IF coalesce(cardinality(_ids),0)=0 THEN RETURN 0; END IF;
  PERFORM 1 FROM public.boxes WHERE household_id=h AND id=ANY(_ids) FOR UPDATE;
  IF EXISTS (SELECT 1 FROM unnest(_ids) AS x(id) WHERE NOT EXISTS (SELECT 1 FROM public.boxes b WHERE b.id=x.id AND b.household_id=h AND b.deleted_at IS NOT NULL)) THEN
    RAISE EXCEPTION 'Состав корзины изменился. Обновите страницу и выберите сундуки заново.';
  END IF;
  DELETE FROM public.boxes WHERE household_id=h AND deleted_at IS NOT NULL AND id=ANY(_ids);
  GET DIAGNOSTICS affected = ROW_COUNT;
  RETURN affected;
END $$;
REVOKE ALL ON FUNCTION public.k_purge_boxes(text,uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.k_purge_boxes(text,uuid[]) TO anon, authenticated, service_role;
