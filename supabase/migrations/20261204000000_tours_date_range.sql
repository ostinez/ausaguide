-- ============================================================================
-- Add start_date and end_date (DATE) to public.tours for Date Range support
-- ============================================================================
ALTER TABLE public.tours
  ADD COLUMN IF NOT EXISTS start_date date,
  ADD COLUMN IF NOT EXISTS end_date date;

-- Keep existing date column for backward compatibility, but ensure it is nullable
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'tours'
      AND column_name = 'date'
  ) THEN
    ALTER TABLE public.tours ALTER COLUMN date DROP NOT NULL;
  END IF;
END $$;
