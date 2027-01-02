// Optional isolated integration test: requires Playwright and a local Chromium.
// No production URL, credentials, database or payment service is used.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.resolve(fileURLToPath(new URL('../../public/', import.meta.url)));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
const server = http.createServer(async (req, res) => {
  try {
    assert.equal(req.method, 'GET');
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const filename = path.resolve(root, `.${pathname}`);
    assert.ok(filename.startsWith(`${root}${path.sep}`));
    const content = await fs.readFile(filename);
    res.writeHead(200, { 'Content-Type': types[path.extname(filename)] || 'application/octet-stream' });
    res.end(content);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;

async function runScenario(viewport, scenario) {
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  const posts = [];
  const tokens = [];
  const unexpectedExternal = [];
  const signedIn = scenario !== 'guest';
  const originalSession = { access_token: 'synthetic-token', user: { id: 'synthetic-student' } };
  let session = signedIn ? originalSession : null;
  const refreshScenario = ['expired-retry', 'refresh-other-account'].includes(scenario);
  const queuedScenario = scenario === 'queued-retry' || scenario === 'unconfirmed-record' || scenario === 'account-replay' || refreshScenario;
  const refreshedSession = { access_token: scenario === 'refresh-other-account' ? 'other-synthetic-token' : 'fresh-synthetic-token',
    user: { id: scenario === 'refresh-other-account' ? 'other-student' : 'synthetic-student' } };
  let allowSave = false;
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.hostname === 'cdn.jsdelivr.net' && url.pathname === '/npm/@supabase/supabase-js@2') {
      return route.fulfill({ contentType: 'text/javascript', body:
        `window.__qaSession = ${JSON.stringify(session)}; window.__qaRefreshCount = 0;
        window.supabase = { createClient: () => ({ auth: {
          getSession: async () => ({ data: { session: window.__qaSession }, error: null }),
          refreshSession: async () => { window.__qaRefreshCount++; window.__qaSession = ${JSON.stringify(refreshedSession)};
            return { data: { session: window.__qaSession }, error: null }; }
        } }) };` });
    }
    if (url.origin !== origin) {
      unexpectedExternal.push(url.origin);
      return route.abort();
    }
    if (url.pathname === '/public-auth-config.js') return route.fulfill({ contentType: 'text/javascript',
      body: 'window.TOLUX_PUBLIC_CONFIG = { url: "https://example.supabase.co", publishableKey: "sb_publishable_dummy" };' });
    if (url.pathname === '/assessment-progress.js' && scenario === 'missing-helper') return route.abort();
    if (url.pathname === '/api/lesson-progress') {
      assert.equal(request.method(), 'POST');
      const token = request.headers().authorization;
      assert.ok(['Bearer synthetic-token', 'Bearer fresh-synthetic-token'].includes(token), 'Never upload under the other account');
      tokens.push(token);
      posts.push(request.postDataJSON());
      const report = posts.at(-1);
      const { completion_id, ...fields } = report;
      const activity = { ...fields, client_completion_id: completion_id };
      const status = !allowSave && scenario !== 'unconfirmed-record' ? 503
        : refreshScenario && token === 'Bearer synthetic-token' ? 401 : 200;
      // Even HTTP 200 must not clear the queue when the record is not this completion.
      if (!allowSave && scenario === 'unconfirmed-record') activity.client_completion_id = 'wrong-completion';
      return route.fulfill({ status, json: { activity } });
    }
    return route.continue();
  });
  try {
    await page.goto(`${origin}/test-prep.html`);
    await page.locator('[data-test-prep-mode="quick"]').click();
    for (let i = 1; i <= 10; i++) {
      assert.equal(await page.locator('#testProgressLabel').textContent(), `Question ${i} of 10`);
      const choices = page.locator('#questionChoices input');
      const multi = await choices.first().getAttribute('type') === 'checkbox';
      const required = multi ? Number((await page.locator('#questionMessage').textContent()).match(/Select (\d+)/)[1]) : 1;
      for (let index = 0; index < required; index++) await choices.nth(index).check();
      await page.locator(i === 10 ? '#submitTest' : '#nextTestQuestion').click();
    }
    await page.locator('#testResults').waitFor({ state: 'visible' });
    const summary = await page.locator('#scoreSummary').textContent();
    assert.match(summary, /points.*%/);
    const status = page.locator('#testPrepSaveStatus');
    const retry = page.locator('[data-test-prep-retry-save]');
    const expected = scenario === 'missing-helper' ? 'Progress could not be saved'
      : scenario === 'guest' ? 'Saved only on this device.' : 'Saved on this device for this account.';
    await status.filter({ hasText: expected }).waitFor();
    const before = await page.evaluate(() => ({ ...localStorage }));
    assert.equal(posts.length, queuedScenario ? 1 : 0);

    // Exercise the actual native dialog and real Retake listener, not function stubs.
    const cancelled = page.waitForEvent('dialog');
    const cancelClick = page.locator('#retakeQuickCheck').click();
    const dialog = await cancelled;
    assert.equal(dialog.type(), 'confirm');
    assert.match(dialog.message(), /not confirmed saved/);
    await dialog.dismiss();
    await cancelClick;
    assert.equal(await page.locator('#testResults').isVisible(), true);
    assert.equal(await page.locator('#scoreSummary').textContent(), summary);
    assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), before);

    if (scenario === 'account-replay') {
      const queueKey = 'toluxTestPrepPendingProgress:v2:synthetic-student';
      const pendingBytes = before[queueKey];
      assert.deepEqual(JSON.parse(pendingBytes), [posts[0]]);
      session = null;
      let exitWarnings = 0;
      page.once('dialog', async exit => {
        assert.equal(exit.type(), 'beforeunload');
        exitWarnings++;
        await exit.accept();
      });
      await page.reload();
      assert.equal(exitWarnings, 1, 'Unconfirmed result must request a real exit warning');
      assert.equal((await page.evaluate(() => window.toluxTestPrepProgress.flushPending())).status, 'signed-out');
      assert.equal(posts.length, 1, 'Signed-out reload must not upload');
      assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), before);

      session = { access_token: 'other-synthetic-token', user: { id: 'other-student' } };
      await page.reload();
      assert.equal((await page.evaluate(() => window.toluxTestPrepProgress.flushPending())).status, 'empty');
      assert.equal(posts.length, 1, 'Another account must not upload the original queue');
      assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), before);

      session = originalSession;
      allowSave = true;
      await page.reload();
      await page.waitForFunction(key => localStorage.getItem(key) === '[]', queueKey);
      assert.equal(posts.length, 2, 'Original account should automatically replay once');
      assert.deepEqual(posts[1], posts[0], 'Reload must preserve the exact original report');
      const after = await page.evaluate(() => ({ ...localStorage }));
      assert.deepEqual(after, { ...before, [queueKey]: '[]' }, 'Only the acknowledged queue may change');
      console.log(JSON.stringify({ accountReplay: true, signedOutPosts: 0, otherAccountPosts: 0,
        originalAccountReplay: 1, exitWarnings, viewport }));
    } else if (scenario === 'refresh-other-account') {
      allowSave = true;
      await retry.click();
      await status.filter({ hasText: 'Saved on this device for this account.' }).waitFor();
      await page.waitForFunction(() => !document.querySelector('[data-test-prep-retry-save]').disabled);
      assert.equal(await page.evaluate(() => window.__qaRefreshCount), 1);
      assert.equal(posts.length, 2, 'A different refreshed owner must not cause another POST');
      assert.deepEqual(posts[1], posts[0]);
      assert.deepEqual(tokens, ['Bearer synthetic-token', 'Bearer synthetic-token']);
      assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), before);
      assert.equal(await retry.isVisible(), true);
      await retry.click();
      await status.filter({ hasText: 'Sign back into the original account' }).waitFor();
      assert.equal(posts.length, 2, 'Further Retry under another account must remain blocked');
      assert.equal(await page.evaluate(() => window.__qaRefreshCount), 1);
      assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), before);
      assert.equal(await page.locator('#scoreSummary').textContent(), summary);
      console.log(JSON.stringify({ refreshOwnership: 'blocked-other-account', refreshCount: 1, viewport }));
    } else if (scenario === 'queued-retry' || scenario === 'expired-retry' || scenario === 'unconfirmed-record') {
      assert.equal(await retry.isVisible(), true);
      assert.equal(posts[0].module_id, 'test-prep-quick-check');
      assert.equal(posts[0].item_records.length, 10);
      const percent = Number(summary.match(/(\d+)%/)[1]);
      assert.equal(posts[0].mastery_score, percent);
      allowSave = true;
      await retry.click();
      await status.filter({ hasText: 'Saved to your Tolux progress dashboard.' }).waitFor();
      assert.equal(await retry.isVisible(), false);
      assert.equal(posts.length, scenario === 'expired-retry' ? 3 : 2);
      for (const report of posts) assert.deepEqual(report, posts[0], 'Retry must send the exact same completion');
      if (scenario === 'expired-retry') {
        assert.equal(await page.evaluate(() => window.__qaRefreshCount), 1);
        assert.deepEqual(tokens, ['Bearer synthetic-token', 'Bearer synthetic-token', 'Bearer fresh-synthetic-token']);
        console.log(JSON.stringify({ refreshOwnership: 'same-account-recovered', refreshCount: 1, viewport }));
      }
      const queue = await page.evaluate(() => JSON.parse(localStorage.getItem('toluxTestPrepPendingProgress:v2:synthetic-student')));
      assert.deepEqual(queue, []);
      let prompted = false;
      page.once('dialog', async prompt => { prompted = true; await prompt.dismiss(); });
      await page.locator('#retakeQuickCheck').click();
      assert.equal(await page.locator('#testRunner').isVisible(), true);
      assert.equal(prompted, false);
    } else {
      assert.equal(await retry.isVisible(), scenario === 'missing-helper');
      const accepted = page.waitForEvent('dialog');
      const acceptClick = page.locator('#retakeQuickCheck').click();
      await (await accepted).accept();
      await acceptClick;
      assert.equal(await page.locator('#testRunner').isVisible(), true);
      assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), before, 'Discard must not delete stored records');
    }
    assert.deepEqual(pageErrors, []);
    assert.deepEqual(unexpectedExternal, [], 'All external traffic must be intercepted or blocked');
    console.log(JSON.stringify({ scenario, viewport, passed: true, postCount: posts.length }));
  } finally { await context.close(); }
}

