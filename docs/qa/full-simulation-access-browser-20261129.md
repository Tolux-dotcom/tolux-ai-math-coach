# Full Simulation access browser matrix — November 29, 2026

## Scope and inspection

Tests/docs-only continuation of draft #134 on isolated local branch
`test/full-simulation-access-browser-nov29`, based on published
`20b3cd57da369cf0366a65145c34842d692ee8a1` and its identical local tree.
Inspected main `8b186b36dcc74d0261bf4c72355d29e2d7ab0988`, issues #5/#66,
20 open PRs, existing tests and prior draft evidence. Main/draft heads unchanged.
No application, dependency, workflow, entitlement or authentication-policy changes.

## Added browser coverage

Six new access cases at each 1280x900 and 390x844 viewport extend the existing
twelve progress scenarios to twenty-four intended scenarios. Uses the real page,
runner, subscriber-access helper and 50-question assembly, with synthetic SDK/API:

- Signed-out: sign-in message; no entitlement request and no assessment start.
- Free: synthetic 403/upgradeRequired displays the subscription gate; no start.
- Subscriber: hold the first entitlement response; assert disabled Checking access
  button and hidden runner, then allow the response and require Question 1 of 50.
- Expired token: 401 followed by one synthetic refresh, then a fresh-token request
  and allowed start. Exact old/fresh token order and refresh count are asserted.
- Offline request and malformed 200 JSON: fail closed, show verification failure,
  restore the start button and leave the runner hidden.
- Each denied/failure case then receives a valid synthetic sign-in/allow response;
  another click must issue a fresh check and start rather than remain wedged.

All cases assert no progress/billing API calls, no browser-storage writes, no page
exceptions and no unexpected external requests. Previous twelve scenarios retained.

## Verification

- Local harness syntax, `npm run check` and whitespace checks passed.
- Node suite **623/623 passed**; fresh main worktree **534/534 passed**.
- Explicit mathematical notation/Test Prep answer-key/Quick Check checks
  **7/7 passed**. No math content, scoring, answer key or curriculum changed.
- The existing read-only/no-secrets Chromium CI job must execute the new cases;
  actual result/logs and preview status are recorded on PR #134 afterward. Browser
  coverage is not inferred from the Node count or syntax checks.
- Local browser remains unavailable under the previously observed missing binary/
  download restriction; no repeat download or restriction changes attempted.

## Safety and limits

Assets are served on loopback; SDK and entitlement responses are synthetic and
unexpected external requests are blocked. This tests UI response to API decisions,
not server authorization, real Supabase tokens/RLS, subscription reconciliation,
cancelled-account status or actual Stripe lifecycle. No account/payment/database
mutation or live customer data. Starting the synthetic full test is not completing
it or proving its result persistence. Narrow viewport is not physical-phone QA.
Deadline/stalled-body behavior retains separate existing VM coverage; this browser
matrix does not wait out the production 15-second deadline.

Next: actual preview free/subscriber/cancelled/expired-token access, real backend
history after completion/sign-out/in and on a second device/physical phone, then
issue #5's three-pass full journey and formal review. Draft dependencies remain.
No merge, production deployment, prices/billing/secrets/security-policy changes,
student-data mutation or complete TEKS instructional cycle authored.

Docs checked November 29: https://supabase.com/changelog.md and
https://supabase.com/docs/reference/javascript/auth-refreshsession.
