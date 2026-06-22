-- Phase 2 Target Schema Refactor
-- 1. Add typed columns to spaces table
ALTER TABLE public.spaces
ADD COLUMN from_country text,
ADD COLUMN from_city text,
ADD COLUMN from_area text,
ADD COLUMN from_postcode text,
ADD COLUMN to_country text,
ADD COLUMN to_city text,
ADD COLUMN to_area text,
ADD COLUMN to_postcode text,
ADD COLUMN travel_date date,
ADD COLUMN landing_date date,
ADD COLUMN available_kg numeric CHECK (available_kg > 0),
ADD COLUMN specifications text;

-- 2. Add constraint for dates
ALTER TABLE public.spaces
ADD CONSTRAINT check_landing_after_travel CHECK (landing_date >= travel_date);

-- 3. Add space_id to requests table and update spaces.created_by to reference profiles
ALTER TABLE public.requests
ADD COLUMN space_id uuid REFERENCES public.spaces(id) ON DELETE CASCADE,
ADD COLUMN requested_kg numeric CHECK (requested_kg > 0);

-- Make spaces.created_by reference profiles(id) instead of just auth.users(id)
-- First drop the old constraint
ALTER TABLE public.spaces
DROP CONSTRAINT IF EXISTS spaces_created_by_fkey;

ALTER TABLE public.spaces
ADD CONSTRAINT spaces_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- 4. Add phone constraint to profiles (softly handles existing data by allowing nulls or valid E.164 formats)
ALTER TABLE public.profiles 
ADD CONSTRAINT check_phone_format CHECK (phone IS NULL OR phone ~ '^\+?[1-9]\d{1,14}$');

-- 5. Backfill existing spaces data (best effort based on title/description string hacks)
-- "title" was "City to City"
-- "description" was "XXKG. specs"
UPDATE public.spaces
SET 
    from_city = split_part(title, ' to ', 1),
    to_city = split_part(title, ' to ', 2),
    -- Extract numbers for KG, default to 1 if parsing fails
    available_kg = COALESCE(NULLIF(regexp_replace(split_part(description, 'KG.', 1), '[^0-9]', '', 'g'), ''), '1')::numeric,
    specifications = trim(both ' ' from substring(description from 'KG\.(.*)')),
    -- Set dummy dates to satisfy constraints if necessary
    travel_date = CURRENT_DATE,
    landing_date = CURRENT_DATE + interval '1 day',
    from_country = 'Unknown',
    to_country = 'Unknown'
WHERE from_city IS NULL AND title LIKE '% to %';

-- 6. Add Indexes for faster search lookups
CREATE INDEX idx_spaces_search ON public.spaces(from_city, to_city, travel_date);
CREATE INDEX idx_requests_space_id ON public.requests(space_id);

-- 7. Update RLS policies to allow searching other users' active spaces
DROP POLICY IF EXISTS "spaces_select_own" ON public.spaces;

-- Allow users to see their own spaces (any status) AND any active spaces created by others
CREATE POLICY "spaces_select_all_active_or_own"
  ON public.spaces FOR SELECT
  USING (status = 'active' OR created_by = auth.uid());
