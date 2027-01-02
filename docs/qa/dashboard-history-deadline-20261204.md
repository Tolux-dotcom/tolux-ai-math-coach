# Dashboard history-read deadline — December 4, 2026

## Scope

Continue draft PR #134 on isolated local branch `fix/dashboard-history-read-timeout-dec4`.
Reviewed unchanged main `8b186b36dcc74d0261bf4c72355d29e2d7ab0988`, all 20 open PR
heads, issues #5/#66 and prior successful CI. No competing heads changed.

`refreshDashboardProgress` previously awaited history fetch and JSON parsing without
a deadline. Either could stall indefinitely without entering the existing truthful
device-activity fallback. New controlled-timer tests reproduced both stalls before
the fix. The HTTP history read now has a 15-second deadline covering fetch plus
response JSON. Timeout aborts the request and enters the existing fallback message.
Late headers/body cannot render a stale account result after timeout. Timers clear
on success and errors. A later normal dashboard refresh can retrieve history again.

401 responses skip unusable error bodies, preserving the existing single refresh
and retry. Each HTTP attempt has its own deadline. Existing live-account checks and
refresh-sequence/sign-out protection remain. No server/auth policy, subscription,
progress-save/replay, storage schema, pricing or billing behavior changed.

**This is not an end-to-end dashboard refresh deadline.** Session lookup/refresh,
legacy lesson replay and the preceding replay batch are outside this bounded change
and can still delay reaching the history read. No new retry button was added; normal
dashboard refresh/reload invokes the flow again. This does not recover never-saved
records or establish backend durability.

## Executed local evidence

- New VM tests **7/7**: stalled headers/body, late responses and recovery; unreadable
  401 body with one retry; network/malformed JSON cleanup; successful timer cleanup;
  and a stale timeout after a newer signed-out view.
- Combined dashboard/persistence tests **111/111**; existing ownership, expired-token,
  sign-out, exact-payload and storage-preservation assertions remain passing.
- Full Node suite **682/682**; fresh unchanged main **534/534**; zero failures/skips.
- `npm run check`, changed test syntax and whitespace passed.
- Explicit math/answer-key checks **5/5**; no mathematics or grading changed.
- Exact published commit, CI outcomes and preview URL recorded on PR #134.

VM tests execute the actual dashboard function with synthetic sessions/responses,
controlled deadline callbacks and storage that throws on mutation. They make no
network/backend/payment calls. Retained actual-server/SDK tests use intercepted
dummy upstreams. Browser CI retains prior scenarios but does not specifically test
the dashboard timeout; no actual account or physical phone exercised.

## Remaining release gates

Real-account preview completion/history/sign-out/in/second device/physical-phone QA,
issue #5's three consecutive full new/existing-account journeys, dependency
reconciliation and formal review remain outstanding. Follow up with a bounded audit
of session and legacy-replay waits before claiming the whole refresh is resilient.
Production, secrets, prices, customer charges and student data remain untouched.
No merge, production deployment or complete TEKS instruction authored.
