# wildhaibro

## Setup for the attendance / gift / admin release

1. In the Supabase SQL Editor run `supabase/schema.sql` (if new) then `supabase/migrations/002_phases_admin.sql`, `003_unique_phone.sql` and `004_submission_variant_nullable.sql`. Re-running is safe.
2. Set env vars (see `.env.example`): `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` (32+ random chars, e.g. `openssl rand -hex 32`).
3. Staff sign in at `/admin/login` with the shared password and their own name.

- `/admin/colleges`: set each college date, time, venue and Phase 2 grace period.
- `/admin/scan`: Attendance mode (pass QR or WILD- code) and Gift counter mode (gift QR or GIFT- code).
- `/admin/students`: filters, search, CSV export, story review, manual check-in, void codes.

Tests: `npm test`.
