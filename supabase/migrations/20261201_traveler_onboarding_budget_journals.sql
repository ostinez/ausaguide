-- 1. Add Traveler Onboarding & Preferences columns to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS travel_interests TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS best_travel_days TEXT,
  ADD COLUMN IF NOT EXISTS traveler_onboarding_completed BOOLEAN NOT NULL DEFAULT false;

-- 2. Create budget_reviews table
CREATE TABLE IF NOT EXISTS public.budget_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tour_id UUID NOT NULL REFERENCES public.tours(id) ON DELETE CASCADE,
  traveler_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  total_spent INTEGER NOT NULL DEFAULT 0,
  transport_cost INTEGER NOT NULL DEFAULT 0,
  food_cost INTEGER NOT NULL DEFAULT 0,
  activities_cost INTEGER NOT NULL DEFAULT 0,
  budget_type TEXT NOT NULL DEFAULT 'Moderate',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.budget_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view budget reviews"
  ON public.budget_reviews FOR SELECT
  USING (true);

CREATE POLICY "Travelers can insert own budget reviews"
  ON public.budget_reviews FOR INSERT
  WITH CHECK (auth.uid() = traveler_id);

-- 3. Create journals table
CREATE TABLE IF NOT EXISTS public.journals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  cover_image TEXT,
  chapters JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_public BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.journals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public journals are viewable by everyone"
  ON public.journals FOR SELECT
  USING (is_public = true OR auth.uid() = user_id);

CREATE POLICY "Users can manage their own journals"
  ON public.journals FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
