# Serialize lesson answer checks — December 28, 2026

## Bounded progress-integrity defect

Check Answer and Enter could start overlapping async access checks. Both could
then record an assessed response for the same item, inflating attempt counts and
duplicating mastery/recheck results. Add one module-local pending flag around
answer grading with finally cleanup. Ignore new checks while pending or when
the submit control is already completed/disabled. Do not temporarily change UI
control states, mathematical grading, response payloads or access/owner policy.

Real wrong-answer retries and denied access remain retryable after settlement.
The guard covers answer checks only, not concurrent hint/alternate/similar,
navigation, cross-tab activity or server idempotency. Existing SDK/HTTP bounds
remain. It does not cancel work or resolve all stale-navigation races.

## Evidence

- Main `98efad65`, 21 open PR heads, issues #5/#66 and prior draft work inspected.
  No overlapping published fix found; extend #134 instead of duplicating it.
- Actual-source Tutor ownership suite: **31/32 before → 32/32 after**. New
  overlap case reproduced two requests/results before the fix. It now requires
  exactly one request, mastery result and attempt, ignores later completed
  controls, and makes no progress writes. Denial recovery and genuine corrected
  wrong-answer tests remain green; first-attempt evidence preserved.
- Full/focused/main/mathematical/syntax and exact-head CI results are recorded
  in PR after execution. No answer keys or instructional content changed.
- Add two actual-lesson Chromium cases (desktop/narrow): dispatch a synchronous
  click/Enter/click burst while the access promise is held. Assert one usage
  request, correct feedback after release, completed controls, unchanged storage,
  no progress/payment/external requests or page errors. Total target 74 cases.
  Synthetic SDK/API/transport, not hosted auth or physical-phone evidence.
- Local Chromium executable missing; CI browser execution is separate evidence.

## Safety and next work

No main merge/production deployment, secrets/billing/prices/auth/RLS/schema or
dependency changes, and no real student-record writes. No complete instructional
cycle authored; catalog mappings are not completed instruction. Existing data
preserved. Next: authorized real-account preview mastery completion and progress
reload/sign-out/in, second-device/physical-phone QA, issue #5's three full
new/existing journeys, formal review and explicit owner approval before release.
