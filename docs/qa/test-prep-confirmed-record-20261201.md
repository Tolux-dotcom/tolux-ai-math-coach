# Test Prep confirmed-save record — December 1, 2026

## Scope and defect

Continue draft PR #134 on isolated local branch `fix/test-prep-confirmed-save-record-dec1`.
Main remains `8b186b36dcc74d0261bf4c72355d29e2d7ab0988`; reviewed open issues #5/#66,
all 20 open PR heads, the prior PR #134 history and its successful CI before editing.
This addresses progress reliability, not curriculum expansion or production rollout.

Previously both direct save and replay accepted any response with `ok: true`.
A 200 containing no record, a different completion or a different score therefore
cleared the retry queue and could show the dashboard-saved message. Twenty-four
new direct/replay cases failed before the fix; the compatible timestamp case passed.

`assessment-progress.js` now confirms the existing `/api/lesson-progress` contract:
HTTP 200 and `activity` matching completion ID, module, completion instant, mastery
label/score, duration and each ordered item record. Timestamp formatting differences
and extra server fields are allowed. No user ID is expected in the response because
the existing server projection omits it; existing live-session ownership checks
before and after the request remain unchanged. This is a consistency check, not a
replacement for server authentication/authorization or server-side grading.

JSON parsing and confirmation run inside the existing 15-second request deadline.
Non-200 success responses, invalid/missing JSON, mismatched records and stalled
bodies cannot acknowledge or remove queued reports. Late JSON resolution cannot
clear a timed-out report. The same completion ID/payload is retained for retry;
server upsert idempotency is unchanged. No storage schema or stored data migration.

## Executed local evidence

- Syntax: `npm run check`, changed test and browser harness syntax checks passed.
- Focused persistence: `node --test test/test-prep-progress.test.mjs`: **104/104**.
- Full suite: `npm test`: **662/662**, zero failures/skips.
- Fresh unchanged main: **534/534**, zero failures/skips.
- Mathematical answer-key checks: `node --test test/test-prep-answer-keys.test.mjs test/staar-quick-check.test.mjs`: **5/5**. Math/content/grading unchanged.
- Whitespace: `git diff --check` passed.

Updated old synthetic successful-response fixtures to return the actual saved-record
contract instead of empty bodies. Existing offline, refresh, ownership, concurrent
queue replacement and recovery tests remain passing, without relaxed assertions.

The browser harness retains the prior 26 cases and adds an HTTP-200/wrong-completion
case at desktop and narrow viewports: truthful queued message, visible Retry,
unsaved-result Retake warning, then exact-payload retry and confirmed queue removal.
Browser execution evidence and exact preview commit/link are recorded in PR #134.
Local Chromium remains unavailable under the previously observed executable/download
restriction; no repeat download or access-control bypass attempted.

## Safety, limitations and remaining gates

All test accounts, API responses and browser storage are synthetic. Existing actual
server/SDK HTTP tests use intercepted dummy upstreams; no production/customer
credentials, Supabase records or Stripe transactions are used or mutated. No auth
policy, entitlement policy, prices, dependencies, RLS, secrets or server API changed.

Neither a matching response nor browser CI proves durable real Supabase storage,
cross-device persistence, physical-phone UX, actual account lifecycle or payments.
Real preview account/backend-history/sign-out/in/second-device QA, issue #5's
three consecutive complete journeys and formal review remain release gates.
Other draft dependencies remain unmerged. No complete TEKS instructional cycle added.

Prior PR body/history is preserved in `test-prep-pr134-history-through-20261130.md`
to keep the active PR handoff short and within platform limits.
