-- Database performance indexes for frequently queried columns

CREATE INDEX IF NOT EXISTS idx_bookings_status
  ON public.bookings(status);

CREATE INDEX IF NOT EXISTS idx_bookings_booking_date
  ON public.bookings(booking_date);

CREATE INDEX IF NOT EXISTS idx_bookings_guest_id
  ON public.bookings(guest_id);

CREATE INDEX IF NOT EXISTS idx_bookings_host_id
  ON public.bookings(host_id);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_id
  ON public.messages(conversation_id);

CREATE INDEX IF NOT EXISTS idx_posts_created_at
  ON public.posts(created_at DESC);
