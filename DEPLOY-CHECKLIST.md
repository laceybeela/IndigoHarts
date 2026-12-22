# Deploy Checklist: Remove Guests/Stays/SMS + Manual Turnover Toggle

## Pre-Deploy

- [ ] Revert mobile `.env` back to production values:
  ```
  EXPO_PUBLIC_SUPABASE_URL=https://uheumjbbdsqqyhcuuemq.supabase.co
  EXPO_PUBLIC_SUPABASE_ANON_KEY=<production anon key>
  ```
- [ ] Stop local Supabase: `supabase stop`
- [ ] Commit all changes to `main` branch

## 1. Database Migration (Supabase)

Apply migration `20250101000023_add_turnover_times.sql` to the production database.

1. Go to [Supabase Dashboard](https://supabase.com/dashboard) > your project > SQL Editor
2. Run the following SQL:
   ```sql
   ALTER TABLE cleaning_jobs
     ADD COLUMN IF NOT EXISTS checkout_time time,
     ADD COLUMN IF NOT EXISTS checkin_time time;
   ```
3. Verify the columns exist:
   ```sql
   SELECT column_name, data_type
   FROM information_schema.columns
   WHERE table_name = 'cleaning_jobs'
     AND column_name IN ('checkout_time', 'checkin_time');
   ```
   You should see both columns with type `time without time zone`.

## 2. Deploy Web Admin (Vercel)

The web app auto-deploys when you push to `main` on GitHub.

1. Push to `main`:
   ```bash
   git push origin main
   ```
2. Monitor the deploy at [Vercel Dashboard](https://vercel.com)
3. Once deployed, verify at your production URL:
   - [ ] Sidebar: Guests, Stays, SMS links are gone
   - [ ] Dashboard: 3 stat cards (no Upcoming Stays), single Recent Jobs section
   - [ ] Jobs > New Job: no Stay dropdown, turnover toggle + time fields work
   - [ ] Jobs > Edit: turnover toggle + time fields populate from existing data
   - [ ] Job detail: no Guest row, turnover badge + times display correctly
   - [ ] Jobs list: no Guest column, pagination controls at bottom (if >25 jobs)

## 3. Deploy Mobile App (EAS Build)

The mobile app requires an EAS build since it uses a development build (not Expo Go).

1. Make sure EAS secrets are set for production Supabase:
   ```bash
   eas secret:list
   ```
   Verify `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are set. If not:
   ```bash
   eas secret:create --name EXPO_PUBLIC_SUPABASE_URL --value "https://uheumjbbdsqqyhcuuemq.supabase.co" --scope project
   eas secret:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "<production anon key>" --scope project
   ```

2. Build for iOS (TestFlight):
   ```bash
   cd apps/mobile
   eas build --platform ios --profile production
   ```

3. Build for Android (when Google Play is set up):
   ```bash
   cd apps/mobile
   eas build --platform android --profile production
   ```

4. Submit to TestFlight:
   ```bash
   eas submit --platform ios
   ```

5. After install, verify on a real device:
   - [ ] Job list: no guest info, turnover badges visible
   - [ ] Job detail: no guest row, turnover badge shows checkout/checkin times
   - [ ] Accept/start/complete job flow still works

## Rollback Plan

### Web
Revert the commit on `main` and push — Vercel will auto-redeploy.

### Database
The migration only adds nullable columns, so no rollback is needed. If required:
```sql
ALTER TABLE cleaning_jobs
  DROP COLUMN IF EXISTS checkout_time,
  DROP COLUMN IF EXISTS checkin_time;
```

### Mobile
The previous build on TestFlight remains available. Users can reinstall the prior version if needed.

## What Changed (Summary)

| Area | Change |
|------|--------|
| Database | Added `checkout_time` and `checkin_time` columns to `cleaning_jobs` |
| Sidebar | Removed Guests, Stays, SMS nav links |
| Dashboard | Removed Upcoming Stays stat card and section |
| Job forms | Removed Stay dropdown; added Same-Day Turnover toggle + checkout/checkin time fields |
| Job detail | Removed Guest row; added turnover badge with times |
| Jobs list | Removed Guest column; added pagination (25 per page) |
| DataTable | Added pagination controls (all tables) |
| Mobile job views | Removed guest info; enhanced turnover badge with times |
| Service layer | Removed auto stay-based turnover detection; uses manual toggle |

## What Was Kept (for future VRBO/Airbnb integration)

- Route files: `guests/`, `stays/`, `sms/` pages
- Hooks: `use-stays.ts`, `use-guests.ts`, `use-sms.ts`
- Database: `stay_id` column on `cleaning_jobs`, all guest/stay/SMS tables
