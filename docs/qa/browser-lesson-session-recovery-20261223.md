# Lesson session timeout UI recovery — December 23, 2026

Reviewed unchanged main `98efad65a4713080ce1cb85a04985efc9bed3755`, all 21 open PR heads, issues #5/#66, prior fixes and passing December 22 CI. Separate branch `test/lesson-session-browser-recovery-dec23` starts at PR #134 `27c20b64a380fc642c5b5ea1c36775a76b48d84a`.

## Bounded QA improvement

December 22 added a lesson-session await deadline, with VM coverage but no targeted browser UI recovery case. Add two scenarios at desktop and narrow viewport (four cases; browser suite 42 → 46):

- first identity lookup stalls before an answer-access request;
- identity is bound, server returns 401, and token refresh stalls.

Use the actual readiness lesson page and answer controls. Verify visible Connection problem feedback, answer/submit controls remain available, no grading or access request continues after a late different-owner reply, and a fresh original-owner retry on the same page marks the answer correct. Assert expected original-owner usage tokens/count, no progress/payment writes, unchanged localStorage including sentinel evidence, no page errors and blocked unexpected external traffic.

The first executed browser case exposed a real overlay defect: `batch9-help.js` interpreted the connection error's “try again” as an incorrect answer, revealed the answer and disabled both response controls. Add a bounded classification guard for the actual connection-error heading before the wrong-answer heuristic; these failures are not graded attempts. Existing wrong-answer/hint/alternate-explanation behavior is unchanged. The browser now also explicitly rejects solution reveals after a session failure.

Session callbacks and usage responses are synthetic; 15-second timers are accelerated to 100ms in isolated contexts. The late SDK reply is modeled without mutating SDK-managed storage. These cases do not prove real Supabase SDK lock recovery/JWT/refresh or physical-phone behavior. The two-question A.5A prerequisite diagnostic is not a comprehensive readiness assessment.

## Executed checks

- Full Node **1411/1411**, focused lesson/session/ownership/actual-server **62/62**, mathematical **21/21**; zero failures/skips. Repository/harness syntax and whitespace checks pass. No grader/key/instruction changes and not a full course audit.
- Fresh unchanged main **564/565**, same obsolete homepage-heading assertion already corrected in the draft December 18.
- Local Chromium launch blocked by missing Playwright executable; no browser assertions ran locally. Exact-head Chromium CI execution/count and preview status are recorded in PR #134 after publication. A READY preview is not proof of browser success.
- Initial published candidate `604391c` passed Node CI but failed browser CI in the first new desktop lookup case because the answer input was disabled after Connection problem. Retained desktop scenarios had passed before it reached this new case. This was an application regression found by the new test, not a weakened test or presumed timing failure. The follow-up preserves the enabled-controls assertion and adds the explicit no-reveal assertion.
- Retained actual-server tests run server/Supabase SDK against whitelisted synthetic upstream/dummy credentials, not hosted project/customer operations.

## Safety and release gates

Only the bounded overlay classification guard, QA harness and evidence change. No production deployment/main merge, billing/pricing/Stripe entitlement/auth-policy/RLS/schema/secrets/dependency or real student-record changes. Existing untracked lock excluded. No completed TEKS instructional cycle added; mapped catalog entries do not certify complete teaching/remediation/reassessment.

Next: authorized preview slow/expired-session lessons, sign-out/in and second-device/physical-phone persistence with existing data intact. Real Supabase/Stripe and issue #5's three complete new/existing-account journeys, formal review and explicit owner approval remain release gates.
