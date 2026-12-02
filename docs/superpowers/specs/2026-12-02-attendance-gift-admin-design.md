# Attendance-gated Phase 2, free-sample claims, and admin panel — design

Date: 2026-12-02 · Status: approved

## Intent

Wild Hai Bro runs a campus tour across Kolkata colleges, each on its own day. Today any
registered student can open the story-submission page straight from their pass, every pass
shows the same hardcoded date, and there is no admin tooling. The goal is a two-phase flow
that only rewards students who physically turned up, plus an admin panel that runs event day.

**Flow**

1. **Phase 1 — Register & attend.** Student registers (must pick a listed college), receives a
   pass with a QR code and their college's event date/venue. On event day, staff scan the QR in
   the admin scanner → attendance is recorded.
2. **Phase 2 — Story & pick (unlocks only after check-in).** Student uploads story
   screenshots, then picks the Wild Stone variant they liked best, sees a celebratory
   "you've earned a free sample" animation, and receives a unique claim ID + gift QR.
3. **Gift redemption.** At the sample counter, staff scan the gift QR in the scanner's Gift
   mode. The claim is marked redeemed atomically; a second scan is rejected with who/when.

## Goals

- Phase 2 is impossible to reach (UI **and** API) until the participant is checked in.
- Each college's date, times and venue are set by admins; passes, emails, forms and the
  tour-dates section all read them live.
- One free sample per participant, enforced server-side; claim IDs are unique and single-use.
- A complete admin panel: dashboard, students table with filters/search/export, colleges
  editor, camera scanner (Attendance + Gift modes) with manual code entry fallback.

## Non-goals

- Per-staff accounts / roles (decided: shared admin password, option 1).
- Native app; everything runs in the mobile browser.
- Inventory tracking of sample stock per variant (counts are shown, not enforced).

## Anti-goals (failure even if it "works")

- A student reaching Phase 2 by opening their own pass link before being scanned.
- A gift being claimed twice, including two staff scanning the same code simultaneously.
- Admin pages or admin APIs reachable without the password; PII leaked to public endpoints.
- Scanner that is slow or fiddly at a crowded gate (must work one-handed on a phone).

## Constraints

- Existing stack: Next.js 15 App Router, React 19, Tailwind v4, Supabase (server-only secret
  key, RLS on with no anon policies), Resend email, deployed on Vercel.
- Existing participants table and `pass_token` URLs must keep working (passes already emailed).
- The existing pass QR encodes `https://…/s/{token}`; already-issued passes can't change, so
  the scanner must accept that URL format (extract the token) as well as a bare token/pass code.

## Approaches considered

1. **All inside the current app, shared admin password** — `/admin` routes, password in env,
   staff name stored in a cookie and logged on every action. Lowest setup. **Chosen.**
2. Same, with Supabase Auth per-staff logins — stronger accountability, but every volunteer at
   every college needs an account. Rejected for setup overhead.
3. Separate admin app — duplicated data layer and deploys, no benefit. Rejected.

Gift redemption options: (a) separate claim ID + gift QR scanned once at the counter
(**chosen**, matches "unique id"); (b) re-scan the pass QR in gift mode (simpler, but no
distinct claim ID).

## Design

### Data model (new migration `supabase/migrations/002_phases_admin.sql`)

- **`colleges`** (new): `id text pk` (slug, e.g. `jad-univ`), `name`, `city`, `venue`,
  `starts_at timestamptz`, `ends_at timestamptz`, `phase2_grace_minutes int default 60`,
  `is_active bool default true`,
  `sort_order int`, `created_at`, `updated_at`. Seeded with the 10 colleges currently in
  `config/event.ts`.
- **`participants`** (alter): add `checked_in_at timestamptz null`, `checked_in_by text null`.
  `college_id` becomes a FK to `colleges(id)` (existing rows already use these slugs).
  `college_other` kept for legacy rows but no longer written.
- **`submissions`** (existing): unchanged shape; `status` values `pending | approved | rejected`.
  Unique index on `participant_id` (one submission each).
