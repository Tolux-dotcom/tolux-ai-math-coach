# Ignore stale allowed answer checks — December 29, 2026

## Bounded progress-integrity fix

The single-flight guard prevents duplicate answers but a pending access check
could still finish after a similar-problem/question render or stage change.
The old captured answer could then record an attempt/mastery/recheck result,
disable new controls or replace the newer feedback. Add a question-render revision
and capture revision, stage, index and item before awaiting access. After an
allow, compare context and decline grading if it changed or the lesson is locked.
Each question render invalidates earlier captured answers, including same-item
rerenders. Existing finally cleanup permits a fresh answer afterward.

No changes to mathematical grading, ownership/access policy, payloads, billing or
the December 28 serialization behavior. This guard is after allowed access only:
it does not cancel requests, undo recorded usage, suppress stale access-error
feedback, serialize help/navigation, or provide cross-tab/server idempotency.

## Evidence

- Reviewed main `98efad65`, 21 open PR heads, issues #5/#66 and prior draft work;
  no duplicate published fix or conflicting head change. Extend draft #134.
- Actual-source ownership tests **32/36 before → 36/36 after**. Four failures
  reproduced late grading after question, stage, similar-item or same-item
  rerender. Now no old attempt/mastery/recheck mutation, no progress writes,
  unchanged newer feedback/enabled controls, then one fresh mastery result.
- Full/focused/math/syntax and exact-head CI results are recorded in PR after
  execution. No answer keys or instructional content changed.
- Initial concurrent full run **1482/1483** hit the existing native HTTP save
  retry's 200ms timing assertion. Isolated timeout/full rerun and CI outcomes
  are recorded separately; no timing limits/assertions were changed here.
- Two actual-lesson Chromium scenarios: hold answer access, use the real Similar
  Problem control to render a new question, release old allow, verify newer
  content/feedback/controls remain intact, then submit a fresh response. Desktop
  and narrow viewport, unchanged storage, no progress/payment/external writes or
  page errors. Existing 74 retained; target 76. Synthetic SDK/API/transport only.
- Local Chromium executable missing; CI browser execution is separate evidence.

## Release limits

No main merge/production deploy, secrets/prices/billing/auth/RLS/schema/dependency
or real student-record changes. No completed TEKS instructional cycle added.
Next: authorized real-account preview mastery completion and saved progress
across reload/sign-out/in, second device/physical phone, issue #5's three complete
new/existing journeys, formal review and explicit owner approval before release.
