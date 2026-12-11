# Full Simulation server/client contract — November 30, 2026

## Inspection and scope

Isolated local branch `test/full-simulation-server-integration-nov30` continues draft
#134 from published `3501b133f0733ac02e317eaad9bf1c1aa6050e05` and its identical
local tree. Inspected main `8b186b36dcc74d0261bf4c72355d29e2d7ab0988`, issues #5/#66,
20 open PRs, tests and prior work. Heads unchanged before this change.

## Defect found and fixed

Actual server/SDK HTTP testing confirmed the existing administrator contract:
200 with allowed:true, isAdministrator:true and isSubscriber:false. The runner
incorrectly required isSubscriber:true and blocked this server-authorized account.
It now requires HTTP 200 AND allowed:true AND either isSubscriber:true OR
isAdministrator:true, with strict booleans. No local role or editable metadata is
consulted. Server policy, administrator configuration, subscriber flow and all
server authorization remain unchanged. This aligns the browser with existing
server decisions; it does not create an administrator entitlement.

## Added verification

- HTTP integration test spawns the actual `server.mjs` and installed Supabase SDK
  on an ephemeral local port. A child-only preload intercepts fetch; it never falls
  through to the network and rejects upstream writes/unrecognized origins/paths.
  Child environment is explicitly whitelisted with dummy keys and no live billing.
- Eight HTTP cases: absent bearer (no upstream calls), invalid bearer (no privileged
  storage reads), free user with self-upgrade metadata (403), subscriber (200),
  existing server-configured administrator (200), unavailable usage (503), missing
  service key and mismatched project (503 after identity validation, no privileged
  storage). Assert verified-user query identity, correct client keys and no-store.
- Five executable runner contract tests: administrator and subscriber success;
  non-200, denied and string-valued administrator responses remain blocked. The
  administrator case failed before the fix (no start); other four already passed.
- Existing source assertion updated to the strict server role disjunction. Added
  administrator response cases at both browser viewports, extending 24 to 26
  intended scenarios. Existing progress/access coverage retained.

## Executed local evidence

- Focused HTTP/role/access tests **25/25 passed** (includes one HTTP parent test).
- Full suite **637/637 passed**; fresh main **534/534 passed**.
- Explicit mathematical notation/Test Prep answer-key/Quick Check **7/7 passed**.
- `npm run check`, new fixture/tests/harness syntax, whitespace checks passed.
- Browser CI outcome/logs and preview evidence are recorded on PR #134 after
  execution, not inferred from local tests. Local browser unavailability remains;
  no repeat download or network-restriction changes attempted.

## Safety, limits and remaining work

The HTTP test runs real application routing and SDK serialization, but upstream
Auth/REST results are synthetic. This does not prove actual Supabase cryptographic
token validation, RLS, real persisted entitlement, Stripe reconciliation or backend
progress persistence. The fixture never performs an external HTTP call or database
write. A failed test may simulate an attempted write, but it is blocked and flagged.
Browser administrator cases use the same synthetic contract, not a real account.

Before approval, preview-test actual administrator/subscriber/free/cancelled accounts,
then completion/backend history after sign-out/in and on a second device/physical
phone. Issue #5's three-pass full journey, formal review and other draft dependencies
remain unresolved. No merge, production deployment, secrets/prices/billing/security
policy changes, customer charges or student-record mutation. No complete TEKS
instructional cycle authored.

Docs checked November 30: https://supabase.com/changelog.md and
https://supabase.com/docs/reference/javascript/auth-getuser.
