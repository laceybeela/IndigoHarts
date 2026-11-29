-- Add 'declined' to job_status enum
ALTER TYPE public.job_status ADD VALUE IF NOT EXISTS 'declined';

-- Add decline-related columns to cleaning_jobs
ALTER TABLE public.cleaning_jobs
  ADD COLUMN IF NOT EXISTS declined_at timestamptz,
  ADD COLUMN IF NOT EXISTS declined_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS decline_reason text;
