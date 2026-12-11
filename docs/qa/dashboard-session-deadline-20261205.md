# Dashboard session-wait deadlines — December 5, 2026

## Bounded change

Continue draft PR #134 on isolated local branch `fix/dashboard-session-wait-deadline-dec5`.
Reviewed current main `8b186b36dcc74d0261bf4c72355d29e2d7ab0988`, all 20 open PR
heads, issues #5/#66, previous handoff and successful December 4 CI. No competing
heads changed. Authentication/progress stability remains ahead of curriculum work.

Following the HTTP-read fix, dashboard `getSession` and `refreshSession` awaits
could still hang without reaching the existing device-activity fallback. Five new
controlled-timer cases reproduced these hangs: four lookup positions and the token
refresh after a 401. Wrap each dashboard session operation in a 15-second deadline.
Clear timers on success, SDK errors, exceptions and timeout. A timed-out operation
cannot continue this refresh into a history request or account-success render.

Preserve live original-owner checks, post-history verification, refresh-sequence
protection, exactly one 401 refresh/retry and existing fallback copy. A new normal
dashboard refresh can recover. No automatic sign-out, token replacement, permissions
change, guest attribution or bypass of server authentication/entitlement introduced.

## Executed evidence

- Dashboard deadline tests **15/15**, including **8 new cases**: four stalled lookup
  positions, stalled refresh, session error/exception and refresh error.
- Combined dashboard/persistence **119/119**, including retained owner-switch,
  expired-token, sign-out, exact-payload and queue-preservation assertions.
- Full Node suite **690/690**; fresh unchanged main **534/534**; zero failures/skips.
- `npm run check`, changed-test syntax and whitespace passed.
- Explicit mathematical/answer-key validation **5/5**. No keys or grading changed.
- Exact commit, CI evidence and preview link recorded on PR #134.

New tests execute the actual dashboard function in a VM with synthetic SDK responses,
controlled 15-second timer callbacks, and storage forbidden to mutate. Late lookup
identity/refresh resolution cannot cause additional history requests or stale success;
later normal refresh succeeds. Retained server/SDK integration tests use intercepted
dummy upstreams, not hosted data. No account, database or payment changes performed.

## Important limits and remaining work

This bounds the dashboard's await, **not cancellation of the underlying SDK call**.
An SDK refresh may still complete internally later; this code neither rolls back nor
overrides SDK session storage. Subsequent normal refresh rechecks the live owner.
There is no new Retry button. Each operation has its own deadline, not a shared
end-to-end refresh deadline. Legacy lesson replay and the preceding replay batch can
still delay loading; their writes/ownership logic are outside this change.

VM tests are not real Supabase authentication/JWT/RLS, durable hosted progress,
dashboard browser, physical-phone or cross-device proof. Retained browser CI exercises
existing Test Prep scenarios, not specifically these new dashboard auth deadlines.
Next bounded task: audit legacy replay delays with owner-preservation tests. Real
preview completion/backend history/sign-out/in/second device/physical phone, issue
#5's three full journeys, dependency reconciliation and formal review remain gates.

No merge, production deployment, secrets/prices/billing/security-policy or student-data
mutation. No complete TEKS instructional cycle authored.
