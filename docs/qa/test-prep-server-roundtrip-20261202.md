# Test Prep server roundtrip QA — December 2, 2026

## Bounded scope

Tests/docs only, continuing draft PR #134 on isolated local branch
`test/test-prep-server-roundtrip-dec2`. No application, workflow, dependency,
authentication, entitlement, schema, pricing or billing change.

Reviewed current main `8b186b36dcc74d0261bf4c72355d29e2d7ab0988`, all 20 open PR
heads, open issues #5/#66, the December 1 PR handoff and successful Node/browser CI.
No other head changed. Continue existing draft rather than duplicate its work.

## What executes

The real `public/assessment-progress.js` helper executes in a Node VM with synthetic
client sessions/local storage. Its requests reach the real `server.mjs` over loopback.
The server uses the installed Supabase SDK. A child-process-only interceptor provides
in-memory synthetic Auth/PostgREST responses, never an external fetch fallback.
The child inherits only PATH and explicit dummy environment values. No hosted
project, real credentials, student records, payment API or browser is used.

Six scenarios plus their parent test (**7/7**) verify:

- Missing/invalid tokens cannot GET or POST progress or reach privileged storage.
- Quick Check, Half Test and Full Simulation reports pass normalization/upsert,
  satisfy the client’s matching-activity acknowledgement check and appear in owner
  history after a simulated sign-out and a fresh helper instance.
- Signing out prevents replay; an unrelated account sees no owner history.
- Client-supplied owner/subscription/QA fields cannot override server identity or
  server-derived flags. The same completion ID under two accounts remains separate.
- Repeated writes use the actual SDK’s `user_id,client_completion_id` conflict key
  with merge-duplicates preference; the synthetic store contains one owner row.
- A simulated write failure preserves the exact pending report. Another account
  cannot replay it; the original account retries the same payload and sees history.

The interceptor rejects unrecognized origins/methods/paths and verifies dummy key
separation. Reads require an explicit recognized owner predicate. Only synthetic
lesson-completion upserts are allowed; no delete path exists. Child cleanup runs
even on assertion failure.

## Executed evidence

- Focused server roundtrip: **7/7**.
- Full Node suite: **669/669**, zero failures/skips.
- Fresh unchanged main: **534/534**, zero failures/skips.
- `npm run check`, syntax of both new modules and whitespace checks passed.
- Mathematical validation: **5/5** across `test/test-prep-answer-keys.test.mjs`
  and `test/staar-quick-check.test.mjs`. No mathematical content/grading changed.
- Exact published commit, CI execution and preview URL are recorded in PR #134.

## Limits and release gates

This is protocol integration coverage, NOT evidence of real sign-in, JWT validation,
Postgres constraints, RLS, durable hosted storage, cross-device/browser persistence,
Stripe lifecycle or physical-phone UX. Synthetic idempotency verifies the emitted
conflict contract; it cannot validate the actual deployed database constraint.
The tests do not run the full dashboard UI. History deduplication remains unchanged;
separate synthetic attempts use distinct completion timestamps.

Next: authorized real preview account → completion → backend history → sign-out/in
→ second device → physical phone, preserving all prior data. Issue #5's three-pass
new/existing-account full journey, dependency reconciliation and formal review remain
production release gates. No merge, production deployment, secrets or customer data
changed. No complete TEKS instructional cycle authored.
