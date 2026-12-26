# Readiness diagnostic / stability reconciliation — December 9, 2026

## Scope and provenance

Inspected current main `7fc645ba965839d73cf2189f5858897eccbf477d`, all 21 open pull requests, open stabilization issue #5 and deferred roadmap #66, and prior draft QA records. Main and the open dependency heads were unchanged from the previous inspection. No production calls or student-record changes were made.

On separate branch `qa/reconcile-readiness-diagnostic-dec9`, integrate existing diagnostic draft #137 (`4ca4777bab5fc6c69e504e69e9bdbab5b38d77b0`) into stability draft #134 (`135260786991395d46101cb5b0beab6b6738fc20`). The merge is conflict-free. Retain December 8 owner-confirmed fallback deadlines, Test Prep Retry, and main's Algebra 2 graph/course content. #137 remains separate and unmerged to main.

Imported behavior: both readiness landing CTAs launch the existing two-question A.5A prerequisite diagnostic; the result uses first attempts even after correction, gives prerequisite review, and distinguishes account-confirmed, original-owner queued, device-only and unsaved outcomes. Signed-out results never queue into a later account. Dashboard readiness entries are labeled separately and isolated by owner. This is not a comprehensive Algebra 1 diagnostic or a new completed instructional expectation.

## Verification

- Combined full suite: **1098/1098**, zero failures/skips.
- Fresh main baseline: **548/548**, zero failures/skips.
- `npm run check`, browser-harness syntax, staged/unstaged whitespace checks pass.
- Mathematical checks: **10/10** across `test/test-prep-answer-keys.test.mjs`, `test/staar-quick-check.test.mjs`, `tests/algebra2-parent-functions.test.mjs`. These do not constitute an audit of every course answer key.
- Added six actual lesson-page browser scenarios (three per desktop/narrow viewport): first miss, solution review and continuation retains 50% first-attempt score and prerequisite review; guest result device-only with no upload/pending queue; original-account outage retries exact completion; switched account cannot receive earlier student's diagnostic, restored original account can retry.
- Existing 30 Test Prep/access/dashboard browser scenarios are retained, for 36 total planned cases. Matching Playwright Chromium CI is the authoritative browser execution. Local installed `/usr/bin/chromium` launcher lacks its binary; local browser download/execution is not evidence of passed QA.
- Browser workflow paths now include the lesson/diagnostic/progress/dashboard sources it actually tests.
- Initial browser CI passed the first 15 retained desktop cases, then exposed a new harness assertion expecting an exact stage title without the real runtime's question counter. Corrected the assertion to match the heading prefix and explicitly await the second diagnostic item; no application behavior or correctness assertions were weakened.
- Subsequent browser runs identified the real Batch 9 overlay's intended reveal-and-lock behavior after a wrong diagnostic response, absent from the core VM fixture. The browser now asserts that the solution is revealed and resubmission disabled, then follows the visible Continue control. It still requires 50% first-attempt scoring and exact original-owner retry. Corrected-response first-attempt preservation remains covered by existing core-runtime Node tests, not claimed as a browser interaction. Application/overlay behavior was not modified.

## Safety, limitations, next step

Real-browser QA also exposed a pre-existing parse error in `audit4-visual.js`, loaded by lesson HTML but omitted from the old syntax command. JavaScript rejects unary minus immediately before an exponentiation expression. Parenthesized the square before negation, preserving the intended downward parabola. Added tests parsing every local lesson-HTML script (except generated auth configuration) and checking the actual curve expression at five symmetric points including vertex (-1, 3). This is a graph syntax repair, not newly authored instruction or an answer-key change. Final counts and CI links are recorded in the PR.

No production deployment, merge to main, prices, billing policy, secrets, SQL/schema, stored student data, curriculum keys, or authentication policy changes. Synthetic browser API/session fixtures never access a real account or payment provider. Browser scenarios exercise the real lesson HTML/runtime, but do not prove live Supabase auth, database writes, paid entitlements or cross-device recovery. Narrow viewport is not a physical Android test. Other ongoing Algebra 2 draft work is untouched.

Before release: verify new/existing real test-account diagnostic → dashboard → sign-out/sign-in and second-device history, guest isolation, storage failure and original-account retry; complete issue #5's three consecutive journeys on desktop and physical phone and obtain review/approval. No production-ready claim is made. Attach exact-commit CI and preview evidence in PR #134 when available.
