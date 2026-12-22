-- Add checkout_time and checkin_time to cleaning_jobs for manual same-day turnover tracking
ALTER TABLE cleaning_jobs
  ADD COLUMN IF NOT EXISTS checkout_time time,
  ADD COLUMN IF NOT EXISTS checkin_time time;
