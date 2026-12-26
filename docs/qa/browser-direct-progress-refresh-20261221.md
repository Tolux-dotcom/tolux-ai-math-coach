# Chromium direct-progress refresh coverage — December 21, 2026

Reviewed main `98efad65a4713080ce1cb85a04985efc9bed3755`, all 21 open PR heads, issues #5/#66, prior progress fixes and passing December 20 Node/browser CI. Main/open draft heads unchanged. Separate branch `test/browser-progress-refresh-dec21` starts at PR #134 `d3ddd3ae6b8b18f1a6f0bb8967b8931353997a8c`.

## Bounded task: close browser test coverage gap

December 20's stalled-401 fix had imported-source and actual-server synthetic coverage, but the retained 36 Chromium scenarios did not exercise that specific direct-save boundary. Add three scenarios at desktop and narrow viewport, bringing the browser suite to 42 cases:

- original-owner refresh saves the same completion after modeled stalled 401 JSON;
- another owner's refreshed session cannot POST or clear original pending evidence;
- repeated 401 refreshes only once, retains exact pending bytes and allows later original-owner recovery.

The new cases import the real `practice-progress.mjs` in Chromium, use native fetch against loopback intercepted HTTP responses and real isolated-context localStorage, verify tokens/report equality and preserve unrelated sentinel data. Session callbacks are synthetic; the 401 JSON stall is deliberately modeled by a wrapper around the native response. No claim of actual Supabase SDK refresh, live JWT validation, database durability or physical-phone UI testing.

Only the browser QA harness and this evidence record change. No application logic, auth policy, grading, curriculum, billing, dependencies or workflow changes.

## Executed evidence

- New/retained harness syntax and repository syntax checks pass; `git diff --check` passes.
- Full Node suite **1406/1406**, zero failures/skips. Focused direct-401/session/HTTP/server checks **40/40**; actual server/SDK fixtures remain whitelisted and synthetic. Mathematical validation **21/21** (Test Prep keys/Quick Check/parent functions/reciprocal/square-root); not a full course audit.
- Fresh unchanged main **564/565**, same obsolete homepage assertion corrected in this draft December 18.
- Local browser launch blocked by missing Playwright Chromium executable; no assertions ran locally and no production browser/profile was substituted. Exact-head Chromium CI execution/count and preview status are recorded in PR #134 after publication. Do not count a READY preview as browser test success.

## Remaining release gates

No main merge, production deployment, price/billing/Stripe entitlement/auth-policy/RLS/schema/secrets/dependency or real student-record changes. Existing untracked lock excluded. No completed instructional cycle added; catalog mapping does not certify complete teaching/remediation/reassessment.

These targeted helper-in-browser tests do not complete the full lesson UX journey or test real Supabase/Stripe. Next: authorized preview expired-token save/retry/history → sign-out/in → second device/physical phone, preserving existing data. Issue #5's three complete new/existing-account journeys, formal review and explicit owner approval remain release gates.
