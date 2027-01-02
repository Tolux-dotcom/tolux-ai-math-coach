# Practice/Tutor/diagnostic save session deadlines — December 11, 2026

## Inspection and scope

Reviewed main `7fc645ba965839d73cf2189f5858897eccbf477d`, all 21 open PR heads, issues #5/#66, prior #134 evidence and source. Main and open dependency heads are unchanged; the separate hourly Algebra 2 branch advanced and is untouched. Started isolated branch `fix/practice-session-wait-deadline-dec11` from #134 head `4ebf4247a310ec57b209ddfdcc15524d5f8da91d`.

The shared `persistPracticeCompletion` helper bounded HTTP fetch/body reads but not its session reads or token refresh. A never-settling SDK call at any owner confirmation could strand the completion UI indefinitely. This helper serves Practice, Tutor and owned readiness diagnostic saves; it is separate from Test Prep's persistence implementation.

## Change

Bound each original-owner session/refresh await with the helper's existing timeout setting (15 seconds by default). A timeout enters existing unsynced/queued-or-unsaved status handling, leaving the original completion available for a subsequent retry. Timers clear on resolution, rejection or timeout. No identity is inferred after timeout; no additional POST or local reconciliation can resume from that expired await. Existing same-owner checks and one 401 refresh/retry are unchanged.

This bounds awaits, **not cancellation of Supabase SDK operations or a total save deadline**. SDK refresh may internally finish later. A separate retry checks the live original account again. An acknowledged server write followed by a session timeout remains unconfirmed locally and queued for idempotent retry; this does not claim that the server write was rolled back.

## Executed evidence

- Regression-first: **0/7** new cases passed before fix; all stranded at the independent test watchdog.
- After fix: focused session/HTTP timeout/actual server roundtrip **26/26**; seven new cases pass.
- Six stalled positions: initial session, post-first-save owner check, final owner check, 401 refresh, post-retry owner check and final retried check. Verify unchanged completion bytes, no additional POST or queue clearing after late other-account resolution, and successful exact-completion retry with the original account.
- Seventh case: no recoverable-queue claim when storage is unavailable.
- Full suite **1114/1114**, fresh main **548/548**, zero failures/skips; syntax and whitespace passed.
- Explicit mathematical checks **10/10** (Test Prep keys, Quick Check and Algebra 2 parent functions); no grading/keys/course content changed. Not a complete course-key audit.
- Existing actual-server/SDK tests query only child-intercepted whitelisted dummy upstreams. No production credentials, database or payments involved. Current exact-head CI/browser/preview evidence is recorded in PR #134 after execution.

## Safety and release gates

No main merge, production deployment, secrets, prices, billing/auth/entitlement/RLS/schema policy or stored student records changed. No new curriculum or completed TEKS instructional cycle. The existing readiness diagnostic remains two A.5A prerequisite questions.

Await deadlines do not establish hosted Supabase durability, real JWT/refresh lifecycle, actual browser sign-out/sign-in, cross-device or physical-phone behavior. Next: authorized preview original-account save/retry/history → sign-out/in → second device/phone. Issue #5's three full new/existing-account journeys and formal review/approval remain release gates.
