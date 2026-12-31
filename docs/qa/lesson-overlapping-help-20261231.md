# Ignore obsolete concurrent help — December 31, 2026

## One bounded fix

Two help requests can both pass ensureLessonAccess's final current-question check
before either event handler resumes. The first Similar Problem renders a new
question, then the old hint/explanation or second similar handler mutates that
new view. Capture revision/stage/index/item before help access, and synchronously
recheck at each handler's UI/record mutation boundary, with no intervening await.
The guard does not grant access, change owner checks or roll back server usage.

## Executed local evidence

- Read current main, all 21 open PR heads, open issues #5/#66 and PR #134 history.
  Main is 98efad65; draft parent is e68efd6. No AGENTS.md in the source tree.
- Network Git clone failed TLS validation. Used the existing verified source
  bundle; its parent commit matches the current connector-reported draft SHA.
  Worked only on fix/lesson-stale-help-context-dec31. No TLS bypass used.
- Three actual-source VM races reproduced before the fix: ownership suite
  40/43 before, 43/43 after. Simultaneously release two real access responses:
  similar+hint, similar+explanation, similar+similar. Preserve the new render,
  old hint evidence/count, mastery results and existing storage; fresh help works.
- Full Node suite 1490/1490, zero failures/skips. Syntax and whitespace pass.
- Mathematical keys/quick-check/shared grader/A.11A checks 20/20. No math changes.
- Fresh main 564/565: same known obsolete /Algebra 2 is ready/ homepage assertion
  already corrected in the draft; no new main failure.
- Add six actual-lesson Chromium scenarios (three overlaps at desktop/narrow),
  retaining prior 78 for target 84. Synthetic SDK/API, held fetch responses,
  unchanged storage, no progress/payment/external writes. Local execution cannot
  start because Chromium executable is missing; exact-head CI results belong
  in the PR once observed, not inferred from this target.
- Dependencies reused from existing workspace installation without modifying
  package.json or creating a dependency lock. CI installs its own dependencies.

## Remaining release gates

This is draft/preview only, not hosted real-account or physical-phone QA.
No main merge, production deployment, secrets, prices, billing, auth policy,
schema/RLS or real student-record changes. No complete TEKS instructional cycle
added. No general help serialization, cross-tab lock or transaction guarantees.
Next: authorized preview mastery/progress recovery across reload/sign-out/in and
a second device/physical phone, issue #5's three full new/existing journeys,
dependency reconciliation, formal review and explicit owner release approval.