async function runAccessScenario(viewport, scenario) {
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  const unexpectedExternal = [];
  const apiTokens = [];
  page.on('pageerror', error => errors.push(error.message));
  const original = { access_token: 'access-old-token', user: { id: 'synthetic-subscriber' } };
  const initial = scenario === 'signed-out' ? null : original;
  let grant = false;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.hostname === 'cdn.jsdelivr.net' && url.pathname === '/npm/@supabase/supabase-js@2') {
      return route.fulfill({ contentType: 'text/javascript', body:
        `window.__qaSession = ${JSON.stringify(initial)}; window.__qaRefreshCount = 0;
        window.supabase = { createClient: () => ({ auth: {
          getSession: async () => ({ data: { session: window.__qaSession }, error: null }),
          refreshSession: async () => { window.__qaRefreshCount++;
            window.__qaSession = { access_token: 'access-fresh-token', user: { id: 'synthetic-subscriber' } };
            return { data: { session: window.__qaSession }, error: null }; }
        } }) };` });
    }
    if (url.origin !== origin) { unexpectedExternal.push(url.origin); return route.abort(); }
    if (url.pathname === '/public-auth-config.js') return route.fulfill({ contentType: 'text/javascript',
      body: 'window.TOLUX_PUBLIC_CONFIG = { url: "https://example.supabase.co", publishableKey: "sb_publishable_dummy" };' });
    if (url.pathname === '/api/test-prep/full-access') {
      assert.equal(request.method(), 'GET');
      const token = request.headers().authorization;
      assert.ok(['Bearer access-old-token', 'Bearer access-fresh-token'].includes(token));
      apiTokens.push(token);
      if (scenario === 'subscriber' && apiTokens.length === 1) await gate;
      if (!grant) {
        if (scenario === 'free') return route.fulfill({ status: 403, json: { allowed: false, upgradeRequired: true } });
        if (scenario === 'offline') return route.abort();
        if (scenario === 'malformed') return route.fulfill({ status: 200, contentType: 'application/json', body: 'not-json' });
        if (scenario === 'expired-token' && apiTokens.length === 1) return route.fulfill({ status: 401, json: { allowed: false } });
      }
      return route.fulfill({ status: 200, json: scenario === 'administrator'
        ? { allowed: true, isSubscriber: false, isAdministrator: true }
        : { allowed: true, isSubscriber: true } });
    }
    assert.ok(!url.pathname.startsWith('/api/'), 'Access checks must not call payment/progress APIs');
    return route.continue();
  });
  try {
    await page.goto(`${origin}/test-prep.html`);
    const button = page.locator('[data-test-prep-mode="full"]');
    const apiSeen = scenario === 'subscriber' ? page.waitForRequest(request => request.url().endsWith('/api/test-prep/full-access')) : null;
    await button.click();
    if (apiSeen) {
      await apiSeen;
      assert.equal(await button.isDisabled(), true);
      assert.equal(await button.textContent(), 'Checking access…');
      assert.equal(await page.locator('#testRunner').isVisible(), false);
      release();
    }
    const allowed = ['subscriber', 'administrator', 'expired-token'].includes(scenario);
    if (!allowed) {
      const expected = scenario === 'signed-out' ? 'Sign in required for the Full Simulation.'
        : scenario === 'free' ? 'An active Tolux subscription is required' : 'Full Simulation access could not be verified.';
      await page.locator('#testPrepModeMessage').filter({ hasText: expected }).waitFor();
      assert.equal(await page.locator('#testRunner').isVisible(), false);
      assert.equal(await button.isDisabled(), false);
      assert.equal(await button.textContent(), 'Start Full Simulation');
      assert.equal(apiTokens.length, scenario === 'signed-out' ? 0 : 1);
      // A later valid synthetic sign-in/entitlement response must trigger a fresh check.
      grant = true;
      await page.evaluate(value => { window.__qaSession = value; }, original);
      await button.click();
    }
    await page.locator('#testRunner').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#testProgressLabel').textContent(), 'Question 1 of 50');
    assert.equal(await button.isDisabled(), false);
    assert.equal(await page.locator('#testResults').isVisible(), false);
    if (scenario === 'expired-token') {
      assert.deepEqual(apiTokens, ['Bearer access-old-token', 'Bearer access-fresh-token']);
      assert.equal(await page.evaluate(() => window.__qaRefreshCount), 1);
    } else {
      assert.equal(apiTokens.length, ['subscriber', 'administrator', 'signed-out'].includes(scenario) ? 1 : 2);
      assert.equal(await page.evaluate(() => window.__qaRefreshCount), 0);
    }
    assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), {});
    assert.deepEqual(errors, []);
    assert.deepEqual(unexpectedExternal, []);
    console.log(JSON.stringify({ fullAccess: scenario, viewport, passed: true, entitlementChecks: apiTokens.length }));
  } finally { release(); await context.close(); }
}

