# Dashboard replay saved-record confirmation — December 14, 2026

## Inspection and bounded change

Reviewed main `7fc645ba965839d73cf2189f5858897eccbf477d`, all 21 open PR heads, issues #5/#66 and prior #134 source/QA/CI. Main and dependency PR heads unchanged; separate Algebra 2 branch advanced and is untouched. Separate branch `fix/dashboard-replay-confirmed-record-dec14` starts from #134 `dc4871ff9a0e8df992dd7bae076649eafbaf7fcd`.

Dashboard replay previously removed pending Practice/Tutor/owned-diagnostic or eligible legacy reports for any truthy activity returned with HTTP success. Require HTTP 200 plus matching saved completion ID, module, supplied score/label/duration/completion instant and ordered item evidence before removal. Equivalent timestamp formats and server-derived flags are accepted; the response need not expose its owner. Malformed/mismatched acknowledgements leave original bytes available for retry. Existing ownership, migration, 401 retry and session/HTTP/body deadlines are preserved.

The dashboard remains a classic script with no new async bootstrap/module dependency. Its local comparator mirrors the direct-save comparator; an exact-source parity test guards drift. This client consistency check is not server authorization, server grading or proof of durable database storage.

## Executed evidence

- Regression-first matrix **3/41** before fix: 36 malformed/mismatched acknowledgements across Practice/Tutor/diagnostic plus an unowned legacy case reproduced deletion; the parity assertion also failed because no comparator existed. Three valid-response cases passed.
- New matrix after fix **41/41**: preserve exact pending bytes on mismatch, replay identical report on recovery; matching projection supports equivalent timestamp/server flags and omitted owner; eligible legacy records are not reassigned.
- Added real dashboard-source → actual server/Supabase SDK → child-intercepted dummy storage scenario. A server write succeeds but a mismatched returned ID leaves the completion queued; exact retry confirms one owner+completion row and owner-isolated account history. No real auth/database/payment traffic.
- Initial full suite **1207/1215**, eight older default-success fixtures lacked saved-record fields. Fixture updates supply real endpoint projections only for explicitly default HTTP-200 success, leaving malformed/error replies intact. Intermediate fixture wiring exposed three 401-test failures; HTTP status is now preserved.
- Final full candidate **1216/1216**, zero failures/skips; fresh unchanged main **548/548**. Focused replay/confirmation/deadline/storage/actual-server suite **142/142**. Syntax/whitespace pass.
- Existing mathematical checks **10/10**: Test Prep keys, Quick Check, Algebra 2 parent functions. No keys, graders or instructional content changed; not a complete course audit.
- Exact-head CI/browser/preview evidence is recorded in PR #134 after execution. Retained browser cases use synthetic dependencies, not a real-account hosted journey; new mismatched replay cases run through actual source in VM and the isolated server/SDK test.

## Safety and remaining gates

No production deployment or main merge; no prices/billing/auth/entitlement/security/RLS/schema policy, secrets or real student records changed. No stored-data migration, rewriting or deletion. No new completed TEKS instructional cycle; readiness check remains two A.5A prerequisite questions.

Next: authorized preview completion/retry/history → sign-out/in → second device/physical phone, preserving prior data. Real JWT/refresh, Supabase durability/RLS, Stripe lifecycle, issue #5's three complete new/existing-account journeys and formal release review/approval remain unverified gates. No production-ready claim.
