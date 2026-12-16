# Direct-save local reconciliation race — December 16, 2026

## Scope and inspection

Reviewed fresh main `7fc645ba965839d73cf2189f5858897eccbf477d`, all 21 open PR heads, open stabilization issue #5 and deferred roadmap #66, PR #134's prior changes/QA and successful exact-head CI. No overlapping open PR update was found. Separate Algebra 2 branch advanced to `a2aa21e` and is untouched.

Separate branch: `fix/direct-save-reconciliation-race-dec16`, based on PR #134 head `d7eae040e691bedb80e56077cdf9f25f4bd3cde6`. This closes the **direct-save reconciliation** gap explicitly excluded from December 15's dashboard replay fix. It does not add curriculum, change auth or widen the release scope.

## Defect and change

`persistPracticeCompletion` could confirm an older request and then unconditionally overwrite the module's latest device record and delete its pending key. New evidence, another owner's replacement, malformed replacement bytes or a second completion saved while the first was awaiting a reply could be lost locally.

Serialize the original local report once. After the existing HTTP-200, saved-record and final original-owner checks, compare each current storage value with the original serialized snapshot before reconciling that key. Module and pending keys are checked independently. Changed/deleted/unreadable values remain untouched; unchanged records still receive the server projection and pending removal.

An account-success result confirms **only the submitted completion**. It does not certify or remove replacement pending work. `pendingSaved: false` on success refers to the confirmed submission, not a global queue-empty guarantee. No UI wording or result contract changes.

## Executed evidence

- New source-importing race matrix: **3/51 before → 51/51 after**. The 48 failing pre-fix cases reproduced overwrites/deletions, not harness failures.
- Practice, Tutor and owned diagnostic modules × headers/body/final-identity replacement timing × changed evidence/other owner/unreadable/deleted bytes. Verify exact byte preservation, original-owner authorization, and later same-owner changed-evidence recovery.
- Separate tests for independently changed keys, normal confirmation, read-blocked storage and two overlapping completions resolving in reverse order.
- Added actual helper → local server/Supabase SDK → synthetic upstream roundtrip: initial server row is 50%, changed 80% device bytes remain queued; original-owner retry confirms 80% in one owner+completion row; second owner cannot read it. Upstream host/method/path whitelist remains enforced. No real project, token, database or customer operations.
- First full post-fix run **1170/1300**: 130 older success/recovery cases used write-only storage doubles without Web Storage's `getItem`. Added real Map-backed `getItem` to six shared fixtures; no assertion, auth, deadline, error-response or expected-answer changes.
- Final full candidate **1301/1301**, zero failures/skips; fresh main **548/548**. Focused direct-save race/confirmation/deadline/actual-server checks **118/118**.
- `npm run check`, changed-test syntax checks and `git diff --check` passed.
- Mathematical validation **10/10**: `test/test-prep-answer-keys.test.mjs`, `test/staar-quick-check.test.mjs`, `tests/algebra2-parent-functions.test.mjs`. No grading, keys or instructional content changed; not a full course audit.
- Exact published-head Node/browser CI and preview evidence is recorded in PR #134 after publication. Retained browser scenarios use synthetic dependencies and do not specifically inject these direct-save storage-replacement races; the new Node matrix and isolated actual-server roundtrip cover them.

## Limits, safety and next gate

This is a best-effort synchronous Web Storage check, **not atomic cross-tab compare-and-swap**, server rollback, conflict resolution or corrupted-record repair. It protects reconciliation after awaits; an explicitly invoked subsequent save still performs its existing initial writes. Existing direct-save owner binding, one 401 retry, saved-record comparator and session/HTTP/body deadlines are unchanged. Dashboard replay and Test Prep's separate queue are unchanged.

No main merge, production deployment, price/billing/Stripe entitlement/auth/RLS/schema/secrets changes, dependency upgrade or real student-record changes. Existing untracked package lock is excluded. No complete TEKS instructional cycle was added; the readiness diagnostic remains two A.5A prerequisite items.

Synthetic tests cannot establish hosted Supabase/JWT/refresh/RLS durability, real sign-out/in, second-device/physical-phone or Stripe lifecycle behavior. Next: authorized preview completion/retry/history → sign-out/in → second device/physical phone with existing data intact. Issue #5's three complete new/existing-account journeys, formal review and explicit approval remain release gates. A READY preview alone is not production readiness.