async function runDashboardRetry(viewport) {
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [], network = [];
  page.on('pageerror', error => errors.push(error.message));
  await context.route('**/*', route => { network.push(route.request().url()); return route.abort(); });
  try {
    await page.setContent('<main><h1>Isolated dashboard recovery QA</h1><p id="progressStatus" aria-live="polite"></p></main>');
    const app = await fs.readFile(path.join(root, 'app.js'), 'utf8');
    const fn = app.slice(app.indexOf('async function refreshDashboardProgress('), app.indexOf('\nfunction updateDashboardActivity('));
    assert.match(fn, /Retry account progress/);
    await page.addScriptTag({ content: `
      var progressRefreshSequence = 0;
      window.__session = { access_token: 'synthetic-owner', user: { id: 'owner-a' } };
      window.__calls = 0; window.__allow = false; window.__hold = false;
      window.__fallbackOwners = [];
      window.toluxTestPrepProgress = { flushPending: async () => {} };
      const supabaseClient = { auth: { getSession: async () => ({ data: { session: window.__session } }) } };
      async function syncPendingLessonProgress() {}
      function readLocalLessonActivities(owner) { window.__fallbackOwners.push(owner || null); return []; }
      function renderDeviceOnlyTestPrep() {}
      function renderDashboardProgress(activities, source) { document.querySelector('#progressStatus').textContent = source === 'account' ? 'Synced' : ''; }
      window.fetch = async () => { window.__calls++;
        if (window.__hold) await new Promise(resolve => { window.__release = resolve; });
        return { status: window.__allow ? 200 : 503, ok: window.__allow,
          json: async () => ({ activities: [] }) };
      };
      ${fn}
    ` });
    await page.evaluate(() => refreshDashboardProgress(window.__session));
    assert.equal(await page.evaluate(() => window.__fallbackOwners.at(-1)), 'owner-a');
    const retry = page.getByRole('button', { name: 'Retry account progress', exact: true });
    await retry.waitFor();
    await page.evaluate(() => { window.__allow = true; window.__hold = true; });
    await retry.focus(); await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__calls === 2 && typeof window.__release === 'function');
    assert.equal(await retry.isDisabled(), true);
    await page.evaluate(() => { window.__hold = false; window.__release(); });
    await page.waitForFunction(() => document.querySelector('#progressStatus').textContent === 'Synced');
    assert.equal(await retry.count(), 0);
    await page.evaluate(async () => { window.__allow = false; await refreshDashboardProgress(window.__session); });
    await retry.click();
    await page.waitForFunction(() => window.__calls === 4 && !document.querySelector('#progressStatus button').disabled);
    assert.equal(await retry.count(), 1);
    await page.evaluate(() => { window.__session = { access_token: 'other-token', user: { id: 'owner-b' } }; });
    await retry.click();
    await page.waitForFunction(() => window.__fallbackOwners.at(-1) === null);
    assert.equal(await page.evaluate(() => window.__calls), 4, 'Other owner must not trigger history fetch');
    await page.evaluate(async () => {
      const stale = document.querySelector('#progressStatus button');
      await refreshDashboardProgress(null);
      stale.click();
    });
    assert.equal(await retry.count(), 0);
    assert.equal(await page.evaluate(() => window.__calls), 4);
    assert.deepEqual(errors, []); assert.deepEqual(network, []);
    console.log(JSON.stringify({ dashboardRetry: true, viewport, passed: true, keyboardRecovery: true }));
  } finally { await context.close(); }
}

