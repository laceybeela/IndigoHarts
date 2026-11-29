-- Add same-day turnover flag to cleaning_jobs
ALTER TABLE public.cleaning_jobs
  ADD COLUMN IF NOT EXISTS is_same_day_turnover boolean NOT NULL DEFAULT false;
