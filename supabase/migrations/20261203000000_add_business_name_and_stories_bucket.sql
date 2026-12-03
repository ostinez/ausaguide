-- ============================================================================
-- 1. Add business_name column to public.profiles (for Host Settings)
-- ============================================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS business_name text;

-- ============================================================================
-- 2. Storage bucket: stories (24-Hour Community Feed Stories)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('stories', 'stories', true, 10485760, ARRAY['image/jpeg','image/png','image/webp','image/gif','image/heic'])
ON CONFLICT (id) DO UPDATE
  SET public             = EXCLUDED.public,
      file_size_limit    = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can view stories"                    ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload stories"     ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own stories"         ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own stories"         ON storage.objects;

CREATE POLICY "Public can view stories"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'stories');

CREATE POLICY "Authenticated users can upload stories"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'stories'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can update their own stories"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'stories'
  AND (owner = auth.uid() OR (storage.foldername(name))[1] = auth.uid()::text)
)
WITH CHECK (
  bucket_id = 'stories'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can delete their own stories"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'stories'
  AND (owner = auth.uid() OR (storage.foldername(name))[1] = auth.uid()::text)
);
