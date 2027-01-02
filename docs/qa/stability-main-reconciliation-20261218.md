# Stability/current-main reconciliation — December 18, 2026

## Bounded task

Reviewed fresh main `98efad65a4713080ce1cb85a04985efc9bed3755`, all 21 open PR heads, issues #5/#66, prior PR #134 changes and passing December 17 CI. Main now includes merged Algebra 2 work (#139) and a later homepage wording change. Open draft heads are unchanged. Do not modify the separate Algebra 2 branch.

On separate branch `fix/stability-current-main-dec18`, merge current main **into the stability draft**, not the reverse. Resolve two actual conflicts:

- `public/lesson.js`: retain diagnostic report/persistence imports and original-owner safeguards from the stability branch **and** all four reciprocal graph/interval imports from main. Automatically merged reciprocal question/grading UI stays behind the existing lesson access check.
- `package.json`: union both sets of syntax checks, and include both `test/**/*.test.mjs` and `tests/**/*.test.mjs` in the standard suite. No dependency change.

Other incoming course, graph, style, workflow and regression files are preserved. Main's course files and homepage are unchanged by reconciliation. This adds no new instructional cycle or TEKS completion claim.

## Regression checks and executed evidence

- Fresh main **564/565**: only failure is a stale launch-page assertion requiring “Algebra 2 is ready” after main intentionally changed it to “Algebra 2 is here.” Initial reconciled candidate **1357/1358** has the same failure.
- Update that assertion to require the current heading, “48 Texas topics mapped” and “more still being added”; explicitly reject the former readiness heading. Preserve Algebra 1 section and course-link assertions. No production homepage content change.
- Add two integration tests: both test directories/all six critical progress-and-Algebra-2 syntax checks remain in standard commands; diagnostic persistence and reciprocal imports resolve to actual exports. First new-test run **1359/1360** exposed an overly strict test assuming `reciprocalInterval` was a function; it is an exported frozen object. Correct the test to verify the required export exists. No application change for this harness error.
- Final full candidate **1360/1360**, zero failures/skips. Focused integration/Tutor ownership/lesson runtime/actual server roundtrip/course DOM **58/58**.
- `npm run check`, new-test syntax and `git diff --check` pass.
- Mathematical checks **21/21**: Test Prep keys, Quick Check, parent functions, reciprocal interval and square-root transformations. Existing runtime tests retain Algebra 1 ownership and diagnostic behavior. Not a full course audit.
- Actual server roundtrip uses whitelisted synthetic Auth/PostgREST upstream and dummy credentials; confirms history, original-owner recovery, queued evidence and other-account isolation without real customer/database operations.
- Exact-head Node/Chromium CI and Vercel preview evidence are recorded in PR #134 after publication. Browser tests use synthetic dependencies, not real account/physical-phone proof.

## Safety, limitations and release gate

Only a separate draft branch is updated; no merge to main or production deployment, billing/prices/Stripe entitlement/secrets/RLS/schema/dependency or real student-record changes. Existing untracked package lock excluded. Auth policies are not relaxed. The cumulative stability diff still contains prior reviewed-in-preview functionality, not newly published production features.

Main's existing non-heading marketing metadata is outside this bounded conflict reconciliation and is not certified as an audited curriculum claim. Mapped coverage and authored banks do not establish complete instruction, remediation, reassessment or durable mastery.

Hosted Supabase/JWT/refresh/RLS durability, real sign-out/in, cross-device/physical-phone and Stripe lifecycle are not established by synthetic tests. Next: authorized preview new/existing-account journeys, completion/retry/history → sign-out/in → second device/physical phone, preserving existing data. Issue #5's three consecutive complete journeys, formal review and explicit owner approval remain release gates.
