# Preserve distinct Test Prep history — December 3, 2026

## Bounded fix

Continue draft PR #134 on isolated local branch `fix/test-prep-distinct-history-dec3`.
Reviewed unchanged main `8b186b36dcc74d0261bf4c72355d29e2d7ab0988`, all 20 open PR
heads, issues #5/#66, prior work and successful December 2 Node/browser CI.

`dedupeLessonProgressActivities` previously collapsed records using only module,
completion timestamp, mastery label/score and duration. Distinct Test Prep completion
IDs with identical summaries but different per-item evidence could therefore be
saved successfully yet disappear from GET history. Three unit cases (one per mode)
and one actual-server HTTP scenario reproduced the defect before the fix.

For the three published Test Prep module IDs only, identified records now deduplicate
by module and client completion ID. Overlap between the recent-history and latest
Test Prep queries still returns one copy of the same completion. Summary fallback
for unidentified legacy records and all non-Test-Prep history behavior is unchanged.
No writes, migration, data deletion or overwrite is introduced by this read-time fix.
This does not restore records that were never persisted.

## Executed local evidence

- Focused history + server/SDK roundtrip: **19/19**. Includes distinct completions,
  duplicate projections, legacy fallback, ownership and failed-write recovery.
- Full Node suite: **675/675**, zero failures/skips.
- Fresh unchanged main: **534/534**, zero failures/skips.
- `npm run check`, explicit changed-module/test syntax and whitespace passed.
- Explicit mathematical answer-key checks: **5/5**. No math, grading or keys changed.
- Published commit, CI execution and exact preview link recorded on PR #134.

HTTP QA uses the real server, save helper and installed Supabase SDK, with dummy
environment values and a child-only synthetic upstream. It saves two distinct
completion IDs sharing all summary fields, reads both IDs and per-item evidence,
and verifies query overlap does not duplicate them. No hosted database or payment
calls. All prior access and progress regression tests remain in the suite.

## Limits and remaining work

This is not real Supabase/RLS/JWT/durable-storage, dashboard-browser, cross-device,
physical-phone or Stripe lifecycle validation. Browser CI retains existing synthetic
scenarios and does not specifically exercise this server history transformation.
Real-account preview history after completion/sign-out/in/second device/physical
phone, issue #5's three consecutive new/existing-account full journeys, dependency
reconciliation and formal review remain release gates. Recent-history query limits
and legacy deduplication are unchanged. No complete TEKS instruction authored.

No merge, production deployment, secrets/prices/entitlement/security-policy change,
customer charge or production/student data mutation.