async function runReadinessDiagnostic(viewport, scenario) {
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [], external = [], posts = [];
  page.on('pageerror', error => errors.push(error.message));
  let allowSave = false;
  const owner = { access_token: 'synthetic-diagnostic', user: { id: 'diagnostic-owner' } };
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.hostname === 'cdn.jsdelivr.net' && url.pathname === '/npm/@supabase/supabase-js@2') {
      return route.fulfill({ contentType: 'text/javascript', body: `
        window.__diagnosticSession = ${JSON.stringify(scenario === 'guest' ? null : owner)};
        window.supabase = { createClient: () => ({ auth: {
          getSession: async () => ({ data: { session: window.__diagnosticSession } }),
          refreshSession: async () => ({ data: { session: window.__diagnosticSession } })
        } }) };` });
    }
    if (url.origin !== origin) { external.push(url.origin); return route.abort(); }
    if (url.pathname === '/public-auth-config.js') return route.fulfill({ contentType: 'text/javascript',
      body: 'window.TOLUX_PUBLIC_CONFIG = { url: "https://example.supabase.co", publishableKey: "sb_publishable_dummy" };' });
    if (url.pathname === '/api/lesson-usage') return route.fulfill({ json: {
      allowed: true, isSubscriber: false, isFreeDiagnostic: scenario === 'guest'
    } });
    if (url.pathname === '/api/growth-event') return route.fulfill({ json: { ok: true } });
    if (url.pathname === '/api/lesson-progress') {
      assert.equal(scenario === 'guest', false, 'Guest diagnostic must never upload');
      assert.equal(request.headers().authorization, 'Bearer synthetic-diagnostic');
      posts.push(request.postDataJSON());
      const report = posts.at(-1);
      return route.fulfill({ status: allowSave ? 200 : 503, json: allowSave
        ? { activity: { ...report, client_completion_id: report.completion_id } }
        : { error: 'Synthetic outage' } });
    }
    return route.continue();
  });
  try {
    await page.goto(`${origin}/lesson.html?module=alg1-a5a-linear-equations&start=diagnostic`);
    await page.waitForFunction(() => document.querySelector('#lessonStage').textContent.startsWith('Quick Readiness Check'));
    // The shipped Batch 9 overlay reveals a solution after a miss and locks
    // resubmission. Follow its actual review-and-continue flow; do not bypass it.
    await page.locator('#lessonAnswer').fill('3x + 4');
    await page.locator('#submitLessonAnswer').click();
    await page.waitForFunction(() => document.querySelector('#lessonFeedback').textContent.includes('Not quite yet.'));
    await page.locator('[data-batch9-reveal="true"]').waitFor();
    assert.equal(await page.locator('#lessonAnswer').isDisabled(), true);
    assert.match(await page.locator('#lessonFeedback').textContent(), /Final answer: 3x \+ 12/);
    await page.locator('#nextLessonStep').click();
    await page.waitForFunction(() => document.querySelector('#lessonContent').textContent.includes('A5A-D02'));
    await page.locator('#lessonAnswer').fill('7x - 3');
    await page.locator('#submitLessonAnswer').click();
    await page.locator('#nextLessonStep').click();
    const status = page.locator('#diagnosticSaveStatus');
    await status.waitFor();
    assert.match(await page.locator('#lessonContent').textContent(), /50%[\s\S]*1 of 2 readiness questions/);
    assert.match(await page.locator('#lessonContent').textContent(), /Review these prerequisite skills/);
    if (scenario === 'guest') {
      await page.waitForFunction(() => document.querySelector('#diagnosticSaveStatus').textContent.includes('device only'));
      assert.equal(posts.length, 0);
      assert.equal(await page.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('toluxPendingLessonProgress:'))), false);
    } else {
      await page.waitForFunction(() => document.querySelector('#diagnosticSaveStatus').textContent.includes('account that started'));
      const first = structuredClone(posts[0]);
      const retry = page.locator('#retryDiagnosticSaveBtn');
      if (scenario === 'account-switch') {
        await page.evaluate(() => { window.__diagnosticSession = { access_token: 'other-token', user: { id: 'other-owner' } }; });
        await retry.click();
        await page.waitForFunction(() => !document.querySelector('#retryDiagnosticSaveBtn').disabled);
        assert.equal(posts.length, 1, 'Switched account must not receive diagnostic');
        await page.evaluate(session => { window.__diagnosticSession = session; }, owner);
      }
      allowSave = true;
      await retry.click();
      await page.waitForFunction(() => document.querySelector('#diagnosticSaveStatus').textContent.includes('saved to your Tolux account'));
      assert.deepEqual(posts.at(-1), first, 'Retry preserves exact completion and first attempts');
      assert.equal(first.mastery_score, 50);
      assert.equal(first.owner_user_id, owner.user.id);
    }
    assert.deepEqual(errors, []); assert.deepEqual(external, []);
    console.log(JSON.stringify({ readinessDiagnostic: scenario, viewport, passed: true }));
  } finally { await context.close(); }
}

