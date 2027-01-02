# Lesson access request deadline — December 26, 2026

## Change

The identity waits were bounded, but lesson-usage fetch and JSON reads still
awaited indefinitely. Add a 15-second per-request deadline around headers plus
JSON for public readiness and signed-in lesson access. Best-effort AbortController
cancels transport; Promise.race also bounds transports that ignore abort. Late
completion cannot return an allow decision to the expired caller. Existing
Connection problem feedback leaves controls retryable without disclosing answers.

The request adapter returns a status/ok/parsed-JSON snapshot. A 401 body is not
read, so a hanging unauthorized body cannot block the existing single refresh.
The signed-in path retains its original-owner checks. No new automatic retries,
new grants, server entitlement or grading policy changes. Other callers of
fetchWithLessonSession retain their default fetch implementation.

## Executed local validation

- Main `98efad65`, all 21 open PR heads, issues #5/#66 and draft #134 reviewed.
  No conflicting open-head change; extend the existing draft rather than duplicate.
- New helper contract tests **0/7 before (helper absent) → 7/7 after**. Four
  public/signed header/body stalls test timeout, abort, timer cleanup, late allow
  isolation and recovery. Also 401 body bypass and fetch/JSON rejection cleanup.
  Synthetic VM promises/timers, not hosted transport evidence.
- Focused lesson/session/owner/runtime **52/52**; full **1472/1472**, no skips.
  Fresh main **564/565**, same stale homepage assertion already fixed in draft.
- Syntax/whitespace pass; mathematical checks **21/21**. No keys/content changed.
- Local Chromium unavailable (missing executable); browser CI status in PR.

## Browser additions and limitations

Four actual-lesson scenarios: fetch-promise/body-promise stall × desktop/narrow,
15 seconds accelerated to 100ms in isolated contexts. Wrapper delegates native
loopback fetch then holds its returned promise or JSON; it models an abort-ignoring
transport, not a real slow socket. Synthetic SDK/API, no hosted Supabase or Stripe.
Assert Connection problem, no answer disclosure/locks, original-owner requests,
no progress/payment writes, unchanged local storage, no late UI/grading change,
then same-page successful retry. Retain existing 64 scenarios; total target 68.

The bound is per HTTP attempt, not a whole-journey SLA; SDK operations have their
own deadlines and a 401 can lead to one additional HTTP request. Abort cannot
undo any server-side usage already recorded. Server idempotency, real network
timeouts, hosted auth/RLS, real-account and physical-phone/cross-device durability
still need separate QA. Heartbeat transport and module-bank loading are unchanged.

No main merge/production deploy, billing/prices/secrets/security/RLS/schema or
real student-record changes. No complete TEKS instructional cycle authored.
Next: authorized real-account preview recovery and persistent progress checks,
issue #5's three complete new/existing journeys, formal review and owner approval.
