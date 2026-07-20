-- Enable pg_cron extension if not already enabled (Requires Supabase Pro/Project Admin access)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Create the function that will close expired spaces
CREATE OR REPLACE FUNCTION public.close_expired_spaces()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Update all active spaces where the travel_date is today or in the past
  UPDATE public.spaces
  SET status = 'closed'
  WHERE status = 'active' 
    AND travel_date <= CURRENT_DATE;
END;
$$;

-- Schedule the cron job to run every day at midnight (UTC)
SELECT cron.schedule(
  'close-expired-spaces-daily', -- Job name
  '0 0 * * *',                  -- Every day at 00:00 (Midnight)
  'SELECT public.close_expired_spaces();'
);
