# Lesson help: connection errors are not wrong answers — December 24, 2026

## Bounded follow-up to December 23

Eight additional overlays used the same `try again` heuristic that interpreted
the lesson's Connection problem feedback as a graded wrong attempt. That could
reveal the solution and lock response controls after an identity/access failure.

Apply the existing Batch 9 heading guard to A.12A, A.12B, Batches 5–8, Audit 4
and Audit 5 before their wrong/hint/alternate classifiers. This recognizes only
the actual `.lesson-state-error > strong` heading `Connection problem`; it does
not change mathematical grading, allowed access, SDK behavior or server policy.
The legacy heuristics remain for genuine grading/help messages; future wording
changes need coordinated tests. This is not a new instructional cycle.

## Executed local evidence

- Reviewed main `98efad65`, all 21 open PR heads, issues #5/#66 and prior work.
  No conflicting new head or existing fix for these eight overlays was found.
- Actual-source VM matrix: **37/45 before → 45/45 after**, exactly the eight
  connection cases failed before. Includes retained Batch 9 control; wrong
  answers still reveal/lock, Hint 3 and alternate explanations still disclose
  without locking, mastery does not disclose. Synthetic DOM/item, not browser proof.
- Full candidate **1456/1456**, zero failures/skips. Fresh main **564/565**,
  same known obsolete homepage assertion already corrected in this draft.
- Syntax: npm run check, all eight modified overlays parsed, browser-script
  node --check, git diff --check pass. Mathematical validation is separately
  recorded in the PR; no mathematical content or answer keys changed.
- Local Chromium could not launch: Playwright executable missing. Do not count
  local browser assertions as executed. CI execution/status is recorded in PR.

## Added isolated Chromium matrix

Eight overlays × desktop/narrow viewport = 16 new cases (62 total including
the retained 46). Each loads its real script and MutationObserver against a
synthetic item/DOM, then tests connection → wrong → hint → alternate → mastery
feedback and controls. Checks connection feedback is retained, no answer reveal
or locks on connection failures, help/graded controls still work, storage
sentinel is byte-for-byte preserved, no external/API traffic and no page errors.
These targeted overlay fixtures are not full lesson journeys. The retained four
actual-lesson session cases remain in the suite. No production network or data.

## Release limits and next work

No main merge, production deployment, dependency/security/authentication-policy,
Stripe/billing/pricing, secrets, schema/RLS or real student-record changes.
Preview readiness and synthetic tests do not verify hosted Supabase/Stripe,
real-account refresh, cross-device durability or physical-phone UX. Issue #5's
three consecutive new/existing full journeys, formal review and explicit owner
approval remain release gates. Preserve existing student evidence throughout.
