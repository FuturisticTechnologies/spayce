-- Update requests table to support new enquiry fields and statuses

-- 1. Drop existing status check constraint
ALTER TABLE public.requests DROP CONSTRAINT IF EXISTS requests_status_check;

-- 2. Add new statuses to check constraint
ALTER TABLE public.requests ADD CONSTRAINT requests_status_check CHECK (status IN ('open', 'closed', 'cancelled', 'accepted', 'rejected'));

-- 3. Add approx_cost column
ALTER TABLE public.requests ADD COLUMN IF NOT EXISTS approx_cost numeric CHECK (approx_cost >= 0);

-- 4. Update requests.sender_user_id to reference profiles instead of auth.users
ALTER TABLE public.requests DROP CONSTRAINT IF EXISTS requests_sender_user_id_fkey;
ALTER TABLE public.requests ADD CONSTRAINT requests_sender_user_id_fkey FOREIGN KEY (sender_user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- 5. Update RLS policies so Travellers can see and update requests sent to their spaces
DROP POLICY IF EXISTS "requests_select_own_sent" ON public.requests;
DROP POLICY IF EXISTS "requests_update_own" ON public.requests;

-- Select: Sender can see their sent requests, OR Traveller can see requests attached to their created space
DROP POLICY IF EXISTS "requests_select_sender_or_space_owner" ON public.requests;
CREATE POLICY "requests_select_sender_or_space_owner"
  ON public.requests FOR SELECT
  USING (
    sender_user_id = auth.uid() OR 
    space_id IN (SELECT id FROM public.spaces WHERE created_by = auth.uid())
  );

-- Update: Sender can update their own request, OR Traveller can update requests attached to their created space (e.g. accepting/rejecting)
DROP POLICY IF EXISTS "requests_update_sender_or_space_owner" ON public.requests;
CREATE POLICY "requests_update_sender_or_space_owner"
  ON public.requests FOR UPDATE
  USING (
    sender_user_id = auth.uid() OR 
    space_id IN (SELECT id FROM public.spaces WHERE created_by = auth.uid())
  )
  WITH CHECK (
    sender_user_id = auth.uid() OR 
    space_id IN (SELECT id FROM public.spaces WHERE created_by = auth.uid())
  );

-- 6. Update profiles RLS so users can see each other's basic profile info (required for joins in search/requests)
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;

-- Allow any authenticated user to see basic profile data of others
DROP POLICY IF EXISTS "profiles_select_all_authenticated" ON public.profiles;
CREATE POLICY "profiles_select_all_authenticated"
  ON public.profiles FOR SELECT
  USING (auth.role() = 'authenticated');
