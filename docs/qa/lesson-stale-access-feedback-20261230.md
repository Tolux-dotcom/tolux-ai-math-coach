# Ignore obsolete access replies — December 30, 2026

## Bounded follow-up

December 29 protected grading after a late allow. Access-handler feedback could
still overwrite a newer question, and a late limit response could lock newer
controls. Capture question revision/stage/index/active-item at access entry and
revalidate after asynchronous boundaries and before error feedback or side
effects. Obsolete access returns false, never an allow. Fresh current checks
still use the original server/owner requirements, including trial-limit denial.

No server entitlement/auth-policy weakening: ignoring an old UI denial does not
grant access, reset trial usage or bypass the next server check. Already-recorded
usage is not rolled back. SDK owner binding is unchanged.

## Evidence

- Reviewed main `98efad65`, 21 open PR heads, issues #5/#66 and prior work.
  Local checkout was behind the published draft; fetched and branched from its
  verified `0758ea8` head, preserving the untracked package lock and other branches.
- Actual-source ownership suite **36/40 before → 40/40 after**. Four new service
  denial, limit, exception and sign-out cases reproduced stale feedback/control
  mutation. Now false access, untouched newer feedback/enabled controls, no lock,
  no counted interaction/mastery/progress writes, then valid fresh owned access.
- Full/focused/math/syntax/main and exact-head CI evidence recorded in PR after
  execution. No answer keys, mathematical graders or instructional content changed.
- Two new actual-lesson Chromium cases: hold an old HTTP 403 limit denial, use
  the real Similar Problem control with a newer valid access response, release
  the old denial, preserve content/feedback/controls and accept a fresh response.
  Desktop/narrow; unchanged storage, no progress/payment/external writes/errors.
  Existing 76 retained; target 78. Local Chromium executable missing.

## Scope and remaining work

Synthetic SDK/API/loopback transport only, not hosted authentication or physical
phone proof. Not a general cancellation/navigation framework, cross-tab lock or
server transaction guarantee. Current-frame trial enforcement is retained.
No main merge/production deploy, billing/pricing/secrets/RLS/schema/dependency
changes or real student-record writes. No complete TEKS instructional cycle added.
Next: authorized real-account mastery and persistent progress across reload,
sign-out/in, second device and physical phone; issue #5's three full new/existing
journeys, formal review and explicit owner approval before release.
