# Progress ownership reconciliation — December 8, 2026

## One bounded integration task

Isolated branch `qa/reconcile-progress-ownership-dec8`, based on actual draft #134
head `7e7c35ac7aa84aec811889cb7e7b8a1d3cb39d0c`. Reconcile existing draft #130
`f091c9fb6e21f502abd3886e81b07d589ff42119` into this QA/draft branch only.
Main remains `7fc645ba965839d73cf2189f5858897eccbf477d`. Reviewed main, all 21 open
PR heads, issues #5/#66, both draft handoffs and prior work. No main merge/release.

Reuses #130's owner-bound Practice/Tutor save helper, original-account retry,
specialized/Batch Practice adapters, owned local-history/migration isolation and
bounded legacy replay. Imported tests/docs remain intact. No duplicate reimplementation.
Resolved two files with overlapping changes:

- `app.js`: keep #130's confirmed-owner local-history fallback and replay isolation,
  plus #134's newer session/history deadlines, stale-refresh guards and native Retry.
- `lesson.js`: retain main's Algebra 2 graph/lesson code and add #130's shared progress
  helper/owner-bound session handling. Curriculum/answer-key data is unchanged.

Integration review found that #130's fallback identity lookup could hang after a
session timeout. Bound it with the existing session deadline; if identity already
timed out, do not perform another lookup before rendering. Unconfirmed identity
never selects owned local history. Two new integration tests cover both paths and
late other-account resolution. SDK waits remain uncancelled internally.

## Executed evidence

- First merged suite: **1064/1072**; eight legacy VM fixtures lacked the newly added
  Retry button DOM APIs. Updated fixtures only; retained all ownership assertions.
- Final combined Node suite **1074/1074**, zero failures/skips.
- Focused dashboard/replay/storage/Tutor/Test Prep **208/208** before the two added
  fallback integration cases; those two also pass in the final suite.
- Fresh unchanged main **548/548**, zero failures/skips.
- Explicit mathematical checks **10/10** (5 Test Prep plus 5 existing parent-function
  cases outside npm's `test/` glob). Not a comprehensive independent Algebra 2 audit.
- Expanded `npm run check`, changed browser harness syntax, whitespace/conflict checks
  passed. Main's Algebra 2 content/navigation and shared course/lesson cores preserved.
- Browser harness retains 30 cases and expands the two real-DOM dashboard Retry cases
  to assert confirmed-owner fallback and no history request after another account
  appears. Exact CI execution/commit/preview links are recorded on PR #134.

## Safety and remaining gates

No backend/Stripe/security-policy/schema/secrets/prices change. No actual customer
account, student record, charge or production deployment. Client owner checks are
additional safeguards, not substitutes for server auth/authorization. Existing local
records are not deleted merely because ownership cannot be established.

Node/HTTP/browser tests use synthetic sessions/storage/upstreams. Browser checks isolate
the real dashboard function/control, not a full real-account journey. No authenticated
hosted writes, RLS/durability, Stripe lifecycle, second-device or physical-phone proof.
The shared lesson runner also serves Algebra 2: live subscriber regression there is
required before release; no instructional completion claim follows from passing tests.
Per-operation deadlines are not a shared end-to-end refresh cap.

PR #130 remains unchanged/draft; its changes are now incorporated into this tested
candidate, not approved for production. Diagnostic draft #137 and other dependencies
still require separate reconciliation. Next: real authorized preview completion/save/
history/sign-out/in/second-device/physical-phone QA, issue #5 three full new/existing-
account journeys, and formal review. No complete TEKS instructional cycle authored.
