# Dashboard pending-replay session deadlines — December 13, 2026

## Inspection and scope

Reviewed main `7fc645ba965839d73cf2189f5858897eccbf477d`, all 21 open PR heads, issues #5/#66 and prior #134 source/QA/CI. Main/dependency PR heads unchanged; the separate Algebra 2 branch advanced and is untouched. Separate branch `fix/dashboard-replay-session-deadline-dec13` starts from #134 `1970dbac5b4e0f50b183726604a892dc5f31c01b`.

Dashboard legacy Practice/Tutor/owned-diagnostic replay already bounded HTTP fetch/body but its SDK identity and token-refresh awaits were unbounded. A stall could prevent the replay batch from returning to the dashboard history load. This is distinct from the direct-save session deadlines and dashboard history-fetch deadlines already present.

## Exact change

Each `getSession` and `refreshSession` await inside `syncPendingLessonProgress` now has a 15-second deadline. Timers clear on success/error/timeout. On timeout, existing error handling stops this batch and leaves pending reports available for the original owner's later replay. Original-owner checks and single 401 refresh/retry remain unchanged. A late SDK result cannot resume the expired replay into more POSTs or queue deletion.

These are per-operation await deadlines, **not underlying SDK cancellation or an end-to-end dashboard deadline**. An internal refresh may finish later. A server write may have succeeded before a later identity timeout; its local completion stays queued for idempotent retry, not rolled back. Migration and success-response confirmation behavior are unchanged.

## Executed QA

- Regression-first new matrix: **0/21** before fix (independent watchdog detects stranded replay); after fix **21/21**.
- Seven stalled positions × three module types (Practice, Tutor, diagnostic): initial identity, post-save identity, final identity, 401 refresh, before-retry identity, post-retry identity, final retried identity.
- Each test seeds two pending completions, checks unchanged queue bytes and no second-record replay after timeout, resolves the SDK result to another account late, checks no late POST/deletion/reassignment and no leaked deadline timer, then recovers both exact completions under a fresh original-owner replay.
- Focused replay/deadline/storage suite **88/88**. Full candidate **1174/1174**, fresh main **548/548**, zero failures/skips. Syntax/whitespace passed.
- Mathematical checks **10/10** across Test Prep keys, Quick Check and Algebra 2 parent functions. No keys, graders or curriculum changed; not a complete course audit.
- VM executes actual dashboard source with synthetic SDK/storage/HTTP and accelerated deadline timers. Existing actual-server/SDK loopback tests remain in full suite using child-only whitelisted dummy upstreams. No actual account/database/payment operations.
- Exact current CI/browser/preview evidence is recorded in PR #134 after execution. Retained browser cases are synthetic and do not explicitly inject these stalled dashboard SDK waits.

## Remaining work and safety

No main merge or production deployment; no pricing, billing/auth/entitlement/RLS/schema policy, secrets or actual student records changed. No new complete TEKS instructional cycle. Existing diagnostic remains two A.5A prerequisite items.

Known separate gap: dashboard replay still uses its older truthy-activity acknowledgement, not the direct-save helper's new matching-record confirmation. Next bounded reliability task: extend matching-completion confirmation to replay without losing original-owner or legacy records. Real-account preview completion/retry/history/sign-out/in/second-device/physical-phone, hosted JWT/durability/RLS, Stripe lifecycle, issue #5's three new/existing-account journeys and formal release review/approval remain gates. No production-ready claim.
