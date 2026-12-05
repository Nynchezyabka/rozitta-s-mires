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