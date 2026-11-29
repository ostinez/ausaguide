-- Add archived_at column to conversations for 1-week post-completion chat archival
ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;
