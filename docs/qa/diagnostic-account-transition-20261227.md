# Public diagnostic identity transition — December 27, 2026

## Defect and bounded fix

The two public A.5A diagnostic items required an anonymous server confirmation,
but did not recheck identity after that response. A student could sign in while
the request/body was pending and still have the anonymous grant used to grade
the pending attempt. Add a bounded identity recheck after reading the response:
if a real session or bound lesson owner now exists, decline the stale grant and
show Account changed feedback. A fresh click uses the authenticated access path.
The new identity is bound through the existing owner check, not a new policy.

Signed-out/bridged access still requires the same two items and explicit server
confirmation. No subscription changes, wider guest access or automatic retries.
No response/attempt is graded or saved by this stale anonymous decision.

## Validation

- Reviewed main `98efad65`, all 21 open PR heads, issues #5/#66 and prior draft
  work; no conflicting head changed. Extend #134, not a duplicate PR.
- Actual-source ownership tests **25/29 before → 29/29 after**. All four new
  guest/legacy-bridge → either student identity cases fail before the fix.
  Verify denial before retry, no counted interaction, current owner binding,
  original anonymous header, fresh authenticated header and unchanged storage.
- Full, focused, math, syntax and exact-head CI results are recorded in PR after
  execution. No keys, mathematical graders or instructional content changed.
- Initial concurrent full run: **1475/1476**; existing native HTTP save-timeout
  recovery test exceeded its 200ms retry budget. Its isolated rerun passed **7/7**;
  full-suite rerun/CI results are recorded without weakening that test's assertions.
- Four added actual-lesson Chromium scenarios: guest/bridge sign-in during the
  pending access response × desktop/narrow. Require Account changed, enabled
  controls, no answer reveal/progress/payment writes, unchanged storage, then
  original/newly bound owner's authenticated same-page retry. Target total 72.
- Local browser cannot launch (missing executable). CI evidence is separate.

## Limits and release requirements

Synthetic SDK/API and loopback fixtures, not hosted Supabase sign-in events,
physical-phone QA, cross-tab compare-and-swap or server transaction guarantees.
The recheck observes current identity; a sign-in/out cycle entirely between SDK
snapshots may be unobservable. SDK/HTTP waits retain their per-operation bounds.
No main merge/production deployment, secrets, billing/prices, auth-policy/RLS,
schema/dependency changes or real student data writes. Existing evidence intact.
No completed TEKS instructional cycle added; catalog mappings are not instruction.

Next: authorized preview real-account recovery, sign-out/in and cross-device/
physical-phone progress persistence; issue #5's three new/existing full journeys,
formal review and explicit owner approval remain release gates.
