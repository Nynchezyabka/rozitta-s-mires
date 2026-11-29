ALTER TABLE public.households ADD COLUMN IF NOT EXISTS address text;
CREATE OR REPLACE FUNCTION public.k_address(_token text) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT address FROM households WHERE id = k_hid(_token);
$$;
CREATE OR REPLACE FUNCTION public.k_set_address(_token text, _address text) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE households SET address = nullif(left(trim(_address),200),'') WHERE id = k_hid(_token);
$$;
REVOKE ALL ON FUNCTION public.k_address(text), public.k_set_address(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.k_address(text), public.k_set_address(text,text) TO anon, authenticated, service_role;