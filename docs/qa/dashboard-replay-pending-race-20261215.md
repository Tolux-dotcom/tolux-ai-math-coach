# Preserve replacement pending reports during replay — December 15, 2026

## Inspection and bounded task

Reviewed main `7fc645ba965839d73cf2189f5858897eccbf477d`, all 21 open PR heads, issues #5/#66 and prior #134 source/QA/CI. Main and dependency PR heads unchanged; separate Algebra 2 branch advanced and is untouched. Separate branch `fix/dashboard-replay-pending-race-dec15` starts at #134 `f4c2b7a1c07504a5bc3a65979594f1315b00faf1`.

Matching a server acknowledgement to a replay snapshot did not protect a newer report subsequently stored under the same pending key. The old response could remove replacement evidence, another owner's replacement or even unreadable replacement bytes. A later batch entry could also be submitted from a stale snapshot.

## Change

Capture the exact serialized pending value with its parsed report. Skip a batch entry if its bytes have changed before replay submission. After existing HTTP-200/matching-record/original-owner checks, remove the pending key only if its current bytes still equal the captured value. Changed/malformed/other-owner replacements are left untouched for a subsequent correctly owned replay or recovery. Unchanged whitespace-formatted records still clear successfully.

This is a best-effort synchronous Web Storage check, **not an atomic cross-tab compare-and-swap or distributed transaction**. It does not cancel/roll back a server write, repair corrupted bytes, reassign owners, or change the direct-save helper's reconciliation path. Existing migration, authentication, acknowledgement and timeout rules remain unchanged.

## Executed evidence

- Regression-first **3/33**; 30 stale-response/stale-batch cases failed before fix. After fix new matrix **33/33**.
- Practice/Tutor/diagnostic module types × headers/body/final-identity response phases × changed evidence/other owner/unreadable replacement. All retain exact replacement bytes; changed same-owner evidence retries successfully, other-owner/malformed data is not resubmitted under the original account. Three stale-later-batch tests verify no old-version POST; three unchanged whitespace cases verify ordinary success.
- Focused race/confirmation/storage/session replay **122/122**. Syntax/whitespace and explicit mathematical checks **10/10** passed. Fresh main **548/548**. No keys/graders/instruction changed; not a complete course audit.
- Initial full run during unusually slow local execution: **1240/1241**, one unchanged Full Simulation child-server startup watchdog failed before its eight subcases could run. Isolated unchanged HTTP suite passed **9/9** without edits. Full rerun/CI evidence is recorded in PR #134; no timeout/assertion was weakened.
- New VM tests execute actual dashboard functions with synthetic sessions/storage/HTTP; existing server/SDK loopback tests remain in full suite with whitelisted dummy upstreams. No real credentials, accounts, database or payments involved.

## Safety and release limits

No main merge or production deployment, prices/billing/auth/entitlement/security/RLS/schema policy, secrets or real student records changed. No new completed TEKS cycle; readiness check remains two A.5A prerequisite questions.

Next: authorized preview completion/retry/history → sign-out/in → second device/physical phone, preserving prior data. Hosted JWT/refresh and Supabase durability/RLS, Stripe lifecycle, issue #5's three complete new/existing-account journeys and formal review/approval remain release gates. No production-ready claim.
