# Access denials must not be graded attempts — December 25, 2026

## Scope

Follow-up to December 23–24: the access handler also emits an error heading
`Unable to continue` with a server error or the fallback `Please try again.`
The nine recently guarded help overlays still classified that text as a wrong
answer, disclosed solutions and locked inputs. Extend their existing exact
error-heading allowlist to this access-failure heading. The server denial is
still denied; no entitlement, grading, billing or owner policy changes.
The guard is intentionally narrow: `.lesson-state-error > strong` and these
two known headings. Future feedback wording/structure must update the tests.

## Evidence

- Main `98efad65`, 21 open PR heads, issues #5/#66 and prior automation inspected.
  No other open head changed; reuse draft #134 without duplicating its work.
- Actual-source VM matrix **45/54 before → 54/54 after**: nine new denial cases
  reproduced the defect; all existing connection/wrong/hint/alternate/mastery
  controls retained. These use a synthetic DOM/item, not browser proof.
- Candidate full suite **1465/1465**; main **564/565**, same stale homepage
  assertion already corrected in draft. Focused lesson/help **68/68**.
- Mathematical checks **21/21**, syntax (npm check, modified overlays and harness)
  and whitespace pass. No answer keys, graders or instructional content changed.
- Browser harness now has **64** cases: two added actual-lesson 503 denial/retry
  cases (desktop/narrow) require no reveal, enabled inputs, unchanged storage,
  no progress/payment writes, original-owner request tokens and successful
  same-page retry after recovery. The 16 overlay fixture cases each additionally
  cover access-error feedback alongside the five existing states.
- Local Chromium cannot launch (missing executable). Exact-head browser CI and
  preview results are recorded in the PR after execution, not assumed here.

## Safety and remaining release work

Synthetic session/API responses and loopback traffic only. No hosted project,
real account/Stripe transaction, production writes, secrets, pricing,
authentication/RLS/schema or dependency changes. No main merge or production
deployment. Existing local/student evidence is preserved. No TEKS instructional
cycle added; a mapped item bank is not completed instruction.

Real-account preview sign-out/in, expired-session recovery, cross-device and
physical-phone persistence remain unverified. Issue #5's three complete journeys
for new/existing accounts, formal review and explicit owner approval remain
release gates. Prefer those checks next when authorized test access is available.
