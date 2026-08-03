-- Create functions and triggers to automate notifications

-- 1. Notify Traveller when a Sender sends a new enquiry request
CREATE OR REPLACE FUNCTION public.handle_new_request_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_traveller_id uuid;
  v_space_title text;
  v_from_city text;
  v_to_city text;
  v_sender_name text;
BEGIN
  -- Get traveller (space owner) and route info
  SELECT created_by, title, from_city, to_city 
  INTO v_traveller_id, v_space_title, v_from_city, v_to_city
  FROM public.spaces
  WHERE id = NEW.space_id;

  -- Get sender name
  SELECT display_name INTO v_sender_name
  FROM public.profiles
  WHERE id = NEW.sender_user_id;

  IF v_traveller_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, kind, title, body, data)
    VALUES (
      v_traveller_id,
      'request_received',
      'New Enquiry Received',
      COALESCE(v_sender_name, 'Someone') || ' sent an enquiry for your space to ' || COALESCE(v_to_city, 'their destination') || '.',
      jsonb_build_object('request_id', NEW.id, 'space_id', NEW.space_id)
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_new_request_notification ON public.requests;
CREATE TRIGGER trigger_new_request_notification
  AFTER INSERT ON public.requests
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_request_notification();


-- 2. Notify Sender when Traveller accepts or rejects their request
CREATE OR REPLACE FUNCTION public.handle_request_update_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_space_title text;
  v_to_city text;
BEGIN
  -- Only trigger if status changed to accepted or rejected
  IF NEW.status <> OLD.status AND NEW.status IN ('accepted', 'rejected') THEN
    SELECT title, to_city INTO v_space_title, v_to_city
    FROM public.spaces
    WHERE id = NEW.space_id;

    INSERT INTO public.notifications (user_id, kind, title, body, data)
    VALUES (
      NEW.sender_user_id,
      'request_' || NEW.status,
      'Enquiry ' || initcap(NEW.status),
      'Your enquiry for the space to ' || COALESCE(v_to_city, 'the destination') || ' was ' || NEW.status || ' by the traveller.',
      jsonb_build_object('request_id', NEW.id, 'space_id', NEW.space_id)
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_request_update_notification ON public.requests;
CREATE TRIGGER trigger_request_update_notification
  AFTER UPDATE ON public.requests
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_request_update_notification();


-- 3. Notify all relevant Senders if the Traveller deletes the space
CREATE OR REPLACE FUNCTION public.handle_space_deleted_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Insert a notification for every sender who had an 'open' or 'accepted' request on this space
  INSERT INTO public.notifications (user_id, kind, title, body, data)
  SELECT 
    sender_user_id,
    'space_deleted',
    'Space Cancelled',
    'The traveller cancelled their space to ' || COALESCE(OLD.to_city, 'the destination') || '. Your enquiry has been closed.',
    jsonb_build_object('space_id', OLD.id)
  FROM public.requests
  WHERE space_id = OLD.id AND status IN ('open', 'accepted');

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trigger_space_deleted_notification ON public.spaces;
CREATE TRIGGER trigger_space_deleted_notification
  BEFORE DELETE ON public.spaces
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_space_deleted_notification();
