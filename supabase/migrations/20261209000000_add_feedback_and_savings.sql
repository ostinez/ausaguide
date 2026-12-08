-- ============================================================================
-- Post-Tour Feedback & Savings Tracking
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.booking_savings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  flights_saved integer NOT NULL DEFAULT 0,
  hotels_saved integer NOT NULL DEFAULT 0,
  scams_saved integer NOT NULL DEFAULT 0,
  fines_saved integer NOT NULL DEFAULT 0,
  time_saved_days integer NOT NULL DEFAULT 0,
  total_saved integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (booking_id, user_id)
);

ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS feedback_submitted boolean NOT NULL DEFAULT false;

ALTER TABLE public.booking_savings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own booking savings" ON public.booking_savings;
CREATE POLICY "Users can view their own booking savings"
  ON public.booking_savings FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own booking savings" ON public.booking_savings;
CREATE POLICY "Users can insert their own booking savings"
  ON public.booking_savings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);
