# Ignore obsolete free-trial limits after paid access — January 1, 2027

## Bounded paid-customer defect

A free-account heartbeat may be awaiting headers or JSON while a newer
authenticated lesson-access response confirms subscriber/administrator access.
Previously, its late limitReached response still locked the lesson and replaced
current feedback. After the existing original-owner session recheck, ignore
the old free-trial limit when current server-confirmed subscriber/admin flags
are set. These flags are already set by ensureLessonAccess, not user input.

This does not grant access from a heartbeat, alter server entitlement policy,
reset usage, change payment behavior or skip fresh lesson authorization. Free
accounts still lock on a heartbeat limit. No request cancellation, interval
serialization or cross-tab guarantees are introduced.

## Evidence

- Main 98efad65 and all 21 open PR heads remain unchanged; PR #134 published
  parent 7f11e47d matches local parent tree edc00132649a940351a20a7cf65978240fda07cf.
  Inspected open issues #5/#66, prior work and successful exact-parent CI.
  Separate local branch: fix/lesson-stale-heartbeat-entitlement-jan1.
- Actual-source ownership suite **45/49 before → 49/49 after**. Four reproduced
  subscriber/admin races across stalled headers/body; two free-account controls
  retain upgrade/disabled controls. All six assert original-owner bearer tokens,
  unchanged stored evidence, no mastery/progress writes and one heartbeat.
- Focused access/session/help/ownership **115/115**. Full Node **1496/1496**.
- Explicit math keys/Quick Check/shared grader/A.11A **20/20**. No math changes.
- npm run check, harness syntax and git diff --check pass.
- Fresh main **564/565**, same obsolete /Algebra 2 is ready/ homepage assertion
  already corrected in draft; no new baseline failure.
- Six added actual-lesson Chromium scenarios: hold free-trial heartbeat, receive
  newer server-granted subscriber/admin/free lesson response, release old limit.
  Paid/admin retain feedback and usable help; free still locks. Desktop/narrow;
  synthetic SDK/API, unchanged storage, no payment/progress/external writes.
  Previous 84 retained, target 90. Local launch blocked by missing Chromium;
  exact-head CI must be observed separately before claiming browser success.

## Release limitations

Draft/preview only. No main merge, production deployment, billing/prices/secrets,
auth policy, schema/RLS/dependencies or real student records changed. No complete
TEKS instructional cycle added. Not proof of actual Stripe lifecycle, hosted
accounts, Supabase durability, cross-device or physical-phone behavior.

Next: authorized preview paid/free mastery and saved-progress verification across
reload/sign-out/in and second device, issue #5's three full new/existing journeys,
dependency reconciliation, formal review and explicit owner release approval.
