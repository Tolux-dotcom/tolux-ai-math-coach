# Diagnostic history identity and server roundtrip — December 10, 2026

## Inspection and bounded task

Main remains `7fc645ba965839d73cf2189f5858897eccbf477d`. Reviewed all 21 open PR heads, issues #5/#66 and prior draft #134 work. Separate Algebra 2 branch advanced; it and grading PR #138 are not touched. Started isolated branch `test/diagnostic-server-roundtrip-dec10` from #134 head `438836fe06418bcda830ab9ee9fb30ff5d69eaa9`.

Verified December 9's completed browser job `148403067510` (run `48332096246`): **36/36 passed**, including six actual readiness lesson-page cases at desktop/narrow widths. Earlier failed harness assertions and the repaired real overlay parse error remain documented. This historical browser evidence is not a new run or real-account QA.

## Reproduced defect and repair

New real-server/SDK diagnostic roundtrip tests found that two successfully saved original-owner diagnostic completions with distinct IDs but identical timestamp, score, label and duration were collapsed by the account-history transformation. The second saved record existed in synthetic upstream storage but was absent from history. A new direct unit case reproduced this independently.

For identified `diagnostic-` activities, deduplicate by module + saved client completion ID, as already done for Test Prep. Duplicate projections of one completion still render once. Unidentified legacy diagnostics and other lesson summary deduplication are unchanged. No stored records are deleted, rewritten, migrated or recovered by this read-time change.

## New executed coverage

Added three history unit tests (distinct identified attempts, duplicate projection, legacy fallback) and four diagnostic subtests to the existing actual-server/SDK fixture:

- first-attempt evidence and 50% score survive the real save/acknowledgement/history path after simulated sign-out and fresh session data;
- failed upstream write preserves the original completion; switched account sends no request; restored owner retries the identical payload and produces one saved row;
- signed-out diagnostic stays device-only after later sign-in with no pending upload or server write;
- invalid authentication returns 401 and forged owner/subscription/QA fields cannot override server-derived values.

Focused history/HTTP suite: **26/26** after fix. Before fix, both the new HTTP history assertion and direct distinct-attempt unit assertion failed. Full candidate suite: **1107/1107**, zero failures/skips. Fresh main: **548/548**. Syntax/whitespace passed. Existing explicit mathematical checks: **10/10** across Test Prep keys, Quick Check and Algebra 2 parent functions; unchanged curve regression additionally checks five symmetric points. These are not a complete curriculum audit.

Fixture uses actual persistence helpers, `server.mjs` and installed Supabase SDK over loopback; child-only Auth/PostgREST responses are synthetic and restricted to whitelisted dummy project, paths, methods and keys. No upstream fetch fallback. Real customer/student credentials and production data are never used. The synthetic owner+completion storage validates emitted conflict behavior, not actual Postgres constraints or durable hosted storage.

## Release limitations and next action

No main merge/production deployment, prices, billing policy, auth/entitlement policy, secrets, schema/RLS, curriculum or answer-key changes. This is the existing two-question A.5A diagnostic, not a comprehensive Algebra 1 diagnostic or a newly completed TEKS instructional cycle.

Next: authorized preview diagnostic → account history → sign-out/sign-in → second device, including guest isolation and original-account retry. Real JWT validation, hosted Supabase durability/RLS, physical phone and Stripe lifecycle remain unverified here. Issue #5's three full new/existing-account journeys and formal review/approval remain release gates. Exact current CI and preview evidence belong in PR #134.