async function runDirectProgressRefresh(viewport, scenario) {
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [], posts = [], tokens = [], external = [];
  let recover = false;
  page.on('pageerror', error => errors.push(error.message));
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin !== origin) { external.push(url.origin); return route.abort(); }
    if (url.pathname === '/__direct-progress-qa') return route.fulfill({ contentType: 'text/html', body: '<main>Isolated direct-save QA</main>' });
    if (url.pathname === '/api/lesson-progress') {
      assert.equal(request.method(), 'POST');
      const token = request.headers().authorization;
      assert.ok(['Bearer direct-old', 'Bearer direct-fresh'].includes(token), 'Never POST using another owner');
      tokens.push(token); const report = request.postDataJSON(); posts.push(report);
      const unauthorized = !recover && (posts.length === 1 || scenario === 'repeated-401');
      return route.fulfill({ status: unauthorized ? 401 : 200, json: unauthorized ? { error: 'Synthetic expired token' }
        : { activity: { ...report, client_completion_id: report.completion_id } } });
    }
    assert.equal(url.pathname, '/practice-progress.mjs', 'No other app/API route belongs to this isolated scenario');
    assert.equal(request.method(), 'GET');
    return route.continue();
  });
  try {
    await page.goto(`${origin}/__direct-progress-qa`);
    const result = await page.evaluate(async scenario => {
      const { persistPracticeCompletion } = await import('/practice-progress.mjs');
      const report = { owner_user_id: 'direct-owner', completion_id: 'browser-direct-attempt',
        module_id: 'diagnostic-alg1-a5a-linear-equations', mastery_score: 50,
        item_records: [{ item_id: 'A5A-D01', first_attempt_correct: false, attempt_count: 2 }] };
      const original = { access_token: 'direct-old', user: { id: 'direct-owner' } };
      let active = original, refreshes = 0, bodyReads = 0;
      localStorage.setItem('qa-unrelated-evidence', 'preserve');
      const options = { report, storage: localStorage, requestTimeoutMs: 1000,
        getSession: async () => active,
        refreshSession: async () => {
          refreshes++;
          active = scenario === 'other-owner'
            ? { access_token: 'direct-other', user: { id: 'different-owner' } }
            : { access_token: 'direct-fresh', user: { id: 'direct-owner' } };
          return active;
        }, fetchImpl: async (url, init) => {
          const response = await fetch(url, init);
          // Exercise real browser fetch/storage/imports, modeling a transport
          // whose unauthorized JSON never settles. No actual SDK is mocked in.
          return response.status === 401 ? { status: 401, ok: false,
            json() { bodyReads++; return new Promise(() => {}); } } : response;
        } };
      window.__directRetry = async () => { active = original; return persistPracticeCompletion(options); };
      return { result: await persistPracticeCompletion(options), report, refreshes, get bodyReads() { return bodyReads; },
        storage: { ...localStorage } };
    }, scenario);
    assert.equal(result.refreshes, 1); assert.equal(result.bodyReads, 0);
    assert.equal(result.result.synced, scenario === 'success');
    assert.equal(posts.length, scenario === 'other-owner' ? 1 : 2);
    assert.deepEqual(tokens, scenario === 'other-owner' ? ['Bearer direct-old'] : ['Bearer direct-old', 'Bearer direct-fresh']);
    for (const report of posts) assert.deepEqual(report, result.report);
    const pending = 'toluxPendingLessonProgress:browser-direct-attempt';
    assert.equal(result.storage['qa-unrelated-evidence'], 'preserve');
    if (scenario === 'success') assert.equal(result.storage[pending], undefined);
    else {
      assert.equal(result.result.pendingSaved, true);
      assert.equal(result.storage[pending], JSON.stringify(result.report));
      recover = true;
      assert.equal((await page.evaluate(() => window.__directRetry())).synced, true);
      assert.equal(await page.evaluate(key => localStorage.getItem(key), pending), null);
      assert.deepEqual(posts.at(-1), result.report);
    }
    assert.equal(await page.evaluate(() => localStorage.getItem('qa-unrelated-evidence')), 'preserve');
    assert.deepEqual(errors, []); assert.deepEqual(external, []);
    console.log(JSON.stringify({ directProgressRefresh: scenario, viewport, passed: true, posts: posts.length }));
  } finally { await context.close(); }
}

