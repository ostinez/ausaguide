-- Add host_status and tra_license_number to profiles for 3-tier trust architecture
-- ('none' = Traveler, 'local_host' = Unverified Supply / Virtual Only, 'certified_guide' = Verified Supply)

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS host_status TEXT NOT NULL DEFAULT 'none'
    CHECK (host_status IN ('none', 'local_host', 'certified_guide'));

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS tra_license_number TEXT;

-- Backfill existing verified guides and hosts safely
UPDATE public.profiles
SET host_status = 'certified_guide'
WHERE verified_guide = true
  AND host_status = 'none';

UPDATE public.profiles
SET host_status = 'local_host'
WHERE role = 'host'
  AND host_status = 'none';
