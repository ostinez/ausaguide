-- Recreate prevent_profile_role_change trigger so it only blocks role changes
-- when OLD.role is already 'host' or 'admin' and the caller is not an admin.

DROP TRIGGER IF EXISTS prevent_profile_role_change_trigger ON public.profiles;
DROP TRIGGER IF EXISTS prevent_role_change ON public.profiles;

CREATE OR REPLACE FUNCTION public.prevent_profile_role_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role TEXT;
BEGIN
  -- Permit no-op updates where role didn't actually change
  IF OLD.role IS NOT DISTINCT FROM NEW.role THEN
    RETURN NEW;
  END IF;

  -- Service role execution (auth.uid() is null) always permitted
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  -- Check caller role; admins can always update roles
  SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();
  IF caller_role = 'admin' THEN
    RETURN NEW;
  END IF;

  -- Only block non-admin role changes if current role is already 'host' or 'admin'
  IF OLD.role IN ('host', 'admin') THEN
    RAISE EXCEPTION 'User role cannot be changed once set without administrative authorization.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER prevent_profile_role_change_trigger
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.prevent_profile_role_change();