async function runLessonSessionRecovery(viewport, scenario) {
  const accountTransition = ['guest-signin', 'bridge-signin'].includes(scenario);
  const readinessHeartbeat = scenario.startsWith('readiness-heartbeat-');
  const readinessGuest = scenario === 'readiness-heartbeat-guest';
  const heartbeats = [];
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errors = [], external = [], usage = [], progress = [];
  page.setDefaultTimeout(10000);
  page.on('pageerror', error => errors.push(error.message));
  let recovered = false;
  await page.addInitScript(scenario => {
    if (scenario.includes('heartbeat-')) {
      const interval = window.setInterval.bind(window);
      window.setInterval = (fn, delay, ...args) => {
        if (delay === 15000) { window.__sendHeartbeat = fn; return 1; }
        return interval(fn, delay, ...args);
      };
    }
    // Accelerate only this isolated context's 15-second await deadlines.
    const timer = window.setTimeout.bind(window);
    window.setTimeout = (fn, delay, ...args) => timer(fn, delay === 15000 && !scenario.startsWith('help-') && !['double-submit', 'question-change', 'question-denial'].includes(scenario) ? 100 : delay, ...args);
    const nativeFetch = window.fetch.bind(window);
    let heldUsage = false;
    window.fetch = async (...args) => {
      const response = await nativeFetch(...args);
      if (scenario.startsWith('heartbeat-') && args[0] === '/api/trial-heartbeat') {
        return new Promise(resolve => { window.__releaseHeartbeat = () => resolve(response); });
      }
      if (args[0] === '/api/lesson-usage' && window.__lessonStall && scenario.startsWith('help-')) {
        return new Promise(resolve => (window.__heldHelp ||= []).push(() => resolve(response)));
      }
      if (args[0] !== '/api/lesson-usage' || !window.__lessonStall || !['headers', 'body', 'double-submit', 'question-change', 'question-denial'].includes(scenario)) return response;
      if (['question-change', 'question-denial'].includes(scenario) && heldUsage) return response;
      heldUsage = true;
      const pending = new Promise(resolve => { window.__releaseUsage = () => resolve(scenario !== 'body' ? response : { allowed: true, isSubscriber: true }); });
      return scenario !== 'body' ? pending : { status: response.status, ok: response.ok, json: () => pending };
    };
  }, scenario);
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.hostname === 'cdn.jsdelivr.net' && url.pathname === '/npm/@supabase/supabase-js@2') {
      return route.fulfill({ contentType: 'text/javascript', body: `
        window.__lessonStall = true;
        window.__sessionReply = ${JSON.stringify(scenario === 'guest-signin' || readinessGuest ? null : scenario === 'bridge-signin'
          ? { access_token: 'tolux-free-diagnostic', user: null } : { access_token: 'lesson-owner-token', user: { id: 'lesson-owner' } })};
        window.__releaseLessonSDK = null;
        const stalled = () => new Promise(resolve => { window.__releaseLessonSDK = resolve; });
        window.supabase = { createClient: () => ({ auth: {
          getSession: async () => window.__lessonStall && ${JSON.stringify(scenario)} === 'lookup'
            ? stalled() : { data: { session: window.__sessionReply } },
          refreshSession: async () => window.__lessonStall ? stalled() : { data: { session: window.__sessionReply } }
        } }) };` });
    }
    if (url.origin !== origin) { external.push(url.origin); return route.abort(); }
    if (url.pathname === '/public-auth-config.js') return route.fulfill({ contentType: 'text/javascript',
      body: 'window.TOLUX_PUBLIC_CONFIG = { url: "https://example.supabase.co", publishableKey: "sb_publishable_dummy" };' });
    if (url.pathname === '/api/growth-event') return route.fulfill({ json: { ok: true } });
    if (url.pathname === '/api/trial-heartbeat' && scenario.includes('heartbeat-')) {
      heartbeats.push(request.postDataJSON());
      assert.equal(request.method(), 'POST');
      assert.equal(request.headers().authorization, 'Bearer lesson-owner-token');
      assert.deepEqual(request.postDataJSON(), { activeSeconds: 15 });
      return route.fulfill({ status: 403, json: { limitReached: true, error: 'Old free-trial limit' } });
    }
    if (url.pathname === '/api/lesson-usage') {
      assert.equal(request.method(), 'POST');
      assert.equal(request.headers().authorization, (accountTransition && !recovered) || readinessGuest ? undefined : 'Bearer lesson-owner-token');
      if (accountTransition && !recovered) await page.evaluate(() => {
        window.__sessionReply = { access_token: 'lesson-owner-token', user: { id: 'lesson-owner' } };
      });
      usage.push(request.postDataJSON());
      if (scenario === 'question-denial' && usage.length === 1) return route.fulfill({ status: 403,
        json: { allowed: false, limitReached: true, error: 'Synthetic old usage denial' } });
      return route.fulfill({ status: !recovered && scenario === 'refresh' ? 401 : !recovered && scenario === 'denial' ? 503 : 200,
        json: { allowed: recovered || accountTransition, isFreeDiagnostic: accountTransition || readinessGuest,
          isSubscriber: !readinessHeartbeat && !['heartbeat-administrator', 'heartbeat-free'].includes(scenario),
          isAdministrator: scenario === 'heartbeat-administrator', error: 'Access service temporarily unavailable. Please try again.' } });
    }
    if (url.pathname === '/api/lesson-progress') { progress.push(request.postData()); return route.abort(); }
    assert.ok(!url.pathname.startsWith('/api/'), 'No payment or other API belongs to this test');
    return route.continue();
  });
  try {
    await page.goto(`${origin}/lesson.html?module=alg1-a5a-linear-equations${scenario.startsWith('heartbeat-') ? '' : '&start=diagnostic'}`);
    if (scenario.startsWith('heartbeat-')) {
      await page.locator('#continueLessonBtn').click();
      for (let i = 0; i < 20 && await page.locator('#workedNextBtn').isVisible(); i++) await page.locator('#workedNextBtn').click();
      await page.waitForFunction(() => document.querySelector('#lessonContent').textContent.includes('A5A-G01'));
    } else await page.waitForFunction(() => document.querySelector('#lessonContent').textContent.includes('A5A-D01'));
    await page.evaluate(() => localStorage.setItem('qa-existing-evidence', 'keep-intact'));
    const before = await page.evaluate(() => ({ ...localStorage }));
    await page.locator('#lessonAnswer').fill('3x + 12');
    if (readinessHeartbeat) {
      recovered = true;
      for (let index = 0; index < 2; index++) {
        await page.evaluate(async () => { await window.__sendHeartbeat(); });
        assert.equal(await page.locator('#lessonAnswer').isDisabled(), false);
        assert.doesNotMatch(await page.locator('#lessonFeedback').innerHTML(), /Upgrade to continue/);
        if (index === 0) {
          await page.locator('#submitLessonAnswer').click();
          await page.locator('#nextLessonStep').click();
          await page.waitForFunction(() => document.querySelector('#lessonContent').textContent.includes('A5A-D02'));
        }
      }
      assert.deepEqual(heartbeats, []);
      assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), before);
      assert.deepEqual(progress, []); assert.deepEqual(errors, []); assert.deepEqual(external, []);
      console.log(JSON.stringify({ readinessHeartbeat: scenario, viewport, passed: true }));
      return;
    }
    if (scenario.startsWith('heartbeat-')) {
      recovered = true;
      await page.evaluate(() => { window.__heartbeatPromise = window.__sendHeartbeat(); });
      await page.waitForFunction(() => typeof window.__releaseHeartbeat === 'function');
      await page.locator('#lessonStuckBtn').click();
      await page.locator('#lessonFeedback').filter({ hasText: 'Hint 1' }).waitFor();
      const feedback = await page.locator('#lessonFeedback').innerHTML();
      await page.evaluate(async () => { window.__releaseHeartbeat(); await window.__heartbeatPromise; });
      if (scenario === 'heartbeat-free') {
        await page.locator('#lessonFeedback').filter({ hasText: 'Upgrade to continue' }).waitFor();
        assert.equal(await page.locator('#lessonAnswer').isDisabled(), true);
      } else {
        assert.equal(await page.locator('#lessonFeedback').innerHTML(), feedback);
        assert.equal(await page.locator('#lessonAnswer').isDisabled(), false);
        await page.locator('#lessonStuckBtn').click();
        await page.locator('#lessonFeedback').filter({ hasText: 'Hint 2' }).waitFor();
      }
      assert.equal(usage.length, 1);
      assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), before);
      assert.deepEqual(progress, []); assert.deepEqual(errors, []); assert.deepEqual(external, []);
      console.log(JSON.stringify({ lessonHeartbeatEntitlement: scenario, viewport, passed: true }));
      return;
    }
    if (scenario.startsWith('help-')) {
      recovered = true;
      await page.evaluate(scenario => {
        document.querySelector('#lessonSimilarBtn').click();
        document.querySelector(scenario === 'help-hint' ? '#lessonStuckBtn' : scenario === 'help-explain' ? '#lessonExplainBtn' : '#lessonSimilarBtn').click();
      }, scenario);
      await page.waitForFunction(() => window.__heldHelp?.length === 2);
      await page.evaluate(() => { window.__lessonStall = false; window.__heldHelp.forEach(release => release()); });
      await page.locator('#lessonStage').filter({ hasText: 'Similar Problem' }).waitFor();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.doesNotMatch(await page.locator('#lessonFeedback').innerHTML(), /<strong>Hint|Another way/);
      assert.equal(usage.length, 2);
      await page.locator('#lessonStuckBtn').click();
      await page.locator('#lessonFeedback').filter({ hasText: 'Hint 1' }).waitFor();
      assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), before);
      assert.deepEqual(progress, []); assert.deepEqual(errors, []); assert.deepEqual(external, []);
      console.log(JSON.stringify({ lessonHelpOverlap: scenario, viewport, passed: true }));
      return;
    }
    if (['question-change', 'question-denial'].includes(scenario)) {
      recovered = true;
      await page.locator('#submitLessonAnswer').click();
      await page.waitForFunction(() => typeof window.__releaseUsage === 'function');
      await page.locator('#lessonSimilarBtn').click();
      await page.locator('#lessonStage').filter({ hasText: 'Similar Problem' }).waitFor();
      const content = await page.locator('#lessonContent').innerHTML();
      const feedback = await page.locator('#lessonFeedback').innerHTML();
      await page.evaluate(() => window.__releaseUsage());
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await page.locator('#lessonContent').innerHTML(), content);
      assert.equal(await page.locator('#lessonFeedback').innerHTML(), feedback);
      assert.equal(await page.locator('#submitLessonAnswer').isDisabled(), false);
      assert.equal(await page.locator('#lessonAnswer').isDisabled(), false);
      assert.equal(usage.length, 2);
      await page.locator('#lessonAnswer').fill('definitely wrong');
      await page.locator('#submitLessonAnswer').click();
      await page.locator('#lessonFeedback').filter({ hasText: 'Not quite' }).waitFor();
      assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), before);
      assert.deepEqual(progress, []); assert.deepEqual(errors, []); assert.deepEqual(external, []);
      console.log(JSON.stringify({ lessonStaleAnswerContext: true, staleAccessDenial: scenario === 'question-denial', viewport, passed: true }));
      return;
    }
    if (scenario === 'double-submit') {
      recovered = true;
      await page.evaluate(() => {
        document.querySelector('#submitLessonAnswer').click();
        document.querySelector('#lessonAnswer').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        document.querySelector('#submitLessonAnswer').click();
      });
      await page.waitForFunction(() => typeof window.__releaseUsage === 'function');
      assert.equal(usage.length, 1, 'Click/Enter burst must share one access check');
      await page.evaluate(() => window.__releaseUsage());
      await page.locator('#lessonFeedback').filter({ hasText: 'Correct.' }).waitFor();
      assert.equal(await page.locator('#submitLessonAnswer').isDisabled(), true);
      assert.equal(await page.locator('#lessonAnswer').isDisabled(), true);
      assert.equal(usage.length, 1);
      assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), before);
      assert.deepEqual(progress, []); assert.deepEqual(errors, []); assert.deepEqual(external, []);
      console.log(JSON.stringify({ lessonSingleFlight: true, viewport, passed: true, usageRequests: usage.length }));
      return;
    }
    await page.locator('#submitLessonAnswer').click();
    await page.locator('#lessonFeedback').filter({ hasText: accountTransition ? 'Account changed' : scenario === 'denial' ? 'Unable to continue' : 'Connection problem' }).waitFor();
    assert.equal(await page.locator('[data-batch9-reveal="true"]').count(), 0, 'Session failures must not reveal the answer');
    assert.equal(usage.length, scenario === 'lookup' ? 0 : 1);
    assert.equal(await page.locator('#lessonAnswer').isDisabled(), false);
    assert.equal(await page.locator('#submitLessonAnswer').isDisabled(), false);
    assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), before);
    const failedMarkup = await page.locator('#lessonFeedback').textContent();
    if (['headers', 'body'].includes(scenario)) await page.evaluate(() => window.__releaseUsage());
    else if (scenario !== 'denial' && !accountTransition) await page.evaluate(() => {
      window.__releaseLessonSDK({ data: { session: { access_token: 'late-other-token', user: { id: 'late-other-owner' } } } });
    });
    // Let already-resolved SDK microtasks drain; do not wait a wall-clock timeout.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
    assert.equal(await page.locator('#lessonFeedback').textContent(), failedMarkup);
    assert.equal(usage.length, scenario === 'lookup' ? 0 : 1);
    recovered = true;
    await page.evaluate(() => { window.__lessonStall = false; });
    await page.locator('#submitLessonAnswer').click();
    await page.locator('#lessonFeedback').filter({ hasText: 'Correct.' }).waitFor();
    assert.equal(usage.length, scenario === 'lookup' ? 1 : 2);
    assert.equal(await page.locator('#lessonAnswer').isDisabled(), true);
    assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), before);
    assert.deepEqual(progress, []); assert.deepEqual(errors, []); assert.deepEqual(external, []);
    console.log(JSON.stringify({ lessonSessionRecovery: scenario, viewport, passed: true, usageRequests: usage.length }));
  } finally { await context.close(); }
}

