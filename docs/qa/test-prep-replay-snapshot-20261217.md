# Test Prep later-entry replay snapshots — December 17, 2026

## Inspection and bounded scope

Reviewed main `7fc645ba965839d73cf2189f5858897eccbf477d`, all 21 open PR heads, stabilization issue #5 and deferred roadmap #66, prior PR #134 evidence and successful December 16 Node/browser CI. Open PR heads remain unchanged. Separate Algebra 2 branch advanced to `e5cbe0d` and is untouched.

Branch `fix/test-prep-pending-snapshot-dec17` starts from PR #134 head `0a25442e0786216650ed9a7a5b4a64fe7f5b9f5b`. The shared direct-save helper and dashboard replay were fixed previously; this change covers the **separate Test Prep array-queue replay** only.

## Defect and implementation

`flushPending` reads a batch once. While an earlier completion awaits network/identity checks, a later entry can be changed or removed. Although acknowledgement removal already preserves changed reports, the loop could still POST the old later snapshot, temporarily writing stale evidence to account history.

Immediately before each batch entry, reread the original owner's queue and require both the same completion ID and identical serialized report. Skip missing/changed entries and unreadable/non-array queues. A subsequent replay reads the replacement as a fresh snapshot. Existing owner/session checks, one 401 retry, 400 continuation, acknowledgement matching, queue capacity and local-save behavior remain unchanged.

## Executed verification

- New source-executing VM matrix **3/39 before → 39/39 after**. All 36 pre-fix failures reproduce stale submissions. Quick Check/Half Test/Full Simulation × first request headers/body/final identity × changed evidence/removal/unreadable JSON/non-array replacement. Exact malformed bytes remain intact; changed valid evidence recovers on a fresh replay. Three unchanged-batch controls still submit both entries.
- Extended actual Test Prep helper → local server/Supabase SDK → synthetic upstream roundtrip: replacement is installed during first write; stale second report creates no server row; fresh replay creates exactly one 80% row, empties the queue and remains invisible to another account. Synthetic credentials and host/method/path whitelist; no real project or customer writes.
- Focused replay/persistence/actual-server tests **158/158**. Full candidate **1341/1341**, fresh main **548/548**, zero failures/skips.
- `npm run check`, changed-test syntax and `git diff --check` pass.
- Mathematical validation **10/10**: Test Prep answer keys, Quick Check and Algebra 2 parent-function checks. No math, keys or instructional content changed; not a full course audit.
- Exact published-head CI and preview evidence is recorded in PR #134 after publication. Retained Chromium scenarios use synthetic dependencies and do not specifically inject later-entry replacement; this new VM matrix and isolated actual-server test do.

## Limits and release gates

This is a best-effort **pre-entry snapshot check**, not atomic cross-tab compare-and-swap, a lock across later identity/network awaits, conflict resolution, server rollback or corruption repair. A new change after this check remains a separate concurrency window. A skipped entry leaves the existing partial/empty status contract intact; no new UI or migration.

No main merge/production deployment, billing/pricing/Stripe entitlement/auth/security/RLS/schema/secrets/dependency or real student-record changes. Existing untracked package lock excluded. No complete TEKS instructional cycle added; readiness diagnostic remains two A.5A prerequisite questions.

Hosted Supabase/JWT/refresh/RLS durability, actual sign-out/in, cross-device/physical-phone and real Stripe lifecycle remain unverified by these synthetic tests. Next: authorized preview completion/retry/history → sign-out/in → second device/physical phone, preserving existing data. Issue #5's three complete new/existing-account journeys, formal review and explicit approval remain release gates; preview build readiness is not production readiness.
