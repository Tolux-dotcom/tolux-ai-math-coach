# Retry unavailable account progress — December 6, 2026

## Scope and coordination

Continue draft PR #134 on isolated local branch `fix/dashboard-progress-retry-control-dec6`.
Reviewed unchanged main `8b186b36dcc74d0261bf4c72355d29e2d7ab0988`, all 20 open PR
heads, issues #5/#66, prior work and December 5 passing CI. No competing heads changed.
Inspected PR #130's actual dashboard replay implementation: it already contains the
legacy transport timeout/stop-batch work. Do not duplicate or replace its owner-binding
changes. PR #130 reconciliation remains necessary; Algebra 2 work is not touched.

## Actual change

When account history loading fails, the existing truthful device-activity fallback
now includes a native `type=button` labeled "Retry account progress". It invokes the
existing refresh flow for the original account context. It disables during retry,
ignores duplicate activation and stale controls from older refresh sequences, and
is removed by normal status rendering after successful history load or sign-out.
Repeated failures replace it with one usable retry control, not accumulating buttons.

No authentication, authorization, entitlement, save/replay, migration, billing or
database logic changed. Retry reuses the existing replay-before-history behavior;
it is not a read-only request and may retry existing pending work just as normal
refresh does. Captured account context still must pass live-owner checks before
account history loads. No new attribution or cross-account upload rule introduced.

## Executed evidence

- Six new VM tests failed before the feature, now **6/6**: labeled button, pending
  disable/duplicate guard, success cleanup, repeat-failure replacement, stale sign-out
  control, wrong-account prevention and single refreshed-token path (combined cases).
- Combined dashboard/persistence **125/125**; full Node **696/696**; fresh main
  **534/534**; zero failures/skips. Existing deadline/ownership assertions retained.
- Syntax, changed test/browser harness syntax and whitespace passed.
- Explicit math/answer-key tests **5/5**. No math, grading, keys or TEKS content changed.
- Browser harness adds two isolated desktop/narrow cases executing the actual
  dashboard refresh function in real DOM: Enter activation, pending disabled state,
  successful recovery/removal, repeated failure and stale-control rejection. Synthetic
  SDK/replay/fetch only; all external traffic blocked. Prior 28 scenarios retained.
  Execution count and exact commit/preview/CI links are recorded on PR #134.

## Limitations and release gates

Browser cases isolate the actual function/control, not full dashboard boot, real
Supabase authentication/RLS/durability, database replay, cross-device or physical-phone
behavior. Local Chromium remains unavailable under prior executable/download restriction;
browser execution uses existing CI. Narrow viewport is not a physical phone.
Underlying SDK calls still are not cancelled by await deadlines. Preceding replay
batch/legacy waits remain outside the local deadline; Retry can wait there too.

Next: reconcile PR #130's existing ownership/legacy timeout work on a separate QA
branch, then authorized real-account completion/history/sign-out/in/second-device/phone
QA. Issue #5 three consecutive new/existing-account full journeys and formal review
remain required before release. No merge, production deployment, secret/price change,
customer charge, actual student record mutation or complete TEKS instruction authored.