async function runLessonHelpConnection(viewport, file) {
  const source = await fs.readFile(path.join(root, file), 'utf8');
  const moduleId = source.match(/['"](alg1-[^'"]+)['"]/)?.[1];
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
  const page = await context.newPage(), errors = [], unexpected = [];
  page.on('pageerror', error => errors.push(error.message));
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin || url.pathname.startsWith('/api/')) {
      unexpected.push(url.pathname); return route.abort();
    }
    if (url.pathname === '/__help-connection-qa') return route.fulfill({ contentType: 'text/html', body: `
      <div id="lessonStage">Guided Practice</div><div id="lessonContent"><div class="question-header"><span>fixture-item</span></div></div>
      <input id="lessonAnswer"><button id="submitLessonAnswer">Check</button><button id="nextLessonStep" style="display:none">Next</button>
      <div id="lessonFeedback"></div><script src="/${file}"></script>` });
    if (url.pathname.endsWith('.json')) return route.fulfill({ json: { items: [{ id: 'fixture-item', answer_key: 'synthetic-answer',
      solution_steps: [{ equation: 'synthetic-answer', explanation: 'Fixture only, not course content' }] }] } });
    if (url.pathname !== `/${file}`) { unexpected.push(url.pathname); return route.abort(); }
    return route.continue();
  });
  try {
    await page.goto(`${origin}/__help-connection-qa?module=${moduleId}`);
    // Synchronize script startup/bank load before testing the live observer.
    await page.waitForFunction(() => performance.getEntriesByType('resource').some(e => e.name.endsWith('.json')));
    await page.evaluate(() => localStorage.setItem('qa-existing-evidence', 'keep-intact'));
    for (const mode of ['connection', 'access', 'wrong', 'hint', 'alternate', 'mastery']) {
      await page.evaluate(mode => {
        document.querySelector('#lessonStage').textContent = mode === 'mastery' ? 'Mastery Check' : 'Guided Practice';
        document.querySelector('#lessonAnswer').disabled = false;
        document.querySelector('#submitLessonAnswer').disabled = false;
        document.querySelector('#nextLessonStep').style.display = 'none';
        document.querySelector('#lessonFeedback').innerHTML = {
          connection: '<div class="lesson-state lesson-state-error"><strong>Connection problem</strong><p>Please check your connection and try again.</p></div>',
          access: '<div class="lesson-state lesson-state-error"><strong>Unable to continue</strong><p>Access service temporarily unavailable. Please try again.</p></div>',
          wrong: '<p>Not quite. Try again.</p>', hint: '<p>Hint 3</p>', alternate: '<p>Another way</p>', mastery: '<p>Not quite. Try again.</p>'
        }[mode];
      }, mode);
      // Drain observer callbacks and its reconnect timer before the next state.
      await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 30)));
      const disclose = !['connection', 'access', 'mastery'].includes(mode), lock = mode === 'wrong';
      assert.equal((await page.locator('#lessonFeedback').textContent()).includes('synthetic-answer'), disclose, `${file}: ${mode} disclosure`);
      assert.equal(await page.locator('#lessonAnswer').isDisabled(), lock);
      assert.equal(await page.locator('#submitLessonAnswer').isDisabled(), lock);
      assert.equal(await page.locator('#nextLessonStep').isVisible(), lock);
      if (mode === 'connection') assert.ok((await page.locator('#lessonFeedback').textContent()).includes('Connection problem'));
      assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), { 'qa-existing-evidence': 'keep-intact' });
    }
    assert.deepEqual(errors, []); assert.deepEqual(unexpected, []);
    console.log(JSON.stringify({ lessonHelpConnection: file, viewport, passed: true, feedbackStates: 6 }));
  } finally { await context.close(); }
}

