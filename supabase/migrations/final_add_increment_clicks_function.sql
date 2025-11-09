/*
  # [Function] increment_clicks
  [Creates or replaces a PostgreSQL function to safely increment the click count of an image. This version fixes a security warning.]

  ## Query Description: [This operation creates a function named `increment_clicks` that takes an image ID as input and increases its `clicks` count by one. It uses `SECURITY DEFINER` to bypass row-level security, allowing any user to increment the counter without needing direct update permissions on the table. This version also explicitly sets the `search_path`, which resolves the "Function Search Path Mutable" security advisory.]
  
  ## Metadata:
  - Schema-Category: ["Structural", "Security"]
  - Impact-Level: ["Low"]
  - Requires-Backup: [false]
  - Reversible: [true]
  
  ## Structure Details:
  - Function: `increment_clicks(image_id_to_update UUID)`
  
  ## Security Implications:
  - RLS Status: [Bypassed by `SECURITY DEFINER` for this specific function]
  - Policy Changes: [No]
  - Auth Requirements: [Can be called by any role granted `EXECUTE` permission.]
  
  ## Performance Impact:
  - Indexes: [No change]
  - Triggers: [No change]
  - Estimated Impact: [Low. Very fast operation.]
*/

CREATE OR REPLACE FUNCTION public.increment_clicks(image_id_to_update uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- We explicitly reference the public schema to be safe
  UPDATE public.images
  SET clicks = clicks + 1
  WHERE id = image_id_to_update;
END;
$$;

-- Reset the search_path for the function to address the security warning.
-- This ensures the function does not use a search path from the calling user.
ALTER FUNCTION public.increment_clicks(uuid) SET search_path = public;

-- Grant execution rights to all roles, including anonymous users.
GRANT EXECUTE ON FUNCTION public.increment_clicks(uuid) TO public;
