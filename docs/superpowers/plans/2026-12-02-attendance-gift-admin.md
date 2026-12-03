# Attendance-gated Phase 2, Gift Claims & Admin Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Gate Phase 2 behind QR check-in, issue single-use free-sample claims after a variant pick, and give staff a password-protected admin panel (dashboard, scanner, students, colleges, activity).

**Architecture:** Colleges and all phase state live in Supabase (server-only secret key). Pure logic (QR payload parsing, code generation, phase state, admin session signing) lives in small `lib/` modules with vitest unit tests. Student pages are server components that compute phase state; admin pages call `/api/admin/*` routes verified by an HMAC-signed cookie.

**Tech Stack:** Next.js 15 App Router, React 19, Tailwind v4, Supabase JS, framer-motion, `@yudiel/react-qr-scanner`, vitest.

**Spec:** `docs/superpowers/specs/2026-12-02-attendance-gift-admin-design.md`

## Global Constraints

- Secret key never in client code; RLS stays on with no anon policies.
- Claim code `GIFT-` + 6 chars from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`; gift QR payload `WHB-GIFT:{code}`.
- New pass QR payload `${APP_URL}/pass/{token}`; scanner also accepts legacy `/s/{token}` URLs, bare `wld_…` tokens, `WILD-XXXX` pass codes.
- Phase 2 window closes at `ends_at + phase2_grace_minutes` (default 60).
- Admin cookie `whb_admin`, httpOnly, secure in prod, SameSite=Strict, 12h expiry; env `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`.
- Dates displayed in `Asia/Kolkata`.
- Check-in and redemption are conditional updates (`… is null`) so concurrent scans can't double-apply.

## Review Focus

- Two staff scanning the same gift QR at once → exactly one "Give sample", the other "Already collected" (conditional update; covered by route logic, verify manually).
- Student opens `/s/{token}` before check-in, or POSTs `/api/claim` directly → locked screen / 403 (`phase.test.ts` + route guard).
- Scanner reads a random QR (URL from elsewhere, garbage text) → "Not recognised", no crash (`scan-payload.test.ts`).
- Legacy participant with `college_id` null → Phase 2 window unknown; treat as closed for claims but listed as "Unassigned" in admin (`phase.test.ts`).
- Tampered/expired admin cookie → rejected (`admin-session.test.ts`).

---

### Task 1: Test harness + pure logic modules

**Files:**
- Create: `vitest.config.ts`, `lib/codes.ts`, `lib/scan-payload.ts`, `lib/phase.ts`, `lib/admin-session.ts`, `lib/__tests__/*.test.ts`
- Modify: `package.json` (add `vitest`, script `"test": "vitest run"`)

**Interfaces — Produces:**
- `generateClaimCode(): string`
- `parseScan(raw: string): { kind: "pass-token"; token: string } | { kind: "pass-code"; code: string } | { kind: "gift"; code: string } | { kind: "unknown" }`
- `type PhaseState = "phase1" | "story" | "pick" | "claimed" | "closed"`
- `getPhaseState(p: { checkedInAt: string|null; hasSubmission: boolean; submissionRejected: boolean; hasClaim: boolean }, college: { endsAt: string; graceMinutes: number } | null, now?: Date): PhaseState`
- `phase2ClosesAt(college): Date`
- `signSession(name: string, secret: string, now?: number): string`, `verifySession(cookie: string|undefined, secret: string, now?: number): { name: string } | null` (Web Crypto HMAC-SHA256 so it runs in middleware/edge)

- [ ] Tests: claim code matches `/^GIFT-[A-HJ-NP-Z2-9]{6}$/`; `parseScan` cases for `https://x/s/wld_abc`, `https://x/pass/wld_abc`, `wld_abc`, ` wild-ab12 ` → pass-code `WILD-AB12`, `WHB-GIFT:GIFT-ABC234`, `gift-abc234`, `hello` → unknown; phase: not checked in → phase1; checked in no submission → story; rejected submission → story; submission → pick; claim → claimed even after close; after `ends_at+grace` without claim → closed; null college → closed once checked in; session round-trip, tampered signature null, expired null.
- [ ] Run `npm test` → fail; implement; `npm test` → pass; commit.

### Task 2: Database migration + colleges data layer

**Files:**
- Create: `supabase/migrations/002_phases_admin.sql`, `lib/colleges.ts`
- Modify: `supabase/schema.sql` (append pointer comment)

Migration per spec: `colleges` (seeded with the 10 colleges from `config/event.ts`), participant columns `checked_in_at`, `checked_in_by`, FK on `college_id` (`not valid` so legacy nulls/others survive), unique index on `submissions.participant_id`, `gift_claims`, `admin_events`, RLS enabled on new tables. Apply to the Supabase project via MCP `apply_migration` if accessible, otherwise document.

**Produces:** `type College = { id; name; city; venue; startsAt: string; endsAt: string; graceMinutes: number; isActive: boolean; sortOrder: number }`; `getColleges(opts?: { includeInactive?: boolean }): Promise<College[]>`; `getCollege(id: string): Promise<College|null>`; `formatCollegeDate(c: College): string` (e.g. `Fri, 15 Jan • 10:00 AM – 6:00 PM`, IST).

- [ ] Write SQL; `npx tsc --noEmit` passes; commit.

### Task 3: Public site reads colleges from DB; remove "Other"

**Files:** Modify `config/event.ts` (drop `kolkataColleges`, `getCollegeById`; keep `getEventStatus` taking `College`), `app/page.tsx`, `components/sections/TourDates.tsx`, `RegistrationSection.tsx`, all three forms, `components/forms/shared/schema.ts` (drop `collegeOther`), `app/api/register/route.ts` (validate college exists & active), `lib/email.ts`, `app/options/page.tsx`.

Home page becomes async server component fetching `getColleges()` and passing `colleges` props down. `export const revalidate = 60`.

- [ ] `npx tsc --noEmit` + `npm run build` pass; commit.

### Task 4: Pass page with phase tracker + new QR payload

**Files:** Modify `app/pass/[token]/page.tsx`, `components/pass/DigitalPass.tsx` (QR → `/pass/{token}`, real `dateStr`, Phase 1/2 status block, "Start Phase 2" button when checked in).

- [ ] Build passes; commit.

### Task 5: Phase 2 flow (student)

**Files:**
- Create: `app/api/claim/route.ts`, `components/phase2/Phase2Locked.tsx`, `components/phase2/VariantPicker.tsx`, `components/phase2/RewardReveal.tsx`, `components/phase2/ClaimCard.tsx`, `lib/participant-state.ts`
- Modify: `app/s/[token]/page.tsx`, `app/s/[token]/done/page.tsx` (redirect), `components/forms/SubmissionForm.tsx` (remove variant picker; on success `router.refresh()`), `app/api/submit/route.ts` (guard)

**Produces:** `loadParticipantState(token): Promise<{ participant; college: College|null; submission; claim; phase: PhaseState } | null>` used by page and both APIs.

`POST /api/claim {passToken, variant}`: 403 unless phase is `pick`; idempotent on existing claim; insert with retry on code collision. `/api/submit`: 403 unless phase is `story`; on resubmit after rejection, delete rejected row first.

- [ ] Build passes; commit.

### Task 6: Admin auth

**Files:** Create `app/admin/login/page.tsx`, `app/api/admin/login/route.ts`, `app/api/admin/logout/route.ts`, `lib/admin-auth.ts` (`requireAdmin(req): Promise<{name}|NextResponse>`, `logEvent(action, actor, participantId?, detail?)`). Modify `middleware.ts` (redirect `/admin/*` without valid cookie to `/admin/login`), `.env.example`.

- [ ] Build passes; commit.

### Task 7: Admin APIs

**Files:** Create under `app/api/admin/`: `checkin/route.ts` (POST `{input}` / DELETE `{participantId}`), `redeem/route.ts` (POST `{input}`), `claims/[id]/void/route.ts`, `participants/route.ts` (GET filters `college,status,variant,q,from,to,page`, `format=csv`), `participants/[id]/route.ts` (GET detail + signed URLs; PATCH `{collegeId}`), `submissions/[id]/route.ts` (PATCH `{status}`; reject voids unredeemed claim), `colleges/route.ts` (GET/POST), `colleges/[id]/route.ts` (PATCH, DELETE blocked if participants), `resend-pass/route.ts`, `stats/route.ts`.

Scan responses: `{ result: "ok"|"already"|"not_found"|"void"|"wrong_mode"|"unknown", participant?: {name, college, collegeId}, at?, by?, variant?, collegeMismatch?: boolean }`.

- [ ] Build passes; commit.

### Task 8: Admin UI

**Files:** Create `app/admin/layout.tsx` (nav, staff name, logout), `app/admin/page.tsx` (dashboard), `app/admin/scan/page.tsx` + `components/admin/Scanner.tsx`, `app/admin/students/page.tsx` + `components/admin/StudentsTable.tsx` + `components/admin/StudentDrawer.tsx`, `app/admin/colleges/page.tsx` + `components/admin/CollegeForm.tsx`, `app/admin/activity/page.tsx`. Add dep `@yudiel/react-qr-scanner`.

- [ ] Build passes; run app locally and exercise flow with Playwright screenshots; commit; push.
