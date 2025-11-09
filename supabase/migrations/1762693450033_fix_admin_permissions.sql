/*
# [Admin Role & Permissions Fix]
This script corrects and establishes the administrative role system.

## Query Description:
This migration fixes a previous script error and correctly sets up an `admins` table, a helper function `is_admin()`, and updates Row Level Security (RLS) policies. It ensures the `is_admin()` function is created *before* any security policies attempt to use it, resolving the "function does not exist" error. This script grants full management permissions to administrators while securing the database for regular users.

## Metadata:
- Schema-Category: "Structural"
- Impact-Level: "Medium"
- Requires-Backup: false
- Reversible: true

## Structure Details:
- **New Table:** `public.admins`
- **New Function:** `public.is_admin()`
- **Policy Updates:** `admins`, `images`, `categories`, `suggestions`

## Security Implications:
- RLS Status: Enabled/Modified
- Policy Changes: Yes. This script is crucial for securing write access. It restricts modification rights to users designated as admins.

## Performance Impact:
- Estimated Impact: Low.
*/

-- Step 1: Create the helper function to check for admin status first.
-- This resolves the dependency issue from the previous script.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  -- Check if the current user's ID is in the admins table
  -- SECURITY DEFINER allows this function to bypass RLS on the admins table itself,
  -- preventing a circular dependency loop.
  RETURN EXISTS (
    SELECT 1 FROM public.admins WHERE user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- Step 2: Create the table to store administrator user IDs.
CREATE TABLE IF NOT EXISTS public.admins (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);


-- Step 3: Enable RLS and define policies for the `admins` table.
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to ensure a clean state.
DROP POLICY IF EXISTS "Allow admins full access to admins table" ON public.admins;

-- Admins can manage the list of other admins.
CREATE POLICY "Allow admins full access to admins table"
  ON public.admins FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());


-- Step 4: Update RLS Policies for the `images` table.
ALTER TABLE public.images ENABLE ROW LEVEL SECURITY;
-- Drop old policies to ensure a clean state
DROP POLICY IF EXISTS "Allow public read access to images" ON public.images;
DROP POLICY IF EXISTS "Allow admin write access to images" ON public.images;
DROP POLICY IF EXISTS "Allow admin full access to images" ON public.images;

-- Policy 1: Allow public read-only access to all images.
CREATE POLICY "Allow public read access to images"
  ON public.images FOR SELECT
  USING (true);

-- Policy 2: Allow admins to insert, update, and delete images.
CREATE POLICY "Allow admin write access to images"
  ON public.images FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());


-- Step 5: Update RLS Policies for the `categories` table.
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read access to categories" ON public.categories;
DROP POLICY IF EXISTS "Allow admin write access to categories" ON public.categories;
DROP POLICY IF EXISTS "Allow admin full access to categories" ON public.categories;

-- Policy 1: Allow public read-only access to all categories.
CREATE POLICY "Allow public read access to categories"
  ON public.categories FOR SELECT
  USING (true);

-- Policy 2: Allow admins to insert, update, and delete categories.
CREATE POLICY "Allow admin write access to categories"
  ON public.categories FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());


-- Step 6: Update RLS Policies for the `suggestions` table.
ALTER TABLE public.suggestions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow users to insert their own suggestions" ON public.suggestions;
DROP POLICY IF EXISTS "Allow selective read access on suggestions" ON public.suggestions;
DROP POLICY IF EXISTS "Allow admins to delete suggestions" ON public.suggestions;

CREATE POLICY "Allow users to insert their own suggestions"
  ON public.suggestions FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' AND user_id = auth.uid());

CREATE POLICY "Allow selective read access on suggestions"
  ON public.suggestions FOR SELECT
  USING (public.is_admin() OR user_id = auth.uid());

CREATE POLICY "Allow admins to delete suggestions"
  ON public.suggestions FOR DELETE
  USING (public.is_admin());
