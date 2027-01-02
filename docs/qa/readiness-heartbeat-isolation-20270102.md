# Keep public readiness independent of the trial heartbeat — January 2, 2027

## One bounded diagnostic-access defect

The heartbeat excluded prerequisite_diagnostic, but renderStage turns that flow
stage into diagnostic while students answer. Signed-in free students could send
trial-accounting heartbeats and be locked on the two authored questions the
server explicitly grants for free before authentication/usage reads.

Recognize only module alg1-a5a-linear-equations + rendered diagnostic stage +
current item A5A-D01/A5A-D02. Do not send a heartbeat in that exact context, and
do not apply a previously started instructional heartbeat limit to that context
after the existing original-owner recheck. Other modules/items/stages retain
trial enforcement. This does not grant lesson access, change the server's free
allowlist, reset accrued time or alter entitlements. New answer access checks
remain required. Instructional heartbeat behavior outside this context is intact.

## Evidence

- Reviewed unchanged main 98efad65, all 21 open PR heads, issues #5/#66, PR #134
  history and successful parent CI. Parent 8fec6ba0 has exact local tree
  07f071fb303c5e1f42d37fb1e69a4f9be644a87b. No AGENTS.md in repo.
  Separate branch: fix/readiness-heartbeat-isolation-jan2.
- Ownership VM tests **54/58 before → 58/58 after**, four reproduced failures.
  Nine added cases: guest/signed-in × two public items, old header/body limits
  after diagnostic transition, and other-item/module/instruction limit controls.
  Existing data unchanged; no real accounts or database writes.
- Focused access/session/help/ownership/diagnostic checks **129/129**; explicit
  mathematical answer-key/Quick Check/shared-grader/A.11A checks **20/20**.
- Syntax/harness syntax/whitespace pass. Full suite evidence recorded in PR.
- Fresh main **564/565**, same known stale homepage /Algebra 2 is ready/ assertion
  already corrected in draft. No new baseline assertion failure.
- Four new actual-lesson Chromium scenarios: guest/signed-in × desktop/narrow,
  invoke real interval callback on both readiness items, advance through real
  first-item grading, verify zero heartbeat requests, unchanged storage and no
  progress/payment/external traffic. Previous subscriber/admin/free heartbeat
  controls now navigate real concept/worked-example controls to guided practice,
  so they still test instructional accounting rather than public readiness.
  Retain prior 90; target 94. Local Chromium missing; exact-head CI must be
  observed before reporting browser success. Synthetic SDK/API, not hosted QA.

## Limits and next

Draft/preview only. No merge to main, production deployment, prices/billing,
secrets/auth policy, schema/RLS/dependency or real student-record changes.
No complete TEKS instructional cycle added. No general heartbeat cancellation,
serialization or whole-diagnostic-result-stage accounting change.
Next: authorized hosted signed-in expired-trial diagnostic completion and paid/free
mastery/progress across reload/sign-out/in and second device/physical phone;
issue #5 three full new/existing journeys, dependency reconciliation, formal
review and explicit owner approval remain release gates.