try {
  browser = await chromium.launch({ ...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {}), headless: true,
    args: ['--no-sandbox', '--disable-background-networking'] });
  console.log(`Isolated Chromium ${browser.version()}; loopback static files and synthetic responses only.`);
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
    for (const scenario of ['queued-retry', 'unconfirmed-record', 'missing-helper', 'guest', 'account-replay', 'expired-retry', 'refresh-other-account']) await runScenario(viewport, scenario);
    for (const scenario of ['signed-out', 'free', 'subscriber', 'administrator', 'expired-token', 'offline', 'malformed']) await runAccessScenario(viewport, scenario);
    await runDashboardRetry(viewport);
    for (const scenario of ['guest', 'queued-retry', 'account-switch']) await runReadinessDiagnostic(viewport, scenario);
    for (const scenario of ['success', 'other-owner', 'repeated-401']) await runDirectProgressRefresh(viewport, scenario);
    for (const scenario of ['lookup', 'refresh', 'denial', 'headers', 'body', 'guest-signin', 'bridge-signin', 'double-submit', 'question-change', 'question-denial', 'help-hint', 'help-explain', 'help-similar', 'heartbeat-subscriber', 'heartbeat-administrator', 'heartbeat-free', 'readiness-heartbeat-signed', 'readiness-heartbeat-guest']) await runLessonSessionRecovery(viewport, scenario);
    for (const file of ['a12a-help.js', 'a12b-help.js', 'batch5-help.js', 'batch6-help.js',
      'batch7-help.js', 'batch8-help.js', 'audit4-lesson-help.js', 'audit5-lesson-help.js']) await runLessonHelpConnection(viewport, file);
  }
  console.log('Browser smoke: 94/94 scenarios passed. Narrow viewport is not physical-phone QA.');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
