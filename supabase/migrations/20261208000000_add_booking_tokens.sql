-- Migration: Add booking_tokens table for multi-guest live tour joining ("WiFi Tokens")

CREATE TABLE IF NOT EXISTS public.booking_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  token_code TEXT NOT NULL UNIQUE,
  is_used BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_booking_tokens_booking_id
  ON public.booking_tokens(booking_id);

CREATE INDEX IF NOT EXISTS idx_booking_tokens_token_code
  ON public.booking_tokens(token_code);

ALTER TABLE public.booking_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Booking tokens viewable by guest or host" ON public.booking_tokens;
CREATE POLICY "Booking tokens viewable by guest or host"
  ON public.booking_tokens FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.bookings b
      WHERE b.id = booking_tokens.booking_id
        AND (b.guest_id = auth.uid() OR b.host_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users can insert tokens for own bookings" ON public.booking_tokens;
CREATE POLICY "Users can insert tokens for own bookings"
  ON public.booking_tokens FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.bookings b
      WHERE b.id = booking_tokens.booking_id
        AND (b.guest_id = auth.uid() OR b.guest_id IS NULL)
    )
  );
