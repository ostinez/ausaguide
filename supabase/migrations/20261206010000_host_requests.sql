-- Create host_requests table for Traveler -> Host upgrade requests
CREATE TABLE IF NOT EXISTS public.host_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.host_requests ENABLE ROW LEVEL SECURITY;

-- Users can insert their own host requests
DROP POLICY IF EXISTS "Users can insert own host requests" ON public.host_requests;
CREATE POLICY "Users can insert own host requests"
  ON public.host_requests
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can view their own host requests
DROP POLICY IF EXISTS "Users can view own host requests" ON public.host_requests;
CREATE POLICY "Users can view own host requests"
  ON public.host_requests
  FOR SELECT
  USING (auth.uid() = user_id);

-- Admins can view and update all host requests
DROP POLICY IF EXISTS "Admins can manage host requests" ON public.host_requests;
CREATE POLICY "Admins can manage host requests"
  ON public.host_requests
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );
