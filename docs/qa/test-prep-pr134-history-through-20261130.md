# PR #134 historical handoff through November 30, 2026

Historical snapshot only. Dates, statuses, counts, commit IDs and links below describe
their individual runs, not current release readiness. See the active PR body and newer
QA notes for current evidence. Preserved verbatim from the prior PR body.

## November 30 — Fix Full Simulation administrator server/client contract mismatch

Commit `c05fe9b1ac0f1a3fa3a19940e2cb0d47ab5a391c`; tested/published tree `e0ac0b841af410ef9294a4ea8e68d9f2f43e03d4` matches local source. Isolated local branch `test/full-simulation-server-integration-nov30` continues this draft. Scope: **one browser authorization-contract fix plus integration/regression/browser QA and documentation**.

- Actual server/SDK HTTP tests confirmed the existing administrator response: 200/allowed:true/isSubscriber:false/isAdministrator:true. The browser incorrectly rejected it. Runner now requires 200 AND allowed:true AND a strict subscriber OR administrator boolean from that server response. No local role/metadata is consulted; existing server auth/entitlement/admin policy is unchanged.
- Eight HTTP cases execute actual server.mjs and installed Supabase SDK with a child-only fetch interceptor: missing bearer, invalid bearer, free user with forged self-upgrade metadata, subscriber, configured administrator, storage failure, missing service key and mismatched project. Assert validated identity before privileged reads, verified user_id queries, correct client key separation, no-store and no unexpected fetch/write.
- Five runner VM contract cases cover administrator/subscriber success and non-200/denied/string administrator rejection. Administrator start failed before fix; other four already passed. Added both-viewports administrator browser cases alongside existing 24, for 26 executed browser scenarios.
- Local QA: focused **25/25**, full suite **637/637**, fresh main **534/534**, explicit mathematical checks **7/7**. Syntax/new fixture/test/harness syntax and whitespace passed. **Browser CI passed 26/26 November 30, 2026**, Chromium 151.0.7922.34, including both administrator cases plus retained subscriber/free/expired-token/failure/progress cases. [Passing browser job/logs](https://github.com/Tolux-dotcom/tolux-ai-math-coach/actions/runs/46444708915/job/141938885446). Node CI (including actual server/SDK HTTP tests) and Vercel Preview Comments succeeded. Browser scenarios are separate from the 637 Node tests.
- [Exact changes, evidence, safety and limits](https://github.com/Tolux-dotcom/tolux-ai-math-coach/blob/c05fe9b1ac0f1a3fa3a19940e2cb0d47ab5a391c/docs/qa/full-simulation-server-contract-20261130.md). HTTP integration uses a real server/SDK but synthetic upstream Auth/REST results, whitelist-only dummy env and no external fetch fallback. No actual Supabase/payment/account/database data or writes.
- Limits: this does not prove real cryptographic token validation, RLS, backend entitlement/progress persistence, Stripe lifecycle, cross-device or physical-phone behavior. Local browser remains unavailable; existing read-only browser CI must verify the new cases.
- [Preview](https://tolux-ai-math-coach-ivyew1fzr-rentalzy-8415s-projects.vercel.app/test-prep.html) READY November 30 for this exact commit (target:null); may require Vercel authentication. Build success is not hosted real-account QA.
- Next/release gates: actual administrator/subscriber/free/cancelled preview sessions, completion/backend history/sign-out/in/second device/physical phone; issue #5's three-pass full journey and formal review. Other draft dependencies unresolved.
- No merge/production deployment, secrets/prices/billing/security-policy changes, customer charges, student-record mutation or complete TEKS instruction authored.

---

## November 29 — Full-page Full Simulation access matrix

Commit `3501b133f0733ac02e317eaad9bf1c1aa6050e05`; tested/published tree `caf1d244a8509a9c7b593c9d58219083b1368e64` matches local source. Isolated local branch `test/full-simulation-access-browser-nov29` continues this draft. **Tests/docs only; no application, dependency, workflow, auth or entitlement changes.**

- Added six Full Simulation cases at each desktop/narrow viewport: signed-out, free, subscriber, expired-token, offline and malformed JSON. Alongside twelve existing progress cases, twenty-four executed browser scenarios now exercise actual page/runner/helpers.
- Requires no start on denial/failure, correct sign-in/subscription/unavailable feedback, released button and a fresh successful check after synthetic recovery. A held subscriber entitlement response must keep the button disabled and runner hidden until allowed. Expired-token access must refresh once, use old/fresh bearer tokens in order and start Question 1 of 50.
- Access scenarios reject progress/payment API calls and assert no browser-storage writes, page exceptions or unexpected external requests. Previous twelve progress cases retained.
- Local QA: syntax/harness syntax/whitespace passed; Node **623/623**, fresh main **534/534**, explicit math validation **7/7**. **Browser CI passed 24/24 November 29, 2026**, Chromium 151.0.7922.34: twelve new Full Simulation access cases and twelve retained progress cases. All six access states passed at both viewports, including held-response pending UI, fail-closed denial/failure, fresh-check recovery and one-refresh expired-token success. [Passing browser job/logs](https://github.com/Tolux-dotcom/tolux-ai-math-coach/actions/runs/46274754750/job/141383376944). Node CI and Vercel Preview Comments also succeeded. Browser scenarios are separate from the 623 Node tests. Local browser remains unavailable under the earlier missing executable/download restriction, without repeat attempts.
- [Exact design, evidence and limits](https://github.com/Tolux-dotcom/tolux-ai-math-coach/blob/3501b133f0733ac02e317eaad9bf1c1aa6050e05/docs/qa/full-simulation-access-browser-20261129.md).
- Synthetic SDK/entitlement decisions do not verify actual Supabase/server authorization/RLS, cancelled subscriptions, Stripe lifecycle or backend persistence. Narrow viewport is not physical phone. Starting the 50-question runner does not verify its completion/persistence. Production deadline tests retain separate VM coverage.
- [Preview](https://tolux-ai-math-coach-ip87pbops-rentalzy-8415s-projects.vercel.app/test-prep.html) READY November 29 for this exact commit (target:null); may require Vercel authentication. Build success is not hosted real-account QA.
- Next/release gates: actual preview free/subscriber/cancelled/expired-token access, real completion/backend history/sign-out/in/second device and physical phone, issue #5 three-pass journey and formal review. Draft dependencies unresolved.
- No merge/production deployment, billing/prices/secrets/security-policy changes, student-record mutation or complete TEKS instruction authored.

---

## November 28 — Full-page browser QA for expired retries and refresh ownership

Commit `20b3cd57da369cf0366a65145c34842d692ee8a1`; tested/published tree `69243e4814d517f214904a5249d170e3ce6b7924` matches local source. Local isolated branch `test/test-prep-refresh-ownership-browser-nov28` continues this draft. **Tests/docs only; no application, dependency, workflow or authorization-policy changes.**

- Added two cases at each desktop/narrow viewport, extending eight browser scenarios to twelve executed cases. After a real ten-question completion and synthetic 503 queue, manual Retry receives 401 and invokes the actual helper's refresh/retry path through a mutable synthetic SDK.
- Same refreshed owner: require exactly one refresh, identical report across all sends, expected old/fresh token order, queue cleanup only after mocked success, truthful synced feedback, hidden Retry and no Retake warning.
- Different refreshed owner: require no follow-on POST under that identity, exact preserved stored bytes and score, Retry still available, then original-account-required feedback on another click without extra POST/refresh. Existing eight cases retained.
- Local QA: syntax/harness syntax/whitespace passed; Node **623/623**, fresh main **534/534**, explicit mathematical validation **7/7**. **Browser CI passed 12/12 November 28, 2026**, Chromium 151.0.7922.34. Both expired-retry cases logged one refresh and three identical report sends (initial failed save, expired retry, fresh-token retry); both different-owner cases logged one refresh and only the original two POSTs with no further send or storage mutation. [Passing browser job/logs](https://github.com/Tolux-dotcom/tolux-ai-math-coach/actions/runs/46154349137/job/141007575518). Node CI and Vercel Preview Comments also succeeded. Browser cases are separate from the 623 Node tests. Local browser remains unavailable under the earlier missing executable/download restriction; no repeat attempt.
- [Exact design, evidence and limitations](https://github.com/Tolux-dotcom/tolux-ai-math-coach/blob/20b3cd57da369cf0366a65145c34842d692ee8a1/docs/qa/test-prep-refresh-ownership-browser-20261128.md).
- Tests use loopback assets, synthetic SDK/session values and intercepted API responses. They do not prove actual Supabase token rotation/revocation/RLS/backend persistence, cross-device history or physical-phone operation. No real account/customer/database/Stripe data used.
- [Preview](https://tolux-ai-math-coach-qug0ra4x8-rentalzy-8415s-projects.vercel.app/test-prep.html) READY November 28 for this exact commit (target:null); may require Vercel authentication. This is build evidence, not hosted real-account QA.
- Next/release gates: actual preview expired-token retry and account-switch rejection, backend history after sign-out/in and on a second device/physical phone, issue #5 three-pass journey and formal review. Other draft dependencies unresolved.
- Draft only; no merge/production deployment, secrets/prices/billing/security changes, student-record mutation or complete TEKS instructional cycle authored.

---

## November 27 — Browser QA for owned Test Prep recovery after reload/account changes

Commit `bb33c9163e3915f37ff919108b0b7af42c38904a`; tested/published tree `9d90e80fd26e7ad47a69aa5fba4d13f9b1018c05` matches local source. Local isolated branch `test/test-prep-account-replay-browser-nov27` continues this draft. **Tests/docs only: no application, dependency or workflow changes.**

- Extended full-page Chromium harness from six to eight executed scenarios: new account-replay case at 1280x900 and 390x844. Completes ten questions, captures failed-save queue, accepts actual beforeunload warning, reloads signed-out then as another synthetic account, and finally reloads as the original account with mocked save success.
- Requires no POST or stored-byte mutation while signed-out/other-account; original account must automatically replay exactly once with identical completion ID/time/items/score. Only the acknowledged original queue may empty; local result remains unchanged. Existing six browser cases retained.
- Local QA: syntax, harness syntax and whitespace passed; Node **623/623**, fresh main **534/534**, explicit mathematical validation **7/7**. **Browser CI passed 8/8 on November 27, 2026**, Chromium 151.0.7922.34. Both account-replay cases logged zero signed-out uploads, zero other-account uploads, one exact original-owner replay and one native beforeunload warning. [Passing browser job/logs](https://github.com/Tolux-dotcom/tolux-ai-math-coach/actions/runs/46014400647/job/140557709463). Node and Vercel Preview Comments checks also succeeded. Browser cases are separate from the 623 Node tests. Local browser remains unavailable under the previously observed missing executable/download restriction; no repeat download attempted.
- [Exact test design, reproduction and limitations](https://github.com/Tolux-dotcom/tolux-ai-math-coach/blob/bb33c9163e3915f37ff919108b0b7af42c38904a/docs/qa/test-prep-account-replay-browser-20261127.md).
- Synthetic SDK account values are not real Supabase signOut/signIn. Intercepted POST success is not backend persistence; same-browser reload is not cross-device history; narrow viewport is not physical phone. No result UI restoration after reload is claimed. Tests use localhost assets, synthetic responses and blocked unexpected external requests; no real customer/database/payment data.
- [Preview](https://tolux-ai-math-coach-7oyv0i9c1-rentalzy-8415s-projects.vercel.app/test-prep.html) READY November 27 for this exact commit (target:null); may require Vercel authentication. Build success is not hosted real-account QA.
- Next/release gates: actual preview sign-in → completion → backend history → sign-out/in → second device/physical phone, issue #5 three-pass journey and formal review. Draft dependencies remain unresolved.
- No merge/production deployment, secrets/prices/billing/security policy changes, student-record mutation or complete TEKS instructional cycle authored.

---

## November 26 — Full-page browser recovery QA found and fixed visible Retry after sync

Latest commit `9a465d769688c96f44cc557691852bf2f085f4f1`, tested/published tree `dde40184a3faa9a251ad08c90ba465c23fe13c33` matches local source. Local isolated branch `test/test-prep-browser-recovery-nov26`; initial harness commit `8d88df49cec181e6319ecb788c03d873138cb51c`. **Latest scope includes one narrowly scoped application CSS fix**, plus browser harness, CI workflow, regression test and QA report.

- The first real Chromium run failed after a successful mocked save: Retry's hidden attribute was set, but shared inline-flex styling kept it visible. Added only `[data-test-prep-retry-save][hidden] { display: none; }` to preserve intended visibility. Other button styling, save logic, authorization and scoring are unchanged. [Reproducing failed run](https://github.com/Tolux-dotcom/tolux-ai-math-coach/actions/runs/45839839458).
- **Browser CI executed and passed 6/6** using Chromium 151.0.7922.34 on November 26: 1280x900 and 390x844 viewports × queued failed save/exact retry/success, missing helper and guest/device-only. Actual ten-question completion, score/report agreement, native Retake Cancel/Continue, stored-data preservation, same completion replay, queue cleanup, hidden Retry after sync and no prompt after sync all passed. No page exceptions or unexpected external requests. [Passing browser job/logs](https://github.com/Tolux-dotcom/tolux-ai-math-coach/actions/runs/45840165054/job/139979406836).
- Existing suite plus new CSS regression **623/623 passed**; fresh main **534/534**. Explicit mathematical validation **7/7**. Syntax/new-script/test syntax/whitespace checks passed. Node and browser CI succeeded. Browser cases are not included in the 623 Node tests.
- CI uses contents:read, no persisted checkout credentials or supplied secrets, pinned Playwright 1.62.1, matching Chromium, ten-minute timeout and localhost/synthetic SDK/API responses. App dependencies and existing QA workflow unchanged. The local browser runner remains blocked by a missing executable and download HTTP 403; CI evidence, not local browser success, supports the 6/6 result.
- [QA report/reproduction/limits](https://github.com/Tolux-dotcom/tolux-ai-math-coach/blob/9a465d769688c96f44cc557691852bf2f085f4f1/docs/qa/test-prep-browser-smoke-20261126.md). [Preview](https://tolux-ai-math-coach-c457jtxri-rentalzy-8415s-projects.vercel.app/test-prep.html) READY November 26 for this exact commit, target:null; may require Vercel authentication. Preview build success is not hosted end-to-end account QA.
- Limitations: synthetic POST success does not prove backend persistence. Narrow viewport is not physical phone. Native confirm tested; beforeunload/reload, real free/subscriber/expired-token, actual Supabase, cross-device history and Stripe lifecycle remain unverified. Current CI logs warn checkout/setup-node v4 target deprecated Node20 and run on forced Node24; upgrading those actions is separate maintenance, not a failing check.
- Next: real preview sign-in → completion → backend saved history → sign-out/in → second-device/physical-phone QA; complete issue #5 three-pass release gate and formal review. Other draft dependencies remain unresolved.
- Draft/preview only. Production, billing/prices, secrets, authentication policy and customer/student records remain unchanged. No merge, production deployment, charges or destructive DB operations. No complete TEKS instructional cycle authored.

--- Earlier November 26 preparation (superseded by executed CI evidence above) ---

## November 26 — Add isolated full-page browser recovery QA

Commit `8d88df49cec181e6319ecb788c03d873138cb51c`; tested/published tree `6ffb39d24c373bb659dd02f2f2304907b51782a2` matches local source. Local branch `test/test-prep-browser-recovery-nov26` continues this isolated draft. **Tests/workflow/docs only; no application-code change.**

- Added an optional Playwright harness serving real Test Prep HTML/modules/helpers/banks/CSS over loopback. Six intended cases cover desktop/narrow viewports with failed save → exact retry → mocked success; absent saving helper; guest device-only result; native Retake cancel/continue; score/storage preservation. All SDK/API responses are synthetic; unexpected external requests are blocked.
- Added a dedicated PR CI job with contents:read, checkout credential persistence disabled, no secrets, pinned Playwright 1.62.1, matching Chromium and ten-minute timeout. Existing app dependencies/QA job unchanged; no schedule/deployment.
- Executed locally: syntax/new-harness syntax/whitespace passed; existing Node suite **622/622**, fresh main **534/534**, explicit mathematical validation **7/7**.
- **Local browser execution blocked, not passed:** system Chromium executable is missing; standard Playwright download returned HTTP 403 Site Unavailable. No restrictions changed. Browser CI and hosted-preview evidence pending. Browser scenarios are separate from the 622 Node tests.
- [Detailed scope, reproduction and limitations](https://github.com/Tolux-dotcom/tolux-ai-math-coach/blob/8d88df49cec181e6319ecb788c03d873138cb51c/docs/qa/test-prep-browser-smoke-20261126.md). Synthetic success is not backend persistence; narrow viewport is not physical phone QA. Native confirm is exercised; beforeunload/reload remains untested.
- Next: inspect/run browser CI and fix any harness/integration failures, then actual preview auth/backend save/sign-out/in/cross-device history/physical phone QA, stabilization #5 full-journey release gate and formal review.
- Draft only. No merge, production deployment, billing/prices/secrets/security-policy changes, real Supabase/Stripe/database writes or student-data mutation. No complete TEKS instructional cycle authored.

---

## November 25 — Warn before discarding unconfirmed Test Prep results

Commit `6e741778711b22c56714585e80b043bd5d6c0703`; tested/published tree `bc97fb22c45233033fba2109f2ff32c9df7599f2` matches local source. Isolated local branch `fix/test-prep-unsaved-exit-guard-nov25` continues this draft without a competing PR.

- A completion is now protected immediately, before saving. Only its current confirmed synced outcome releases protection. Queued/local-only/unavailable/failure states keep it; stale save responses cannot release a newer result's guard.
- Retake/starting any mode asks before clearing the same-page Retry context. Cancel preserves result, score, session, save status and Retry. Continue permits the requested test and does not delete stored results or queues.
- Added a standard browser exit/reload/navigation warning while the result remains unconfirmed. This is a warning, not a backup; native dialogs may be suppressed, especially on mobile/app termination. Real browser/physical-phone behavior remains unverified; listener registration may affect navigation caching.
- Eight executable VM tests cover all three modes, cancel/continue, confirmed no-prompt, exit-state gating, all relevant save outcomes, immediate completion protection and stale-save/new-result isolation. Six of seven initial pre-fix tests failed; the confirmed-start case already passed.
- QA: syntax/new-test syntax/whitespace passed. Focused progress/runner **96/96**; full draft **622/622**; fresh main **534/534**. Explicit mathematical validation **7/7** (notation, answer keys, Quick Check). Safe QA uses synthetic helper/DOM; no real account/database/Stripe writes.
- [QA report with exact changes and limitations](https://github.com/Tolux-dotcom/tolux-ai-math-coach/blob/6e741778711b22c56714585e80b043bd5d6c0703/docs/qa/test-prep-unsaved-exit-20261125.md). Vercel preview READY November 25, 2026 for this exact commit (target:null); hosted page/runner HTTP 200 and runner byte-identical to tested source. GitHub test and Vercel Preview Comments checks succeeded. [Open preview](https://tolux-ai-math-coach-j0px64cnd-rentalzy-8415s-projects.vercel.app/test-prep.html) (may require Vercel authentication).
- Next/release gates: preview Retake and all-mode cancel/continue, slow/failed/successful sync, reload/back/navigation and physical-phone behavior; then real-account sign-out/in and cross-device history, issue #5 full-journey gate and formal review. Other draft dependencies remain unresolved.
- Draft/preview only. Production, secrets, billing/prices, authorization and existing student records/queues unchanged. No merge, production deployment or complete TEKS instructional cycle authored.

---

## November 24 — Report missing Test Prep saving helper

Commit `37d31d11578d06f1205436630a6b3260a0906f8a`; tested/published tree `34dd4ddbfb5071dd5358e4cc4ca5f596550363a2` matches local source. Local branch `fix/test-prep-missing-saver-feedback-nov24` continues this isolated draft.

- Fixed a silent failure: a missing `window.toluxTestPrepProgress` previously returned without feedback, leaving the score visible but the status blank and Retry hidden. Missing/non-callable save now enters the existing failure handler, shows the unsaved/keep-page-open warning and enables Retry.
- Pending completion input is preserved; no new storage, network, authentication, account-binding or scoring implementation. Existing busy/no-input guards remain unchanged.
- Three executable runner VM tests cover absent helper, absent method and non-callable method; repeated failure preserves exact input/completion/account metadata, and retry after a synthetic helper becomes available saves the same input once. The missing-helper regression failed before the fix; malformed-helper cases already passed.
- QA: syntax/new-test syntax/whitespace passed; focused **88/88**; full draft **614/614**; fresh main **534/534**. Explicit notation/Test Prep answer-key/Quick Check mathematical validation **7/7**. Safe QA uses synthetic helper/DOM and no real account, database or Stripe writes.
- [Exact changes, evidence and limitations](https://github.com/Tolux-dotcom/tolux-ai-math-coach/blob/37d31d11578d06f1205436630a6b3260a0906f8a/docs/qa/test-prep-missing-saver-20261124.md). Vercel preview READY November 24, 2026 for this exact commit (target:null). Hosted Test Prep page/runner both HTTP 200; runner byte-identical to tested source. GitHub test and Vercel Preview Comments checks succeeded. [Open preview](https://tolux-ai-math-coach-5pd8fedw2-rentalzy-8415s-projects.vercel.app/test-prep.html) (may require Vercel authentication).
- Limitation: this does not reload a blocked helper or create a durable backup while it is absent. Retry keeps reporting failure if unavailable; closing/reloading can lose the in-memory result. Existing stored results/queues are untouched. VM tests are not real authenticated desktop/phone or cross-device QA.
- Next/release gates: preview missing-script feedback and ordinary signed-in completion/retry; verify history after sign-out/sign-in and on another device; complete stabilization #5's desktop/phone full-journey gate and formal review. Other draft dependencies remain unresolved.
- Draft/preview only. No merge/production deployment, secrets, pricing/billing, authorization policy or student data changes. No complete TEKS instructional cycle authored.

---

## November 23 — Bound Full Simulation access verification

Commit `a8a51a0f0395d7fe031004d812c9ab5c42a6fb75`; tested/published tree `8a2e3c97829b628cefd139626ef592870e3d6b97` matches local source. Local branch `fix/full-simulation-access-deadline-nov23` continues this isolated draft; no competing PR or main changes.

- Added one 15-second total deadline covering getSession, initial entitlement request, one token refresh/retry and JSON response parsing. Timeout fails closed with 503/allowed:false, aborts fetch and lets the existing runner release its start button/pending flag and display retry-later feedback.
- Late session/refresh results cannot send another request; a late 401 cannot start refresh; a late successful server response cannot start Full Simulation. Timely completion clears the timer. Server authentication, subscriber policy and the one-refresh limit are unchanged.
- Seven new executable VM tests use the actual helper and runner start handler with synthetic accounts/network responses. Existing fixture now provides standard browser timer/AbortController globals. Five stalled-stage regressions reproduced before the fix.
- QA: syntax/check command, new test syntax and whitespace checks passed. Focused access suites **24/24**; full draft **611/611**, fresh main **534/534**. Existing mathematical grading/answer-key validation passes within the full suite; no math content/scoring changed.
- Safe local dummy-config HTTP checks: page/helper 200, helper byte-identical, signed-out full-access API 401. No real Supabase/Stripe writes. Vercel preview READY on November 23, 2026 for this exact commit (target:null); hosted page/helper both 200 and helper byte-identical to tested source. GitHub `test` and Vercel Preview Comments checks succeeded. [Open preview](https://tolux-ai-math-coach-hw2p2v7s7-rentalzy-8415s-projects.vercel.app/test-prep.html). Preview may require Vercel authentication.
- Exact changes, executed evidence and release gates: [QA report](https://github.com/Tolux-dotcom/tolux-ai-math-coach/blob/a8a51a0f0395d7fe031004d812c9ab5c42a6fb75/docs/qa/full-simulation-access-deadline-20261123.md).
- Limitations: Node VM/minimal DOM and HTTP checks are not real authenticated desktop/phone QA. A stalled Supabase SDK call cannot itself be cancelled, but its late result cannot authorize/start or initiate another entitlement request. Browser background timer throttling may delay callback execution. Public answer keys, whole-assessment session binding and other draft dependencies remain separate work.
- Before approval: preview signed-out/free/active-subscriber/expired-token tests, throttled/offline recovery, then cross-device saved-result QA. No merge or production-readiness approval is implied.
- Production, secrets, pricing/billing, authentication policy and existing student data remain unchanged. No complete TEKS instructional cycle authored.

---

## November 22 — Bound Half Test access checks

Commit `484f203f11eae2509a77e81eec0df68c2dbfd0e9`; tested/published tree `cf8a2872b2c03a038f014c2c9553b77fca831110` matches local source. Local branch `fix/half-test-access-timeout-nov22` continues this isolated draft.

- Half Test getSession now has a 15-second deadline with timer cleanup. A stalled lookup no longer keeps accessCheckPending/button disabled indefinitely.
- Timeout/SDK error/rejection/missing client fails closed with cannot-verify/try-again feedback; finally restores button and pending state. Confirmed null sessions retain free-account prompt; successful checks retain existing client user-presence policy. No Quick Check or Full Simulation authorization changes.
- Four regressions reproduced before fix (2/6 new tests passed). All six pass: failed-check recovery, no late start/message mutation, signed-out control, success timer cleanup and ungated Quick Check.
- Focused access/persistence/runner **91/91**, full branch **604/604**, unchanged main `8b186b3` **534/534** passed. Syntax, diff and existing mathematical validations passed.
- Dummy-config HTTP: page 200, runner 200/exact source parity, unauthenticated progress GET/POST 401. No real account/database/payment writes.
- Supabase current docs/changelog and security checklist reviewed; no SDK/config/RLS/server-policy changes.
- QA: `docs/qa/half-test-access-timeout-20261122.md`.

[November 22 Test Prep preview](https://tolux-ai-math-coach-8to5vdida-rentalzy-8415s-projects.vercel.app/test-prep.html): exact-commit Vercel **READY**, preview only. Page HTTP 200; runner HTTP 200/exact tested-source match. GitHub checks: Vercel Preview Comments: success; test: success. Main reverified unchanged.

**Limits/release gates:** Client UX deadline, not SDK cancellation/new server boundary. Half Test keeps existing client gate; whole-assessment binding, Full Simulation session deadlines and historical recovery remain separate work. Before approval: authorized signed-in/signed-out desktop/physical-phone Half Test starts under slow/offline session lookup, recovery, completion and cross-device history. VM checks are not real-account browser proof. No formal review. Coordinate #130/#137.

Draft/preview only. No main merge, production deployment, billing/pricing, auth-policy, student-data deletion, schema, scoring or curriculum change. No complete instructional cycle added.

---

## Earlier work (historical)

## November 21 — Verify failed newer-result handoff and owner-safe Retry

Commit `b0047998a55434b59b5607ed57e052e01a5dcb9e`; tested/published tree `37693d98f7f117d15bd1c47153523bcae0382943` matches local source. Local branch `test/test-prep-handoff-failure-retry-nov21` continues this isolated draft. **Tests/docs only; no runtime change.**

- Four actual runner/saver VM checks extend November 20's handoff success coverage to newer-save 503 failure and recovery: previous POST 200/503 × working/blocked storage.
- Newer failed result retains visible/enabled Retry, original completion ID/owner and truthful queued/unsaved message. No premature parallel POST or stuck saving state.
- Different-account Retry sends no POST/storage change. Original-account Retry sends the identical new-result body/token and succeeds. With working storage, an older failed queued report remains intact afterward.
- New checks **4/4**, focused persistence/runner **85/85**, full branch **598/598**, fresh unchanged main `8b186b3` **534/534** passed. Syntax, diff checks and existing mathematical validations passed.
- Existing runtime passes; no new reproduced defect or runtime fix claimed. No real account/database/payment writes.
- QA: `docs/qa/test-prep-handoff-failure-retry-20261121.md`.

[November 21 Test Prep preview](https://tolux-ai-math-coach-p6tstdm8h-rentalzy-8415s-projects.vercel.app/test-prep.html): exact-commit Vercel **READY**, preview only. Page HTTP 200; runner HTTP 200/exact tested-source match. GitHub checks: Vercel Preview Comments: success; test: success. Main reverified unchanged.

**Limits/release gates:** VM synthetic DOM/session/storage/responses, not real-account browser/phone/cross-device proof. With blocked storage the latest failed result requires the page to stay open; this does not recover an older failed result superseded without storage. Multiple rapid replacements remain non-FIFO. Before approval: authorized real-account desktop/physical-phone retake/mode-switch during slow/offline saves, newer-result failure/Retry, account refusal, sign-out/in and second-device history. No formal review. Coordinate #130/#137.

Draft/preview only. No main merge, production deployment, runtime source, student-data, billing/pricing, auth-policy, schema, scoring or curriculum change. No complete instructional cycle added.

---

## Earlier work (historical)

## November 20 — Save newer completion after an in-flight attempt settles

Commit `1ff7728b95f71d3ae6156d45744bc8cfded3e031`; tested/published tree `e2fdcdf77bc77bba0afa7949936bcd7511ab5f8a` matches local source. Local branch `fix/test-prep-pending-result-handoff-nov20` continues this isolated draft.

- Runner previously skipped a newer completion's save while the prior attempt was in flight, then discarded the old UI result without starting the new save.
- A superseded attempt now hands off to the latest pending completion after settling. Explicit superseded flag avoids confusing normal metadata updates with newer completions or creating duplicate/endless resaves.
- Saver/report construction, ownership checks, IDs, scoring and server authorization unchanged.
- Three regressions failed first (72/75 persistence tests passed). Actual runner/saver VM integration covers prior HTTP 200, HTTP 503 and network exception; verifies exactly one newer POST, distinct ID/correct mode/score, latest UI success and intact failed older queue records.
- Focused persistence/runner **81/81**, full branch **594/594**, unchanged main `8b186b3` **534/534** passed. Syntax, diff and existing mathematical validations passed.
- Dummy-config HTTP: page 200, runner 200/exact source parity, unauthenticated progress GET/POST 401. No real account/database/payment writes.
- QA: `docs/qa/test-prep-result-handoff-20261120.md`.

[November 20 Test Prep preview](https://tolux-ai-math-coach-aljni8l5o-rentalzy-8415s-projects.vercel.app/test-prep.html): exact-commit Vercel **READY**, preview only. Page HTTP 200; runner HTTP 200/exact tested-source match. GitHub checks: Vercel Preview Comments: success; test: success. Main reverified unchanged.

**Limits/release gates:** Latest replacement only, not FIFO handling of multiple rapid completions; intermediate replacements before handoff can still be superseded. No whole-assessment account binding, SDK cancellation, cross-tab atomic locking or historical recovery. Before approval: authorized real-account desktop/physical-phone retake/mode-switch during slow/offline save, latest-save failure/Retry, account isolation and cross-device history. VM tests are not real-account browser proof. No formal review. Coordinate #130/#137.

Draft/preview only. No main merge, production deployment, billing/pricing, auth-policy, student-data deletion, schema, scoring or curriculum changes. No complete instructional cycle added.

---

## Earlier work (historical)

## November 19 — Truthful account-check failures on owned retries

Commit `43389d931744798f0444ef091d199914cc46fd1f`; tested/published tree `a369b7bbca904aebd64c41542acc50ec6f7ce499` matches local source. Local branch `fix/test-prep-owned-session-retry-nov19` continues this isolated draft.

- Known-owner Retry now distinguishes getSession timeout/error/rejection from confirmed sign-out. Returns session-unavailable with originalOwnerId before any storage access or save POST.
- UI says account could not be checked, existing result unchanged, keep the page open and retry. It does not assert device-save status without checking it. Confirmed signed-out/different-account sessions still require the original account.
- Six regressions failed before fix (66/72 persistence tests passed): three failures with working/blocked storage. Tests verify unchanged report/owner/storage, zero premature POST, no late mutation; different-account refusal and exact same-owner recovery pass.
- Focused persistence/runner **78/78**, full branch **591/591**, unchanged main `8b186b3` **534/534** passed. Syntax, diff and existing mathematical validations passed.
- Dummy-config HTTP: page and scripts 200, scripts source-identical; unauthenticated progress GET/POST 401. No real account/database/payment writes.
- Supabase current changelog/docs and security checklist reviewed; no SDK/config/RLS/server-policy change.
- QA: `docs/qa/test-prep-owned-session-retry-20261119.md`.

[November 19 Test Prep preview](https://tolux-ai-math-coach-fp231mfff-rentalzy-8415s-projects.vercel.app/test-prep.html): exact-commit Vercel **READY**, preview only. Page HTTP 200; both scripts HTTP 200/exact tested-source match. GitHub checks: Vercel Preview Comments: success; test: success. Main reverified unchanged.

**Limits/release gates:** Same-page known-owner retry only, not whole-assessment start-account binding, SDK cancellation, queue repair, atomic locking or historical recovery. Keep result page open, especially with blocked storage. VM integration is not real-account browser evidence. Before approval: authorized desktop/physical-phone failed lookup -> Retry -> original-account recovery -> dashboard -> sign-out/in -> second-device history; include different-account refusal. No formal review. Coordinate #130/#137.

Draft/preview only. No main merge, production deployment, billing/pricing, auth-policy, student-data deletion, schema, scoring or curriculum changes. No complete instructional cycle added.

---

## Earlier work (historical)

## November 18 — Keep Retry after an unavailable first account check

Commit `bb90b40c35cd1fe187595072b8764c4567e71afb`; tested/published tree `6b62ea6dab42d5551fb8c9b6f70a4527e4b9413b` matches local source. Local branch `fix/test-prep-initial-session-retry-nov18` continues this isolated draft.

- Initial getSession timeout/error/rejection no longer masquerades as confirmed signed-out. A distinct session-unavailable outcome leaves Retry visible and gives accurate device-saved/device-unsaved messages.
- No account queue or POST until explicit retry successfully reads a session. Confirmed signed-out behavior and all existing known-owner checks/server authorization unchanged. Late initial values cannot resume this save.
- Six regressions failed before fix (59/65 persistence tests passed), covering three lookup failures with working/blocked storage. All now pass with exact same-attempt recovery, zero premature POST/account attribution and no late mutation. Added a confirmed signed-out UI control; updated one previous timeout assertion for the new outcome.
- Focused persistence/runner **72/72**, full branch **585/585**, unchanged main `8b186b3` **534/534** passed. Syntax, diff and existing mathematical answer-key validations passed.
- Dummy-config HTTP: Test Prep 200, both scripts 200/exact source parity, unauthenticated progress GET/POST 401. No real account/database/payment writes.
- Supabase current docs/changelog and security checklist reviewed; no SDK/config/RLS/server-policy change.
- QA: `docs/qa/test-prep-initial-session-retry-20261118.md`.

[November 18 Test Prep preview](https://tolux-ai-math-coach-83eibhc34-rentalzy-8415s-projects.vercel.app/test-prep.html): exact-commit Vercel **READY**, preview only. Test Prep HTTP 200; both scripts HTTP 200/exact tested-source match. GitHub checks: Vercel Preview Comments: success; test: success. Main reverified unchanged.

**Limits/release gates:** First failed lookup establishes no owner; explicit Retry uses the first successful session under the existing first-save ownership model. Whole-assessment start-account binding remains separate. Known-owner lookup failure still uses original-account-required. No SDK cancellation, historical recovery or new cross-device proof. Keep the result page open, especially with blocked storage. Before approval: authorized real-account desktop/physical-phone first-check outage/recovery, two-account isolation and cross-device history. No formal review. Coordinate #130/#137.

Draft/preview only. No main merge, production deployment, billing/pricing, auth-policy, student-data deletion, schema, scoring or curriculum changes. No complete instructional cycle added.

---

## Earlier work (historical)

## November 17 — Verify recovery UI with the actual Test Prep saver

Commit `8e856a15b8d7317c574bb13b4190dbdc7504a354`; published/tested tree `2f818b2a72a7ff4cf72bb12da6e6a6d7c203d219` exactly matches local source. Local branch `test/test-prep-recovery-ui-nov17` continues this isolated draft. **Tests/docs only; no runtime change.**

- Four combined runner/saver VM tests exercise full-queue, unreadable-queue, stalled pre-POST session-check and stalled 401 refresh outcomes.
- Verify saving ends, Retry stays visible/enabled and no false account-saved message appears. Full/malformed queues show the existing explicit device-only/could-not-queue message and remain byte-identical.
- Same-page recovery sends the exact retained report with original completion ID, timestamp and owner, then hides Retry and displays success. Existing preserved queues remain untouched.
- New tests **4/4**, focused persistence/runner **65/65**, full branch **578/578**, fresh unchanged main `8b186b3` **534/534** passed. Syntax, diff and existing mathematical validations passed.
- No regression failure claimed: existing runtime passed these new integration checks.
- QA: `docs/qa/test-prep-recovery-ui-20261117.md`.

[November 17 Test Prep preview](https://tolux-ai-math-coach-j9lkcs8vf-rentalzy-8415s-projects.vercel.app/test-prep.html): exact-commit Vercel **READY**, preview only. Test Prep HTTP 200; both saver and runner HTTP 200 with exact tested-source match. GitHub checks: Vercel Preview Comments: success; test: success. Main reverified unchanged.

**Limits/release gates:** VM integration with synthetic DOM/session/storage/responses, not rendered browser, real Supabase or authenticated database persistence. No real account/payment writes. Before approval: authorized desktop/physical-phone result -> failure -> Retry -> dashboard -> sign-out/in -> second-device history; include two accounts/concurrent tabs. Initial session-lookup timeout, whole-test account binding, atomic locking, malformed repair and historical recovery remain outside this task. No formal review. Coordinate #130/#137.

Draft/preview only. No main merge, production deployment, runtime code, student-data, auth policy, entitlement, Stripe, pricing, schema, grading or curriculum changes. No complete instructional cycle added.

---

## Earlier work (historical)

## November 15 — Acknowledge only the exact Test Prep report sent

Commit `93587b0368118c78e17acdbd01669d0985621e16`; tested/published tree `0357ca0ef41f84e770ade236eafc15d1699eb25a` matches local source. Local branch `fix/test-prep-replay-ack-nov15` continues this isolated draft.

- Successful save/replay removes queued records only when both completion ID and serialized payload match the report actually sent. A report changed during POST is preserved, not acknowledged by ID alone.
- Replay is synced only if all snapshot reports were accepted and the current queue is readable/empty. New arrivals, replacements, failed removal writes and unreadable storage keep status partial; synced count still counts accepted snapshot reports.
- Direct-save success still refers only to that accepted result, not a changed queued report.
- Five regressions reproduced before fix (50/55 persistence tests passed): four replay cases (changed same-ID data, new-ID arrival, unreadable queue and write failure) plus direct-save replacement preservation.
- Focused persistence/runner **61/61**, full branch **574/574**, unchanged main `8b186b3` **534/534** passed. Syntax, diff checks and mathematical answer-key validations passed.
- Dummy-config HTTP: Test Prep 200; saver 200 with exact source parity; unauthenticated progress GET/POST 401. No real account/database/payment writes.
- QA: `docs/qa/test-prep-exact-ack-20261115.md`.

[November 15 Test Prep preview](https://tolux-ai-math-coach-54wjhhuv4-rentalzy-8415s-projects.vercel.app/test-prep.html): exact-commit Vercel **READY**, preview only. Test Prep HTTP 200; saver HTTP 200 with exact tested-source match. GitHub checks: Vercel Preview Comments: success; test: success. Main reverified unchanged.

**Limits/release gates:** Conservative serialized comparison may retain equivalent records with different key order. This is not atomic cross-tab locking; storage read/write races remain. No server-side same-ID conflict resolution, queue repair or historical-score recovery. Before approval: real-account two-tab replay, desktop/physical-phone, offline/expired-session, account isolation and cross-device history QA. No formal review. Coordinate #130/#137.

Draft/preview only. No main merge, production deployment, student-data deletion, auth-policy, entitlement, Stripe, prices, schema, grading or curriculum changes. No complete instructional cycle added.

---

## Earlier work (historical)

## November 14 — Preserve unreadable Test Prep queues

Commit `dc3f35bfb84a3c05e45ac4722262f91f2b4fd681`; published/tested tree `e58cd3bbed2f20e59f0376f48191bbe1fd521c85` matches local source. Local branch `fix/test-prep-preserve-unreadable-queue-nov14` continues this isolated draft.

- Queue writes now distinguish a missing key from malformed/non-array JSON or a failed storage read. An unreadable record is not treated as an empty queue for insertion/removal.
- Failed new saves cannot overwrite unreadable pending data. Successful direct saves cannot clear unreadable data during acknowledgement either. Existing readPending array-return API and replay/display contract unchanged.
- New device results and direct server saves remain available; existing local-only UI truthfully asks the learner to keep the page open and Retry if automatic queuing failed.
- Seven regressions reproduced before implementation (43/50 persistence tests passed), covering five malformed/non-array/empty-string values, throwing reads, and malformed storage during a POST. Byte preservation and exact same-attempt retry verified.
- Focused persistence/runner **56/56**, full branch **569/569**, unchanged main `8b186b3` **534/534** passed. Syntax, diff checks and existing mathematical answer-key validations passed.
- Dummy-config local HTTP: Test Prep 200; saver 200 with exact source parity; unauthenticated progress GET/POST 401. No real account/database/payment writes.
- QA: `docs/qa/test-prep-unreadable-queue-20261114.md`.

[November 14 Test Prep preview](https://tolux-ai-math-coach-i0uy3qmm7-rentalzy-8415s-projects.vercel.app/test-prep.html): exact-commit Vercel **READY**, preview only. Test Prep HTTP 200; saver HTTP 200 with exact tested-source match. GitHub checks: Vercel Preview Comments: success; test: success. Main reverified unchanged.

**Limits/release gates:** Unreadable queues remain preserved, not repaired/replayed; public readPending/replay still presents them as empty. No new repair UI/error taxonomy or historical-score recovery. Cross-tab races and storage quotas remain separate work. Before approval: real-account desktop/physical-phone tests of malformed storage, offline/expired sessions, account switching and cross-device history. No formal review. Coordinate #130/#137.

Draft/preview only. No main merge, production deployment, student-data deletion, auth-policy, entitlement, Stripe, prices, schema, grading or curriculum change. No complete instructional cycle added.

---

## Earlier work (historical)

## November 13 — Preserve older Test Prep reports when the queue is full

Commit `0108304c07c154efc98d8cf0364f94594bf7c64a`; published/tested tree `6239e83989c0db082ce9b84137a69af0bbf643d2` matches local source. Local branch `fix/test-prep-no-queue-eviction-nov13` continues this isolated draft.

- Removed silent oldest-report eviction from queue insertion. At >=20 entries a new completion is not queued; every existing report is retained without rewriting the queue.
- Saves still attempt the server. If that fails, the separate device result remains when storage works; existing truthful local-only UI instructs keeping the page open and Retry. It is not falsely labeled queued.
- Existing completion retries remain allowed even in oversized queues, without trimming unrelated reports. Account ownership and completion IDs unchanged.
- Three regressions reproduced before implementation (40/43 persistence tests passed). Full 20-/23-entry queues, another owner's queue, exact new-report recovery after drain, and oversized existing-report retries verified.
- Focused persistence/runner **49/49**, full branch **562/562**, unchanged main `8b186b3` **534/534** passed. Syntax, diff checks and mathematical validations passed.
- Dummy-config local HTTP: Test Prep 200; saver 200 with exact source parity; unauthenticated progress GET/POST 401. No real account/database/payment writes.
- QA: `docs/qa/test-prep-no-queue-eviction-20261113.md`.

[November 13 Test Prep preview](https://tolux-ai-math-coach-hy53tpmwo-rentalzy-8415s-projects.vercel.app/test-prep.html): exact-commit Vercel **READY**, preview only. Test Prep HTTP 200; saver HTTP 200 with exact tested-source match. GitHub checks: Vercel Preview Comments: success; test: success. Main reverified unchanged.

**Limits/release gates:** No historical evictions recovered, no malformed-JSON repair or cross-tab race fix. The queue is not grown without limit; a new device-only result requires same-page Retry after older work syncs, not automatic account replay. Storage quota errors remain possible. Before approval: real-account full-queue/offline recovery, account isolation, desktop/physical phone and cross-device history QA. No formal review. Coordinate #130/#137.

Draft/preview only. No main merge, production deployment, student-data deletion, server auth policy, entitlement, Stripe, prices, schema, grading or curriculum changes. No complete instructional cycle added.

---

## Earlier work (historical)

## November 12 — Bound Test Prep session reads and refresh

Commit `2f54feed34a838b39b83564ded6a99439fdae18a`; tested/published tree `ff7f8af39d1ca60bdcd5fdebfb364a5c05f5511a` exactly matches local source. Local branch `fix/test-prep-auth-deadlines-nov12` continues this existing isolated draft branch.

- Each Supabase getSession and the single 401 refresh now has a 15-second deadline, with timer cleanup. The POST timeout remains unchanged.
- A late auth return cannot resume the timed-out save, acknowledge the queue, or issue another POST. Original-account checkpoints remain; SDK auth operations themselves are not canceled.
- Existing local-only/queued/unsaved/original-account-required outcomes release the save flow for retry. Reports and original completion IDs stay intact. No new UI/error taxonomy.
- Five new regressions failed before the fix (35/40 persistence tests passed), covering initial/pre-POST/post-response session reads, refresh, and initial replay lookup. Late completion and byte-identical recovery assertions pass.
- Focused persistence/runner **46/46**, full branch **559/559**, unchanged main `8b186b3` **534/534** passed. Syntax, diff and mathematical answer-key validations passed.
- Dummy-config HTTP: Test Prep 200; saver 200 and exact source parity; unauthenticated progress GET/POST 401. No real account/database/payment writes.
- QA: `docs/qa/test-prep-auth-deadlines-20261112.md`. Supabase current docs/changelog and security checklist reviewed; no SDK/configuration changes.

[November 12 Test Prep preview](https://tolux-ai-math-coach-g4rmy4znq-rentalzy-8415s-projects.vercel.app/test-prep.html): exact-commit Vercel **READY**, preview only. Test Prep HTTP 200; saver HTTP 200 and exact tested-source match. GitHub checks: Vercel Preview Comments: success; test: success. Main reverified unchanged.

**Release gates:** Real-account desktop/phone, expired-session, account switching and cross-device QA remain outstanding. Per-operation, not total batch, deadlines. Underlying SDK reads/refresh may still finish and affect SDK session state independently; future saves must pass the live original-account checks. No historical score recovered. No formal review. Coordinate #130/#137 before release.

Draft/preview only. No main merge, production deployment, student-data deletion, server authorization, entitlement, Stripe, prices, schema, grading or curriculum changes. No complete instructional cycle added.

---

## Earlier work (historical)

## November 11 — Continue past server-rejected queued reports

Commit `b54b03a473ddb54832a5cbadfe1badafa3bc2327`; published/tested tree `a60d62eb7d9075d9ea68942c8a29f4b67de6ebc7` matches local source.

A queued report rejected with HTTP 400 no longer blocks later valid Test Prep results. It remains in the queue, and the summary stays partial. Only successful results are removed. No client validation copy was added; the server remains authoritative. Authentication, network, rate-limit and server failures still stop the batch.

- Three regression cases (null, empty object, malformed ID/score) reproduced the blockage before the fix (32/35 passed).
- Server-normalizer-backed mocked responses confirm later valid payloads are unchanged and rejected entries remain stored.
- A fourth test preserves stop/retain behavior for 401, 403, 429, 503 and network exceptions.
- Focused runner/persistence **41/41**, full branch **554/554**, unchanged main `8b186b3` **534/534** passed. Syntax, diff and existing mathematical validations passed.
- Dummy-config HTTP: Test Prep 200, exact saver parity, unauthenticated progress GET/POST 401. No real accounts, database writes or charges.
- QA: `docs/qa/test-prep-damaged-replay-20261111.md`.

[November 11 Test Prep preview](https://tolux-ai-math-coach-jr3hjhdgn-rentalzy-8415s-projects.vercel.app/test-prep.html): exact-commit Vercel READY, preview only. Test Prep HTTP 200; saver HTTP 200, exact tested-source match. GitHub checks: Vercel Preview Comments: success; test: success. No formal review exists.

**Before approval:** real-account desktop/phone and cross-device QA remains required, including mixed valid/rejected queue recovery and two-account isolation. This does not repair rejected reports or a wholly malformed JSON queue. Rejected entries retry on later visits; no new quarantine/delete UI. Existing completion-ID removal semantics, owner checks, 401 retry and deadlines remain unchanged.

Draft/preview only: no main merge, production deployment, student-data deletion, server auth policy, entitlement, pricing, Stripe, schema, scoring or curriculum change. No instructional cycle added; catalog mappings are not completed instruction.

---

## Earlier #134 work (historical)

## November 10 — Recheck the account during Test Prep sync

Commit `2ebe48954184f22ff30fa9dc6c2580cc3d64a724`; published tree `55841a07ba2d1d5d8aa31b67f3bde8f12f8e5b37` matches the tested local tree.

- `public/assessment-progress.js` checks the active original-owner session before each POST and after each reply, before refresh or acknowledgement. The single 401 retry checks both the refresh result and the current session. Later replay items use the current same-owner token.
- On sign-out or account mismatch, the batch stops without acknowledging the current report. Pending results keep their original report bytes and completion IDs.
- `test/test-prep-progress.test.mjs`: four regressions for a switch during replay, late 401 after sign-out, stale refresh response, and stale token in a later batch item. All four failed before the fix (27/31 passed) and now pass.
- QA record: `docs/qa/test-prep-sync-session-races-20261110.md`.

**Executed checks:** 37/37 focused, 550/550 full branch, 534/534 unchanged main at `8b186b3`; syntax, diff and mathematical answer-key validation passed. Dummy-config local Test Prep 200 and exact saver parity; unauthenticated progress GET/POST 401. No real database writes or charges.

[November 10 Test Prep preview](https://tolux-ai-math-coach-e6hynlb70-rentalzy-8415s-projects.vercel.app/test-prep.html): Vercel READY for exact commit (preview only). Test Prep returned HTTP 200; saver returned 200 and matched the tested source byte-for-byte. GitHub checks: Vercel Preview Comments: success; test: success.

**Release gates:** This does not cancel a request the server already accepted; retained work retries with its original ID. Session reads and refresh remain outside the POST timeout. Before approval, run authorized two-account preview QA on desktop and phone, including sign-out during replay, expired sessions, and cross-device history. Coordinate #130/#137 before release. This remains draft; no production deployment, main merge, auth-policy, pricing, entitlement, Stripe, schema, student-data, scoring, or curriculum change. No instructional cycle added.

---

## Earlier #134 work (historical)

## November 9 — Keep manual retries on the original account

Commit `947e6e32bdd17bf2bad49a147939cc5bb24d9d6a`; tested/published tree `599460eae36a6815bd1897aae6ad771afa9e3c98` matches local source.

- `public/assessment-progress.js`: retain the first authenticated save's owner in the in-memory outcome and check it before any retry POST or storage write. No change to the server report or authorization contract.
- `public/test-prep.js`: retain that owner alongside the original completion ID/timestamp. If signed out or switched, ask the learner to return to the original account and leave Retry available. The original account can resubmit the identical result even if storage is blocked.
- `test/test-prep-progress.test.mjs`: two runner/saver integration regressions (normal and blocked storage). Both reproduced an unwanted second POST before the fix (25/27 passed). Afterward they verify no new POST/storage change on wrong-account or signed-out retry, the original-account instruction, and byte-identical recovery using the original token.
- QA record: `docs/qa/test-prep-retry-owner-20261109.md`.

### Executed QA

Focused **33/33**, full branch **546/546**, unchanged main `8b186b3` **534/534**; syntax, diff and existing mathematical answer-key checks passed. Local dummy-config Test Prep HTTP 200; both scripts matched source; unauthenticated progress GET and POST returned 401. No live account writes or charges.

[November 9 Test Prep preview](https://tolux-ai-math-coach-4i0pevb4g-rentalzy-8415s-projects.vercel.app/test-prep.html): exact-commit Vercel **READY**, preview target only. Both served scripts exactly match the tested source. Test Prep page returned 200. GitHub checks: Vercel Preview Comments: success; test: success.

### Release gates

Draft only. This binds manual retries after the first authenticated save attempt; it does not bind the entire assessment from launch or cover every mid-flight account race. Existing signed-out first-save, dashboard replay, timeouts and 401 retry behavior remain unchanged. Next: exercise account A → failed save → account B blocked → account A retry in the authorized preview on desktop/phone, then verify account history after sign-out/sign-in and across devices. Coordinate #130/#137 before release. No formal review exists.

No main merge, production deployment, student-data change, auth-policy, entitlement, prices or Stripe change. No curriculum or complete instructional cycle added.

---

## Earlier scope and evidence (historical)

## November 8 stalled-save protection

Latest commit: `d5d76ba0e7f3cadd172151f55968db2a2d587056`.
Tested/published tree: `a257108480732022ec85885693869df494225cac` (exact local/GitHub match).

Test Prep's separate saver now bounds each POST transport attempt to **15 seconds**, including the existing one-time same-owner 401 retry. Timeout aborts the request and returns the existing truthful queued/local-only/unsaved state instead of waiting indefinitely. Replay stops on the first stall and retains every remaining report. No automatic timeout retry was added.

Quick Check, Half Test and Full Simulation explicit retries reuse the same completion/report. Late replies cannot clear pending records after timeout. No launch/access/entitlement or scoring rules changed. This is a narrowly scoped continuation of #134, not a revival of stale #121/#125 or an integration of #130/#137.

### Current executed QA

- Regression-first: four new cases reproduced indefinite saves; **18/22 passed before implementation**.
- Seven new tests cover all three modes, exact report/ID recovery, late replies, unavailable storage, bounded 401 retry, stopped replay batch, retained records, other-account queue isolation, owner recovery and timer cleanup.
- Focused persistence/runner: **31/31 PASS**.
- Full #134 branch: **544/544 PASS**, zero failures/skips (previous #134: 537 tests).
- Fresh unchanged main `8b186b3`: **534/534 PASS**.
- Syntax and diff checks: PASS; existing mathematical answer-key validations: PASS.
- Dummy-config local HTTP: Test Prep page/script 200, script exactly matched source; unauthenticated progress GET/POST 401. No privileged Supabase, Stripe or OpenAI credentials.
- VM tests accelerate only the 15-second timer; they are not real browser/database-write evidence.
- No formal review exists.

### Preview — November 8, 2026

- Exact commit Vercel preview **READY**, target Preview (`null`), not Production.
- Deployed assessment-progress.js: HTTP 200 and byte-for-byte match to tested source.
- Test Prep page: HTTP 200, loads the saver and contains the retry control.
- GitHub Actions `test` and Vercel Preview Comments checks: **success**.

[Test Prep preview](https://tolux-ai-math-coach-700wod8xr-rentalzy-8415s-projects.vercel.app/test-prep.html)

### Release gates and limits

The deadline covers POST transport only. Supabase session lookup/refresh remains outside it; multiple successful replays can extend elapsed time. Existing response.ok success handling is unchanged and response bodies remain unconsumed. Timeout cannot prove the server did not save; retries retain the original ID.

Real-account desktop/phone, slow/offline recovery, expired-token, account-switch, sign-out/sign-in and cross-device QA remain required. Other-account queue isolation does not establish all mid-flight session races are resolved. Coordinate the independent #130/#137 progress drafts before approval. Stripe sandbox lifecycle QA remains separate. No historical lost Test Prep score was reconstructed.

No main merge, production deployment, student-data mutation/deletion, secrets, prices, billing, entitlement, schema, usage-limit or auth-policy changes. No math, answer key or curriculum changes. No complete instructional cycle added; catalog mappings/banks are not evidence of completed instruction. Remaining course coverage requires a dedicated audit.

QA record: `docs/qa/test-prep-progress-timeout-20261108.md`.

---

## Earlier #134 scope and evidence (historical)

## Summary

Fixes one Test Prep persistence failure mode on current `main`:

- reports an account-owned queue only when the browser retry record was actually written
- distinguishes synced, queued, device-only, and completely unsaved results
- adds **Retry Progress Save** to the Test Prep results screen
- reuses the original completion ID, timestamp, score, and item records on retry, preventing duplicate attempts
- preserves signed-out Quick Check and existing Half Test / Full Simulation access rules

This is a fresh current-`main` replacement for the narrow remaining gap; it does not revive stale PRs #121 or #125.

## October 27 synchronization

- synchronized conflict-free with current `main` commit `8b186b36dcc74d0261bf4c72355d29e2d7ab0988`
- retains the released Physics Coach, administrator learning access, Stripe Customer Portal, entitlement, and support changes
- PR diff remains limited to the six Test Prep implementation, test, and QA-record files
- synchronized head: `f99a7ca64bdbdbb75ef04c825fba64f83eef12c7`

## Test evidence

- regression-first on the original implementation: **21/23 passed**; the new tests reproduced the false `queued` status and missing retry control
- focused persistence and runner tests: **24/24 passed**
- combined Test Prep, lesson-progress, Stripe Customer Portal, and subscription-entitlement tests: **80/80 passed**
- syntax: `npm run check` — **passed**
- complete synchronized repository suite: `npm test` — **537/537 passed**, 0 failures/skips
- current `main` baseline: **534/534 passed**
- Physics Coach QA GitHub workflow: **passed**
- duplicate-safety test executes 503 → successful retry and proves both requests use the exact same completion report
- local HTTP: Test Prep page and both changed runtime assets returned **200** and exactly matched tested source; unauthenticated progress GET/POST returned **401/401**
- `git diff --check`: **passed**

## Preview

- Vercel preview is **READY** for exact commit `f99a7ca64bdbdbb75ef04c825fba64f83eef12c7` as of October 27, 2026
- preview target is `null`; production was not promoted
- [Test Prep preview](https://tolux-ai-math-coach-git-fix-test-6402d3-rentalzy-8415s-projects.vercel.app/test-prep.html)
- [Immutable commit preview](https://tolux-ai-math-coach-4celr0s7y-rentalzy-8415s-projects.vercel.app/test-prep.html)
- the deployed Test Prep page and both runtime assets returned HTTP 200; the deployed scripts contain the truthful unsaved state, retry path, and original completion-ID reuse

## Safety and scope

- draft/preview only; no merge or production promotion
- no database or existing student-data write, deletion, reset, reconstruction, or reassignment
- no authentication policy, Stripe, payment, price, entitlement, secret, schema, assessment item, answer key, grading, or curriculum change
- does not reconstruct a Test Prep result that was already lost before the browser stored it
- no source overlap with active progress PR #130

## Remaining QA before approval

Use a disposable signed-in preview account on desktop and physical phone:

1. complete Quick Check and confirm the normal account-saved message
2. interrupt the first save and confirm the queued message plus retry control
3. retry and verify exactly one result after dashboard reload and on another device
4. repeat with an expired token and account switch
5. verify the completely unsaved message in private mode or a controlled storage-failure test

No formal review or real-account browser QA has occurred yet.

No instructional cycle was added. All 49 Algebra 1 expectations have authored banks, but the number that satisfies complete instruction, practice, mastery, misconception diagnosis, targeted remediation, reassessment, and persistent progress still requires a dedicated audit.

Related stabilization issue: #5.
