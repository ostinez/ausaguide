-- Add onboarding_step column to profiles for DB-persisted onboarding wizard progress
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS onboarding_step INTEGER DEFAULT 0;
