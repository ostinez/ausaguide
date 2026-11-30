-- Performance indexes for high-traffic queries on bookings and tours
CREATE INDEX IF NOT EXISTS idx_bookings_guest_id
  ON public.bookings(guest_id);

CREATE INDEX IF NOT EXISTS idx_bookings_host_id
  ON public.bookings(host_id);

CREATE INDEX IF NOT EXISTS idx_bookings_tour_id_date
  ON public.bookings(tour_id, booking_date);

CREATE INDEX IF NOT EXISTS idx_tours_host_id
  ON public.tours(host_id);

CREATE INDEX IF NOT EXISTS idx_tours_published
  ON public.tours(is_published, created_at DESC);
