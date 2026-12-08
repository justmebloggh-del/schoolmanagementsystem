# Gaffer roadmap against the master brief

Status as of 2026-12-07, from inspecting the repo (not from the brief). "Built" means code exists; most
screens have been loaded signed in on a local database but not exercised end to end.

## Where the brief and the earlier build brief disagree
| Topic | Earlier build brief | Master brief | Proposed resolution |
| --- | --- | --- | --- |
| Parent fee payments | No gateway; parents pay the school's own account, bursar confirms proof | Mobile Money through Paystack, Hubtel or ExpressPay with verified webhooks | Support both. Online payment settles directly to the school's own account (Paystack subaccount / split or Hubtel merchant per school), so Gaffer still never holds the money. Proof-of-payment stays for cash, bank and manual transfers. |
| Expired subscription | Enforce limits with an upgrade message | Never make core student records inaccessible | Done for the admin dashboard: a lapsed school is read-only (changes are sent to Billing). The student and teacher portals still show a lock notice; change them next. |
| Payroll | Out of scope by default | Future expansion | Keep the existing module, mark it premium. |

## Coverage
| Area | State |
| --- | --- |
| Multi-tenant RLS, roles, MFA, audit log, session management | Built. Tenant isolation proven in SQL for the new tables only; the older tables have no automated isolation test. |
| School registration, onboarding wizard | Sign-up and join code built. Guided wizard (logo, calendar, fees, grading) partly there; not verified end to end. |
| Admissions, students, staff, classes, subjects, timetable, attendance | Built. Waitlist and enrolment checklist added this round. |
| Grading scales, continuous assessment, report cards | Built (configurable scales). Class promotion and holding back repeaters: not built. |
| Fees and invoices | Fee structures and manual payments built. Receipts built (printable). Discounts, scholarships, instalment plans: not built. |
| Mobile Money for parent fees | Built for Paystack and Hubtel (migration 0045): settles to the school's own Paystack subaccount / Hubtel POS, confirmed with the provider before recording, idempotent, one receipt. Verified end to end for Paystack against a fake provider; Hubtel has unit tests only and has never been run against Hubtel. Needs real sandbox keys before taking money. |
| Parent portal | Built: /parent with children, per-child Fees, Attendance and Results tabs, online payment, receipts. Results show only after the school releases them. Admin creates parent logins from the student page. Parental consent screen: not built. |
| Student and teacher portals | Built (many pages). |
| Communication | In-app and email (Resend) and SMS (Twilio wrapper, no-op without keys). No WhatsApp. No Ghana SMS provider (Hubtel, mNotify, Arkesel). |
| PDF and Excel export | Not built (print-to-PDF for receipts only). |
| PWA, offline attendance | Not built. |
| AI assistants (academic, admin, parent) | Not built. |
| Library, transport, inventory, hostel, health | Built. |
| Super admin (schools, audit, billing config) | Built. Platform analytics and system health: not built. |
| Data protection: parental consent, export and deletion on request | Not built. |
| Localisation (Twi etc.) | Not built, no i18n layer. |
| Semester calendars for colleges | Not built (three terms only). |
| GES and NaSIA reporting | Not built. |

## Suggested phases (each ends with the end-to-end test for that flow)
1. **Foundations to trust**: tenant-isolation test for every table; change the expired-subscription policy;
   Playwright flow for sign-up, onboarding, enrol student. Apply 0042 to 0044 to a staging project.
2. **Money**: online parent payments (one provider first, Paystack, with subaccounts and verified webhooks,
   idempotency, reconciliation), then receipts by email, discounts and instalments.
3. **Parent experience**: parent portal with per-child tabs, consent at invitation, notifications
   (absence, fees, results), Ghana SMS provider.
4. **Academic completion**: PDF report cards and exports (PDF and XLSX), class promotion, approval flow.
5. **Mobile**: PWA install, offline attendance queue with safe sync.
6. **Data protection and compliance**: export and deletion on request, retention policy, Act 843 and Act
   1038 assessment written up with a lawyer.
7. **Advanced**: AI assistants scoped to the signed-in user's permissions, WhatsApp, analytics, localisation,
   college semesters.

## Risks
- Paystack and Hubtel settlement rules differ for school subaccounts; confirm onboarding and fees with the
  provider before building.
- AI features need a data-handling decision (which model, what is sent, children's data) before any code.
- Several modules are broad; "built" does not mean field-tested in a real school.
