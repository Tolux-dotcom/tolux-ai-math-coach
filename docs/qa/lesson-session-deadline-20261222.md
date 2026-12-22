# Tutor lesson session deadline — December 22, 2026

Reviewed unchanged main `98efad65a4713080ce1cb85a04985efc9bed3755`, all 21 open PR heads, issues #5/#66, prior fixes and passing December 21 CI. Separate branch `fix/lesson-session-deadline-dec22` starts at PR #134 `326cdfde283fac0a54ef9bb0e46bbe0e21b75b80`.

## Bounded defect and change

Progress helpers/dashboard already bounded identity waits, but `lesson.js` still awaited getSession/refreshSession indefinitely. A stalled SDK could strand lesson initialization or an access check before progress-saving deadlines applied.

Wrap only lesson session reads/refreshes in a 15-second per-operation Promise race, clear timers on every settlement, and propagate an explicit timeout to existing lesson error/access/save handling. Keep original-owner binding after the bounded await so a late SDK result cannot resume expired binding/access/save work. Refresh without a bound lesson owner stays denied; no automatic refresh/retry or policy changes.

## Executed evidence

- New source-executing VM tests **2/5 before → 5/5 after**. Three watchdog failures reproduced indefinite first-identity/bound-identity/refresh waits. Assert original owner unchanged, late other-owner result cannot bind/reassign, fresh same-owner recovery and timer cleanup. Normal owner binding/account-switch denial and unbound-refresh denial remain controls.
- Focused session/Tutor ownership/lesson runtime/actual-server checks **62/62**. Full candidate **1411/1411**, zero failures/skips. Fresh main **564/565**, same obsolete homepage assertion already corrected in this draft December 18.
- Syntax/new-test syntax/whitespace pass; math **21/21** (Test Prep keys/Quick Check/parent functions/reciprocal/square-root). No grading/answer-key/curriculum changes; not a full course audit.
- Existing actual-server tests exercise real server/Supabase SDK with synthetic whitelisted upstream and dummy credentials. They are not a hosted SDK timeout reproduction. The new timeout cases execute actual lesson functions with controlled timers/session promises.
- Exact-head CI/browser/preview evidence recorded in PR #134 after publication. Retained browser scenarios do not specifically stall lesson SDK promises; VM cases cover that behavior.

## Limits and safety

Await deadline only: not cancellation of Supabase SDK operations or an end-to-end lesson/HTTP cap. A late SDK operation can still affect SDK-owned storage; this fix prevents this expired caller from continuing. Concurrent operations and underlying SDK lock recovery remain outside scope. A timeout does not prove sign-out or grant guest/subscriber access.

No main merge/production deployment, billing/pricing/Stripe entitlement/auth-policy/RLS/schema/secrets/dependency or real student-record changes. Existing untracked lock excluded. No complete TEKS instructional cycle added; catalog mapping is not complete instruction.

Next: authorized preview slow/expired-session lesson entry/access/save recovery, real sign-out/in and second-device/physical-phone persistence with existing data intact. Hosted JWT/refresh/RLS/Supabase durability, Stripe lifecycle and issue #5's three complete new/existing-account journeys still need verification, formal review and explicit owner approval.