- **`gift_claims`** (new): `id uuid pk`, `participant_id uuid unique fk` (one per person),
  `claim_code text unique` (format `GIFT-XXXXXX`, 6 chars from an unambiguous alphabet,
  generated server-side with crypto), `variant text`, `created_at`, `redeemed_at null`,
  `redeemed_by text null`, `voided_at null`, `void_reason null`.
- **`admin_events`** (new, audit log): `id`, `action` (`check_in`, `undo_check_in`,
  `redeem_gift`, `void_gift`, `college_update`, `submission_status`), `participant_id null`,
  `actor` (staff name), `detail jsonb`, `created_at`.
- Redemption is a single conditional update:
  `update gift_claims set redeemed_at=now(), redeemed_by=$actor where claim_code=$code and
  redeemed_at is null and voided_at is null returning *` — zero rows ⇒ already redeemed/void,
  which makes double-claims impossible even under concurrent scans. Check-in uses the same
  pattern (`where checked_in_at is null`) so a re-scan reports "already checked in at …".
- RLS stays on with no anon policies; all access via server routes with the secret key.

### Colleges in the database

- `lib/colleges.ts`: server helpers `getColleges()` / `getCollege(id)` with short
  revalidation (`revalidateTag('colleges')` after admin edits).
- `config/event.ts` keeps product catalog/feature flags; `kolkataColleges` is removed and its
  8 call sites switch to DB data — server pages fetch and pass colleges as props into the
  client forms (all three form variants), `TourDates`, pass page, and `lib/email.ts`.
- Registration: "Other Campus / Guest" removed; schema requires `collegeId` to be an existing
  active college (validated server-side against the DB).
- Pass page and email show the college's real date/time/venue (fixes the hardcoded
  "Fri, 15 Jan"), formatted in Asia/Kolkata.

### Student-facing phases

**Phase 2 window (decided by user):** Phase 2 (story upload and variant pick / claim issuance)
closes at the college's `ends_at + phase2_grace_minutes` (admin-editable per college). After
that, `/s/[token]` shows "Phase 2 closed" (unless the student already holds a claim, which
stays visible), and `/api/submit` and `/api/claim` return 403. Redemption of an
already-issued claim is not time-limited — staff at the counter decide.

- **Pass page `/pass/[token]`**: shows a phase tracker. Before check-in: "Phase 1 — show this
  QR at the gate on {date}". After check-in: "Phase 1 complete ✓" and a prominent
  "Start Phase 2" button.
- **New pass QR payload**: `https://…/pass/{token}` (the pass itself, harmless if a student
  scans it). The scanner also accepts the legacy `/s/{token}` URL, the bare token, and the
  `WILD-XXXX` pass code typed manually.
