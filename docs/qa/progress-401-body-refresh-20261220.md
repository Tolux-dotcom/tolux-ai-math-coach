# Direct progress save: stalled 401 body — December 20, 2026

Reviewed unchanged main `98efad65a4713080ce1cb85a04985efc9bed3755`, all 21 open PR heads, issues #5/#66, prior fixes and successful exact-head December 19 CI. Separate branch `fix/progress-401-body-refresh-dec20` starts at PR #134 `1536f974ed316b11fb8cfa057c6d06efea87bc71`.

## Bounded defect/fix

The shared Practice/Tutor/owned-diagnostic saver awaited JSON even for HTTP 401. A stalled unauthorized body consumed the request deadline before the existing refresh path could run, unnecessarily leaving a recoverable result queued. Skip JSON only for status 401; status alone selects the existing single same-owner refresh/retry. Successful bodies still require bounded parsing and exact saved-evidence confirmation. Other statuses retain their current body handling. This is not an authentication-policy change or an extra retry.

## Executed evidence

- Nine new source-importing tests **0/9 before → 9/9 after**: three module types × successful original-owner refresh/other-owner refresh rejection/repeated 401. Assert zero unauthorized-body reads, one refresh only, correct tokens, identical report bodies, queue preservation for failures and later original-owner recovery.
- Actual helper → local server/Supabase SDK → whitelisted synthetic upstream: invalid synthetic token produces actual 401, transport wrapper models a stalled error body; original-owner refresh produces one 50% owner+completion row and clears pending data. Second account cannot read it. No real project, session, database or customer operation.
- Focused HTTP/session-deadline/server **40/40**. Full candidate **1406/1406**, zero failures/skips. Fresh main **564/565** retains the same obsolete homepage assertion already corrected in this draft December 18.
- Syntax, new/changed-test syntax and whitespace checks pass. Math **21/21** (Test Prep keys/Quick Check/parent functions/reciprocal/square-root). No graders/keys/instruction changed; not a full course audit.
- Exact published-head CI and preview evidence recorded in PR #134 after publication. Browser smoke uses synthetic dependencies and does not specifically inject stalled 401 bodies; new direct-source/server tests do.

## Safety and release limits

No main merge/production deployment, billing/prices/Stripe entitlement/auth-policy/RLS/schema/secrets/dependency or real student-record changes. Existing untracked lock excluded. Same-completion queue, private report snapshot, original-owner checks, one 401 retry and session/HTTP/body deadlines remain intact. No completed instructional cycle added; catalog mapping is not complete instruction.

This does not eliminate network failure, cancel Supabase SDK work or provide an end-to-end timeout cap. Synthetic checks do not establish hosted JWT/refresh/RLS/Supabase durability, real sign-out/in, cross-device/physical-phone or Stripe lifecycle. Next: authorized preview expired-token save/retry/history, sign-out/in and second device/phone, preserving existing data. Issue #5's three complete new/existing-account journeys, formal review and explicit owner approval remain release gates.
