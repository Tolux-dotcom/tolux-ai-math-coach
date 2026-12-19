# Direct-save private report snapshot — December 19, 2026

Reviewed main `98efad65a4713080ce1cb85a04985efc9bed3755`, all 21 open PR heads, issues #5/#66, prior fixes and successful exact-head December 18 CI. Heads/main are unchanged. Separate branch `fix/progress-report-snapshot-dec19` starts from PR #134 `b69ac1444cca7bdc35dd60b63f57c034baa492c6`.

## Defect and bounded fix

The direct Practice/Tutor/owned-diagnostic saver captured local JSON bytes but retained the caller's report object across session/HTTP/body/refresh awaits. Mutations could change the uploaded completion/score/nested item evidence or cause a valid acknowledgement to fail comparison against changed evidence. That breaks correspondence with the original queued report.

Serialize and deserialize the report once before any storage or session work. Use that private JSON snapshot for owner/key derivation, both POST attempts, acknowledgement comparison and existing exact-byte local reconciliation. The caller object remains mutable and unmodified by the saver. JSON serialization failure returns unsynced/no queue without touching existing storage or making an account/network request. No new validation/grading policy or report-field normalization is introduced beyond the existing JSON wire representation.

## Executed evidence

- New imported-source tests **9/35 before → 35/35 after** (26 reproduced failures): three module types, initial session/headers/body/401 refresh/final identity, summary/completion-ID and nested-array mutations, unchanged controls, circular/BigInt failure preservation. Verify original-owner token, identical original evidence in every POST, original saved score and correct pending cleanup.
- Actual helper → local server/Supabase SDK → whitelisted synthetic upstream: mutate caller score to 100% and first-attempt flag during session lookup; server stores the original 50% and original per-item evidence, clears original pending report, and denies other-owner visibility. No real project/customer writes.
- Focused snapshot/reconciliation/confirmation/server **141/141**. Full candidate **1396/1396**, zero failures/skips. Fresh main **564/565**, same stale homepage assertion already corrected only in this draft on December 18.
- `npm run check`, changed-test syntax and `git diff --check` pass. Mathematical checks **21/21** (Test Prep keys/Quick Check/parent functions/reciprocal/square-root); no keys or graders changed and not a full course audit.
- Exact-head Node/Chromium CI and preview evidence recorded in PR #134 after publication. Retained browser cases use synthetic dependencies and do not specifically mutate caller reports; new Node/actual-server tests cover that condition.

## Safety and remaining gate

No main merge, production deployment, billing/prices/Stripe entitlement/auth policy/RLS/schema/secrets/dependency or real student-record changes. Existing untracked package lock excluded. No complete TEKS instructional cycle added; mapped/authored catalog entries are not certified complete instruction.

Private JSON copy is not atomic storage locking, server-side grading, conflict resolution or a fix for all other runtime saves. Existing session/HTTP deadlines, same-owner refresh and acknowledgement rules remain. Synthetic tests cannot establish hosted JWT/refresh/RLS/Supabase durability, real sign-out/in, cross-device/physical-phone or Stripe lifecycle behavior.

Next: authorized preview completion/retry/history → sign-out/in → second device/physical phone while preserving existing data. Issue #5's three complete new/existing-account journeys, formal review and explicit owner approval remain release gates.
