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