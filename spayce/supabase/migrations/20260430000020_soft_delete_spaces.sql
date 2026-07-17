-- Soft delete spaces by introducing a deleted status and preserving audit history.
-- This migration updates the status constraint and adds a trigger for soft-delete notifications.

ALTER TABLE public.spaces
  DROP CONSTRAINT IF EXISTS spaces_status_check,
  ADD CONSTRAINT spaces_status_check CHECK (status IN ('draft', 'active', 'closed', 'deleted'));

CREATE OR REPLACE FUNCTION public.handle_space_soft_deleted_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NEW.status = 'deleted' AND OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.notifications (user_id, kind, title, body, data)
    SELECT
      sender_user_id,
      'space_deleted',
      'Space Cancelled',
      'The traveller cancelled their space to ' || COALESCE(NEW.to_city, 'the destination') || '. Your enquiry has been closed.',
      jsonb_build_object('space_id', NEW.id)
    FROM public.requests
    WHERE space_id = NEW.id AND status IN ('open', 'accepted');

    UPDATE public.requests
    SET status = 'cancelled', updated_at = now()
    WHERE space_id = NEW.id AND status IN ('open', 'accepted');
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_space_soft_deleted_notification ON public.spaces;
CREATE TRIGGER trigger_space_soft_deleted_notification
  AFTER UPDATE ON public.spaces
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'deleted')
  EXECUTE FUNCTION public.handle_space_soft_deleted_notification();
