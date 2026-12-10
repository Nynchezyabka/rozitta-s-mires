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