- **`/s/[token]` (Phase 2)** — server-checks `checked_in_at`:
  - not checked in → locked screen ("Phase 2 unlocks once you're scanned in at {college} on
    {date}") with a link back to the pass; no form rendered.
  - checked in, no submission → Step 1: story upload (existing uploader, fragrance picker
    removed from this step).
  - submission exists, no claim → Step 2: "Pick the variant you liked best" (5 product cards).
    Choosing calls `POST /api/claim` → creates `gift_claims` row → client plays the reward
    animation (framer-motion: card flip / burst / stamp "FREE SAMPLE UNLOCKED") → reveals claim
    code + gift QR.
  - claim exists → shows the claim card directly (code, QR, variant, status: "Ready to collect"
    / "Collected at 3:42 PM" / "Voided — see staff").
  - submission `rejected` → message to re-upload (rejection deletes the submission and voids
    any unredeemed claim, so the student re-enters at Step 1).
- **API gating**: `POST /api/submit` and `POST /api/claim` both return 403 unless the
  participant is checked in; `/api/claim` also requires an existing non-rejected submission
  and is idempotent (returns the existing claim if one exists). Gift QR payload is
  `WHB-GIFT:{claim_code}` (not a URL, so scanning it with a normal camera does nothing useful).
- `/s/[token]/done` is folded into the Phase 2 page states (the route redirects to `/s/[token]`).

### Admin panel (`/admin`)

**Auth**: `/admin/login` form → checks `ADMIN_PASSWORD` env (constant-time compare) and asks
for "Your name" → sets an httpOnly, secure, SameSite=Strict cookie containing an HMAC-signed
`{name, exp}` (secret `ADMIN_SESSION_SECRET`, 12-hour expiry). Middleware protects
`/admin/**` (except login) and every `/api/admin/**` route re-verifies the cookie. Login is
rate-limited. Logout clears the cookie.

**Pages** (mobile-first for scanner, desktop-friendly for tables; reuses brand styling):

1. **Dashboard `/admin`** — per-college cards for today/upcoming: registered, checked in,
   stories submitted, claims issued, gifts redeemed; overall totals; variant-preference
   breakdown; quick links to Scanner.
2. **Scanner `/admin/scan`** — mode toggle **Attendance | Gift**, optional "college lock"
   select (warns if a scanned student belongs to a different college — still allowed with a
   tap, since dates can shift). Full-screen camera via `@yudiel/react-qr-scanner`, continuous
   scanning with a 2s cooldown per code. Result sheet is big and colour-coded:
   - green "Checked in — {name}, {college}" / green "Give 1× {variant} sample";
   - amber "Already checked in at {time} by {staff}" / red "Already collected at {time} by
     {staff}" / red "Not found" / red "Voided";
   - plus vibration + beep. Manual entry box for pass code / claim code when the camera fails.
   Recent scans list (last 10) with an Undo for check-ins.
3. **Students `/admin/students`** — server-paginated table (50/page): name, email, phone,
   college, year, Instagram, registered at, phase status, checked-in time, story status,
   variant picked, claim code, gift status. **Filters**: college, status (registered /
   checked-in / story submitted / claimed / redeemed), variant, date range; **search** by name,
   email, phone, pass code, claim code. **Actions** per row: open detail drawer, manual
   check-in / undo, view story screenshots (signed URLs), approve/reject story, void claim,
   resend pass email. **Export CSV** of the current filter.
4. **Colleges `/admin/colleges`** — list + add/edit form: name, city, venue, date, start/end
   time (IST), Phase 2 grace period (minutes), active toggle, sort order. Editing a date immediately changes every pass for
   that college. Deleting is blocked if participants exist (deactivate instead).
5. **Activity `/admin/activity`** — the `admin_events` log, filterable by action/staff.

**Admin APIs** (`/api/admin/*`, all cookie-verified): `checkin` (POST, undo via DELETE),
`redeem` (POST), `claims/[id]/void`, `participants` (GET list w/ filters, CSV variant),
`participants/[id]` (GET detail incl. signed screenshot URLs), `submissions/[id]` (PATCH
status), `colleges` (GET/POST), `colleges/[id]` (PATCH), `resend-pass`, `stats`.

### Environment

New env vars: `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET` (added to `.env.example` with
placeholders). The migration SQL must be run in Supabase before deploy.

## Decisions recorded as builder's calls

- Claim code format `GIFT-XXXXXX`; gift QR payload `WHB-GIFT:{code}`.
- Story submission needs no approval before picking a variant; admins can reject afterwards,
  which voids an unredeemed claim.
- College mismatch at scanner = warning, not a block.
- Scanner library: `@yudiel/react-qr-scanner` (maintained, React 19 compatible).
- Already-registered students who chose "Other" (legacy rows) appear in the admin table under
  "Unassigned"; admins can assign them a college from the detail drawer.

## Verification

- `next build` and lint pass.
- Manual run against the Supabase project: register → pass shows correct college date →
  `/s/{token}` locked → admin login → scan/manual check-in → Phase 2 unlocks → upload →
  pick variant → animation + claim code → gift scan redeems → second scan rejected →
  filters/CSV/college edit reflected on pass.
