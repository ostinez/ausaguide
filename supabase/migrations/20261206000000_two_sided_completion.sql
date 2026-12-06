-- ============================================================================
-- Two-Sided Tour Completion Confirmation
-- ============================================================================
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS host_confirmed_completion BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS traveler_confirmed_completion BOOLEAN DEFAULT false;
