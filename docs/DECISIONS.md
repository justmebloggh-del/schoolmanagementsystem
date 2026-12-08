# Decisions

Status: working log. Nothing here is committed yet.

## Approach
The repo already contained a large Gaffer implementation (41 migrations, most modules). The brief's
"empty repository" assumption did not hold, so work is gap-filling against the brief, not a rebuild.

## Kept despite conflicting with the brief (pending owner decision)
- Paystack / Flutterwave / Hubtel webhooks and subscription billing: used for school-to-Gaffer
  subscriptions, not for parent fees. Brief says plans are data only. Not removed (destructive).
- Payroll module: brief says out of scope by default. Not removed.

## Money
DB stores `numeric(12,2)` cedis. Arithmetic goes through `src/lib/money.ts` (integer pesewas) with
property-based tests. Migrating columns to integer pesewas is a later, separate migration.

## Dependencies added
- `vitest`, `fast-check`: unit and property-based tests (brief section 2).
- `@types/node@22`: required peer of Vitest 5.

## Security
- Headers set in `next.config.ts`. CSP is Report-Only with `'unsafe-inline'` until nonce-based CSP
  is wired in; promote to enforcing after checking the browser console for violations.
- `src/lib/rate-limit.ts` is an in-memory, per-instance limiter (best effort). Use Upstash/Redis for
  hard global limits. It is not yet wired into sign-in, invitation or the public apply endpoint.

## Marketing
Help centre (9 guides), About and Blog scaffold added. Copy says "built with Act 843 in mind",
never a compliance claim.

## Migration 0042 (written, NOT applied)
`supabase/migrations/0042_brief_gap_modules.sql` adds payment_proofs, receipts (sequential per school
via advisory lock), incident_records, exeats, enrolment_checklist_items, admission_waitlist,
staff_documents, staff_clockings, and `health_visits.parent_notified`. Confirm/reject/waitlist run as
security-definer RPCs. Not run against any database: Docker was unresponsive, so it has not even been
syntax-checked by Postgres. Review, then apply to staging first.
Waitlist lives beside `admissions` because `admissions.status` is write-protected by design.
Leave requests already existed (0024), so no new leave table.

## Screens added (all behind sign-in; unverified against a live DB)
/finance/proofs, /finance/receipts/[id] (print to PDF; no PDF dependency added), /incidents, /exeats,
/admissions/waitlist, /enrolment-checklist, /staff-attendance. Parents cannot yet upload proofs
themselves; staff record the proof a parent sends.

## Added in round 3
- `/api/cron/daily-summary` (+ `vercel.json`, weekdays 17:00 UTC = Accra): per-school in-app + email summary to
  admins, batched by 50 schools, idempotent per day via the notifications table. Needs `CRON_SECRET`.
  Returns 401 without it (verified). The summary queries themselves have not run against a database.
- Public apply form: in-memory rate limit, 5 per 10 min per IP (best effort). Sign-in already had a
  DB-backed lockout (`features/security/rate-limit`).
- Ctrl/Cmd+K focuses the top search, which now covers students, staff and classes (invoices not yet).
- CI: tests added to ci.yml; security.yml runs gitleaks, Trivy and `npm audit` (high+).

## Verified on a local Postgres (round 5)
Local Supabase stack (ports moved to 553xx in `supabase/config.toml` because other projects held 543xx).
- 0042 applies cleanly.
- Found a real bug: 0027 redefined `handle_new_user()` from the 0001 version and dropped `join_code`,
  email, `is_active` and the `join_school` path, so school-owner sign-up failed on a fresh database.
  Fixed forward in `0043_fix_handle_new_user.sql`. If the remote database already has 0027 applied
  without a manual fix, sign-up is broken there too: check before relying on it.
- `supabase/tests/tenant_isolation.sql` (`npm run test:db`, needs the local stack) passes: cross-school
  reads and inserts blocked, sequential receipts, no double confirm, reject needs a reason, waitlist
  positions idempotent, anon blocked.
- Still not done: Playwright UI flows, and the screens have not been exercised signed in.

## Local stack wiring (round 6)
`.env.local` now points at this project's local Supabase (`http://127.0.0.1:55321`); it previously pointed
at port 54321, which belongs to another project's stack. Previous file saved as `.env.local.before-local-stack`
(gitignored). Migrations 0042 to 0044 applied locally; 0044 changes the default school colour to Gaffer
green (the dashboard and portals ignore the legacy blue #0F4C81). Remote database untouched.
`e2e/smoke.mjs` signs in as a demo head and opens the new pages (needs the dev server and local stack).

## Parent portal and online fee payments (round 7)
- Migration 0045: `guardians.profile_id` links a parent login to a guardian; `is_guardian_of()` drives row
  level security so a parent sees only their own children's fees, receipts, attendance and (once released)
  results. `report_releases` holds the Release step. `online_fee_payments` records each attempt.
- Payments: Paystack (school's own subaccount, split settlement) and Hubtel (school's own POS id) are
  switched on per school in Settings. A payment is recorded only after the provider confirms it by API;
  webhooks and the return page are only nudges. `finalize_online_fee_payment` is service-role only,
  idempotent, checks the amount (a mismatch marks the payment failed and returns -1; raising would have
  rolled the failure record back, a bug the SQL test caught), and issues one receipt.
- Balance = all current fee structures for the child's class less payments (`student_fee_summary`). There is
  no per-term invoice yet, so archive last term's fee structures (deleted_at) when a term ends.
- Hubtel's callback is checked with a shared secret in the URL (existing approach) and then re-verified with
  Hubtel's status API. Hubtel's field names must be confirmed in a live sandbox.
- Subscription policy: a lapsed school is read-only in the admin dashboard, never locked out. Parents are
  not blocked by the school's bill.
- Tests: Vitest (provider parsing, phone numbers, references, webhook signature), SQL (`npm run test:db`:
  RLS on every table, parent isolation, settlement), Playwright with a fake Paystack
  (`npm run test:e2e:payments`: pay, replay, forged webhook, failure, overpayment, receipt).
  The e2e needs the dev server started with PAYSTACK_SECRET_KEY=sk_test_fake PAYSTACK_API_BASE=http://127.0.0.1:4010.

## Known issue: deleting a school
`delete from schools` fails because audit triggers insert `audit_logs` rows that reference the school being
deleted. Data deletion on request (Act 843) will need a purge routine that handles audit logs first. Not
fixed yet; e2e test schools are left in the local database, named "E2E School ...".

## Outstanding
Playwright e2e and RLS tenant-isolation tests (need a local Supabase stack); server-side PDF; CSV/XLSX
import and export; parent-side proof upload with Storage signed URLs; automatic parent emails for
absence/sickness/incidents; invoices in search; runbooks (backup/restore, deploy, rollback); enforcing CSP.
