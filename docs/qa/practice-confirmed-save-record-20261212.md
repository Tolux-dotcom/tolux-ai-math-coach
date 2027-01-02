# Confirm Practice/Tutor/diagnostic saved records — December 12, 2026

## Inspection and task

Reviewed main `7fc645ba965839d73cf2189f5858897eccbf477d`, all 21 open PR heads, issues #5/#66, prior #134 work and passing CI evidence. Main and dependency PR heads are unchanged. Other Algebra 2 work is untouched. Separate branch `fix/practice-confirmed-save-record-dec12` starts at #134 `e8d458ce153bff1232694fa40c6ff0b5cbbfa4cc`.

The shared Practice/Tutor/owned-diagnostic persistence helper accepted any truthy `activity` on HTTP success and cleared its retry queue. New tests reproduce success claims and queue deletion for an empty object, another completion/module, wrong score/label/date/duration, missing items, and changed first-attempt/misconception evidence. The separate Test Prep helper already has record confirmation; avoid changing that implementation or duplicating its feature branch.

## Exact change

Before local reconciliation/success, require HTTP 200 and the server projection's `client_completion_id` matching the submitted completion, plus module, supplied score/label/duration/completion instant and ordered per-item fields (`item_id`, `attempt_count`, `first_attempt_correct`, `hint_count`, `first_error_tag`). Equivalent timestamp formatting and additional server-derived fields are accepted. Response owner fields are not required because the real endpoint omits them. Original-owner checks, one refreshed-token retry and prior session/HTTP/body deadlines are retained.

Invalid replies retain the original queued report and return a truthful unconfirmed status. The check is client-side consistency, not server authorization, server grading or proof of database durability. Server input normalization remains authoritative. It does not migrate/rewrite/delete existing stored student records.

## Executed QA

- New regression-first matrix: **3/39 passed**, **36 failed** before fix. Covers Practice, Tutor and diagnostic module IDs; every invalid reply must preserve exact queue bytes and permit same-completion retry. Three valid cases accept a database-equivalent timestamp and server-owned flags with no owner in the projection.
- Initial full run after code fix: **1047/1153**, with 106 older fixture failures because default successes omitted the acknowledged record. Updated only default-success fixture capabilities to match the real endpoint; explicit malformed responses and ownership assertions remain unchanged. Timeout/storage/session fixtures now return server-shaped completion IDs.
- Final full candidate: **1153/1153**, zero failures/skips; fresh unchanged main **548/548**. Syntax and whitespace pass.
- Explicit mathematical checks **10/10** (Test Prep keys, Quick Check, Algebra 2 parent functions); no keys/grading/curriculum changes. Not a complete course audit.
- Actual-server/Supabase SDK roundtrip regression remains in the full/focused suites, using child-only whitelisted dummy upstreams and loopback. No real customer data, credentials, databases or payments.
- Exact-head CI/browser/preview evidence is recorded in PR #134 after completion. Browser cases use synthetic accounts/APIs; new record-confirmation matrix is executed by Node, not claimed as real-account browser QA.

## Remaining work and safety

No production deployment or main merge; no prices, billing/auth/entitlement/security policy, secrets, schema/RLS or actual student-record writes. No complete TEKS instructional cycle added. Existing diagnostic remains two A.5A prerequisite questions.

Next: authorized preview completion/retry → account history → sign-out/in → second device/physical phone, preserving existing data. Live JWT/refresh, actual hosted Supabase durability/RLS, Stripe lifecycle, issue #5's three complete new/existing-account journeys and formal review/approval remain release gates. Dashboard legacy replay uses its separate existing path and is not newly hardened by this direct-save confirmation change.
