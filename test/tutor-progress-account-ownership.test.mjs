import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as lessonCore from '../public/lesson-core.mjs';
import * as courseCore from '../public/course-core.mjs';
import { persistPracticeCompletion } from '../public/practice-progress.mjs';
import { normalizeLessonProgressReport } from '../lesson-progress.mjs';

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const source = read('public/lesson.js')
  .replace(/import[\s\S]*?from\s+["'][^"']+["'];/g, '')
  .replace(/loadLesson\(\);\s*$/, '');
const app = read('public/app.js');
const migration = app.slice(app.indexOf('function generateProgressCompletionId('), app.indexOf('function formatCompletionDate('));
const replay = app.slice(app.indexOf('function readPendingLessonProgress('), app.indexOf('function renderDashboardProgress('));
const localReader = app.slice(app.indexOf('function readLocalLessonActivities('), app.indexOf('function readLocalTestPrepActivities('));
const dashboardRefresh = app.slice(app.indexOf('async function refreshDashboardProgress('), app.indexOf('function updateDashboardActivity('));
const module = JSON.parse(read('public/a5a-linear-equations.json'));
const owner = { access_token: 'student-a-token', user: { id: 'cefac2b0-5c7c-46ca-bc63-58900aacb001' } };
const other = { access_token: 'student-b-token', user: { id: 'cefac2b0-5c7c-46ca-bc63-58900aacb002' } };
const id = '123e4567-e89b-42d3-a456-426614174000';
const pendingKey = `toluxPendingLessonProgress:${id}`;
const localKey = `toluxLessonProgress:${module.module_id}`;

function response(status = 200, data) {
  return { fixtureAcknowledgement: data === undefined, status, ok: status >= 200 && status < 300, async json() { return data; } };
}

function fixture({ initial = owner, refreshed = { ...owner, access_token: 'refreshed-a' }, respond, storageFails = false } = {}) {
  let active = initial, refreshes = 0;
  const data = new Map(), requests = [], elements = new Map();
  const element = selector => {
    if (!elements.has(selector)) elements.set(selector, {
      style: {}, value: '', textContent: '', innerHTML: '', disabled: false, hidden: false, handlers: {},
      addEventListener(event, handler) { this.handlers[event] = handler; }, setAttribute() {}, focus() {}, append() {}
    });
    return elements.get(selector);
  };
  const storage = {
    get length() { return data.size; }, key(i) { return [...data.keys()][i] || null; },
    getItem(k) { return data.get(k) || null; },
    setItem(k, v) { if (storageFails) throw new Error('Quota exceeded'); data.set(k, String(v)); },
    removeItem(k) { data.delete(k); }
  };
  const client = { auth: {
    async getSession() { return { data: { session: active }, error: null }; },
    async refreshSession() { refreshes++; active = refreshed; return { data: { session: active }, error: null }; }
  } };
  const fetchImpl = async (url, options) => {
    requests.push({ url, options });
    const result = respond ? await respond(url, options, api) : url === '/api/lesson-progress'
      ? response() : response(200, { allowed: true, isSubscriber: false });
    if (url === '/api/lesson-progress' && result.fixtureAcknowledgement) {
      const report = JSON.parse(options.body);
      return response(200, { activity: { ...report, client_completion_id: report.completion_id } });
    }
    return result;
  };
  const context = vm.createContext({
    AbortController, setTimeout, clearTimeout,
    ...lessonCore, ...courseCore, URLSearchParams, Date, Uint8Array, Map, Set,
    document: { querySelector: element, visibilityState: 'visible', createElement: () => ({ addEventListener() {} }) },
    window: { TOLUX_PUBLIC_CONFIG: {}, supabase: { createClient() { return client; } }, crypto: { randomUUID: () => id } },
    localStorage: storage, fetch: fetchImpl, console: { warn() {}, error() {} },
    persistPracticeCompletion: options => persistPracticeCompletion({ ...options, storage, fetchImpl })
  });
  vm.runInContext(source, context);
  const run = code => vm.runInContext(code, context);
  run(`lessonModule = ${JSON.stringify(module)}; masterySummary = { label: 'Mastered', scorePercent: 100, correctCount: 5, total: 5 };`);
  const api = {
    run, requests, data, element, setActive(s) { active = s; }, get refreshes() { return refreshes; },
    bind: () => run('getLessonSession()'), save: () => run('saveLessonCompletion()'),
    access: () => run("ensureLessonAccess({ id: 'A5A-M01' })"),
    cachedAccess: () => run("countedLessonInteractions.add('A5A-M01'); ensureLessonAccess({ id: 'A5A-M01' })"),
    report: () => JSON.parse(data.get(pendingKey)),
    status: () => element('#completionSaveStatus').textContent,
    async render() { run('renderCompletion()'); await run('completionSavePromise'); },
    retry: () => element('#retryLessonSaveBtn').handlers.click(),
    local(ownerId) {
      run('globalThis.LESSON_PROGRESS_PREFIX = "toluxLessonProgress:";');
      run(localReader);
      context.localOwnerId = ownerId;
      return run('readLocalLessonActivities(localOwnerId)');
    },
    async refreshDashboard() {
      run('globalThis.progressRefreshSequence = 0; globalThis.LESSON_PROGRESS_PREFIX = "toluxLessonProgress:"; globalThis.rendered = null;');
      run(localReader + dashboardRefresh);
      run('async function syncPendingLessonProgress() {} function renderDeviceOnlyTestPrep() {} function renderDashboardProgress(activities) { globalThis.rendered = activities; }');
      await run(`refreshDashboardProgress(${JSON.stringify(owner)})`);
      return run('globalThis.rendered');
    },
    async completeMastery() {
      run("currentStageType = 'mastery_check'; stageItems = selectStageItems(lessonModule, 'mastery_check'); currentItemIndex = 0;");
      for (let i = 0; i < 5; i++) {
        run("lessonAnswer.value = getCurrentItem().answer_key; document.querySelector('#lessonExplanation').value = 'Both sides are equal, so all real x values work.';");
        await run('checkCurrentAnswer()'); run('advanceQuestion()');
      }
      await run('completionSavePromise');
    },
    dashboard() {
      run('globalThis.LESSON_PROGRESS_PREFIX = "toluxLessonProgress:"; globalThis.PENDING_PROGRESS_PREFIX = "toluxPendingLessonProgress:";');
      vm.runInContext(migration + replay, context);
      context.dashboardSession = active;
      return run('syncPendingLessonProgress(dashboardSession)');
    }
  };
  return api;
}

test('overlapping mastery submissions record exactly one response and ignore completed controls', async () => {
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  const f = fixture({ respond: async () => { await pending; return response(200, { allowed: true, isSubscriber: true }); } });
  f.run("currentStageType = 'mastery_check'; stageItems = selectStageItems(lessonModule, 'mastery_check'); currentItemIndex = 0; lessonAnswer.value = getCurrentItem().answer_key; document.querySelector('#lessonExplanation').value = 'Both sides are equal, so all real x values work.';");
  const first = f.run('checkCurrentAnswer()'), repeated = f.run('checkCurrentAnswer()');
  await new Promise(resolve => setImmediate(resolve));
  release(); await Promise.all([first, repeated]);
  assert.equal(f.requests.length, 1);
  assert.equal(f.run('masteryResults.length'), 1);
  assert.equal(f.run('getItemRecord(getCurrentItem()).attempt_count'), 1);
  await f.run('checkCurrentAnswer()');
  assert.equal(f.run('masteryResults.length'), 1);
  assert.equal(f.data.size, 0);
});

test('answer single-flight releases after denied access so a new attempt can be graded', async () => {
  let calls = 0;
  const f = fixture({ respond: () => ++calls === 1 ? response(503, { allowed: false }) : response(200, { allowed: true, isSubscriber: true }) });
  f.run("currentStageType = 'diagnostic'; stageItems = selectStageItems(lessonModule, 'diagnostic'); currentItemIndex = 0; lessonAnswer.value = getCurrentItem().answer_key;");
  await f.run('checkCurrentAnswer()');
  assert.equal(f.run('getItemRecord(getCurrentItem()).attempt_count'), 0);
  await f.run('checkCurrentAnswer()');
  assert.equal(f.run('getItemRecord(getCurrentItem()).attempt_count'), 1);
  assert.equal(calls, 2); assert.equal(f.data.size, 0);
});

test('answer single-flight still accepts a corrected response after a genuine wrong answer', async () => {
  const f = fixture();
  f.run("currentStageType = 'diagnostic'; stageItems = selectStageItems(lessonModule, 'diagnostic'); currentItemIndex = 0; lessonAnswer.value = 'definitely wrong';");
  await f.run('checkCurrentAnswer()');
  f.run('lessonAnswer.value = getCurrentItem().answer_key;');
  await f.run('checkCurrentAnswer()');
  assert.equal(f.run('getItemRecord(getCurrentItem()).attempt_count'), 2);
  assert.equal(f.run('getItemRecord(getCurrentItem()).first_attempt_correct'), false);
  assert.equal(f.data.size, 0);
});

for (const help of ['#lessonStuckBtn', '#lessonExplainBtn', '#lessonSimilarBtn']) test(`overlapping similar and ${help} access cannot apply help to an obsolete render`, async () => {
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  const f = fixture({ respond: async () => { await pending; return response(200, { allowed: true, isSubscriber: true }); } });
  f.run("currentStageType = 'guided_practice'; stageItems = selectStageItems(lessonModule, 'guided_practice'); currentItemIndex = 0; globalThis.originalItem = getCurrentItem(); renderCurrentQuestion();");
  f.data.set('existing-progress', 'keep-intact');
  const first = f.element('#lessonSimilarBtn').handlers.click();
  const second = f.element(help).handlers.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(f.requests.length, 2);
  release(); await Promise.all([first, second]);
  assert.equal(f.run('lessonQuestionRevision'), 2, 'Only the first similar render may advance the question');
  assert.equal(f.run('getItemRecord(originalItem).hint_count'), 0);
  assert.equal(f.run('hintLevel'), 0);
  assert.doesNotMatch(f.element('#lessonFeedback').innerHTML, /<strong>Hint|Another way/);
  assert.equal(f.run('masteryResults.length'), 0);
  assert.deepEqual([...f.data], [['existing-progress', 'keep-intact']]);
  await f.element('#lessonStuckBtn').handlers.click();
  assert.equal(f.run('hintLevel'), 1, 'Fresh help remains available');
});

for (const change of ['question', 'stage', 'similar', 'rerender']) test(`late answer access cannot grade after ${change} changes`, async () => {
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  const f = fixture({ respond: async () => { await pending; return response(200, { allowed: true, isSubscriber: true }); } });
  f.run("currentStageType = 'mastery_check'; stageItems = selectStageItems(lessonModule, 'mastery_check'); currentItemIndex = 0; lessonAnswer.value = getCurrentItem().answer_key; document.querySelector('#lessonExplanation').value = 'Both sides are equal, so all real x values work.'; globalThis.originalItem = getCurrentItem();");
  const check = f.run('checkCurrentAnswer()');
  await new Promise(resolve => setImmediate(resolve));
  if (change === 'question') f.run('currentItemIndex = 1; renderCurrentQuestion();');
  if (change === 'stage') f.run("currentStageType = 'recheck'; renderCurrentQuestion();");
  if (change === 'similar') f.run("activeSimilarItem = { ...getCurrentItem(), id: 'synthetic-similar' }; renderCurrentQuestion();");
  if (change === 'rerender') f.run('renderCurrentQuestion();');
  f.element('#lessonFeedback').innerHTML = 'New question feedback';
  release(); await check;
  assert.equal(f.run('getItemRecord(originalItem).attempt_count'), 0);
  assert.equal(f.run('masteryResults.length'), 0); assert.equal(f.run('recheckResults.length'), 0);
  assert.equal(f.element('#lessonFeedback').innerHTML, 'New question feedback');
  assert.equal(f.element('#submitLessonAnswer').disabled, false);
  assert.equal(f.data.size, 0);
  f.run("activeSimilarItem = null; currentStageType = 'mastery_check'; lessonAnswer.value = getCurrentItem().answer_key; document.querySelector('#lessonExplanation').value = 'Both sides are equal, so all real x values work.';");
  await f.run('checkCurrentAnswer()');
  assert.equal(f.run('masteryResults.length'), 1);
});

for (const mode of ['service-error', 'limit', 'exception', 'signout']) test(`stale ${mode} access reply cannot overwrite or lock a newer question`, async () => {
  let release, first = true;
  const pending = new Promise(resolve => { release = resolve; });
  const f = fixture({ respond: async (_url, _options, api) => {
    if (!first) return response(200, { allowed: true, isSubscriber: true });
    first = false; await pending;
    if (mode === 'exception') throw Error('synthetic offline');
    if (mode === 'signout') api.setActive(null);
    return mode === 'limit' ? response(403, { allowed: false, limitReached: true }) : response(503, { allowed: false });
  } });
  f.run("currentStageType = 'mastery_check'; stageItems = selectStageItems(lessonModule, 'mastery_check'); currentItemIndex = 0;");
  const access = f.run('ensureLessonAccess(getCurrentItem())');
  await new Promise(resolve => setImmediate(resolve));
  f.run('currentItemIndex = 1; renderCurrentQuestion();');
  f.element('#lessonFeedback').innerHTML = 'Newer question feedback';
  release(); assert.equal(await access, false);
  assert.equal(f.element('#lessonFeedback').innerHTML, 'Newer question feedback');
  assert.equal(f.run('lessonLocked'), false); assert.equal(f.run('countedLessonInteractions.size'), 0);
  assert.equal(f.element('#lessonAnswer').disabled, false);
  assert.equal(f.element('#submitLessonAnswer').disabled, false);
  assert.equal(f.run('masteryResults.length'), 0); assert.equal(f.data.size, 0);
  f.setActive(owner);
  assert.equal(await f.run('ensureLessonAccess(getCurrentItem())'), true);
});

for (const initial of [owner, null]) for (const index of [0, 1]) test(`public readiness ${index + 1} never sends a heartbeat for ${initial ? 'signed-in' : 'guest'} student`, async () => {
  const f = fixture({ initial });
  f.run(`currentStageType = 'diagnostic'; stageItems = selectStageItems(lessonModule, 'diagnostic'); currentItemIndex = ${index};`);
  f.data.set('existing-progress', 'keep-intact');
  await f.run('sendTrialHeartbeat()');
  assert.equal(f.requests.length, 0);
  assert.equal(f.run('lessonLocked'), false);
  assert.deepEqual([...f.data], [['existing-progress', 'keep-intact']]);
});

for (const phase of ['headers', 'body']) test(`old instructional heartbeat ${phase} cannot lock a newer public readiness item`, async () => {
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  const f = fixture({ respond: async () => {
    if (phase === 'headers') await pending;
    return { status: 403, ok: false, async json() { if (phase === 'body') await pending; return { limitReached: true }; } };
  } });
  f.run("currentStageType = 'guided_practice'; stageItems = selectStageItems(lessonModule, 'guided_practice'); currentItemIndex = 0;");
  const heartbeat = f.run('sendTrialHeartbeat()');
  await new Promise(resolve => setImmediate(resolve));
  f.run("currentStageType = 'diagnostic'; stageItems = selectStageItems(lessonModule, 'diagnostic'); renderCurrentQuestion();");
  f.element('#lessonFeedback').innerHTML = 'Free readiness question';
  release(); await heartbeat;
  assert.equal(f.requests.length, 1);
  assert.equal(f.run('lessonLocked'), false);
  assert.equal(f.element('#lessonFeedback').innerHTML, 'Free readiness question');
  assert.equal(f.element('#lessonAnswer').disabled, false);
  assert.equal(f.data.size, 0);
});

for (const context of ['other-item', 'other-module', 'instruction']) test(`heartbeat still enforces free-trial limit for ${context}`, async () => {
  const f = fixture({ respond: () => response(403, { limitReached: true }) });
  f.run("currentStageType = 'diagnostic'; stageItems = selectStageItems(lessonModule, 'diagnostic'); currentItemIndex = 0;");
  if (context === 'other-item') f.run("stageItems = [{ ...stageItems[0], id: 'A8A-D01' }]");
  if (context === 'other-module') f.run("lessonModule = { ...lessonModule, module_id: 'alg1-other' }");
  if (context === 'instruction') f.run("currentStageType = 'guided_practice'");
  await f.run('sendTrialHeartbeat()');
  assert.equal(f.requests.length, 1);
  assert.equal(f.run('lessonLocked'), true);
});

for (const phase of ['headers', 'body']) for (const entitlement of ['subscriber', 'administrator', 'free']) {
  test(`late heartbeat ${phase} limit respects newer server-confirmed ${entitlement} access`, async () => {
    let release;
    const pending = new Promise(resolve => { release = resolve; });
    const limit = { limitReached: true, error: 'Old free-trial limit' };
    const f = fixture({ respond: async url => {
      if (url === '/api/trial-heartbeat') {
        if (phase === 'headers') await pending;
        return { status: 403, ok: false, async json() { if (phase === 'body') await pending; return limit; } };
      }
      return response(200, { allowed: true, isSubscriber: entitlement === 'subscriber', isAdministrator: entitlement === 'administrator' });
    } });
    f.run("currentStageType = 'guided_practice'; stageItems = selectStageItems(lessonModule, 'guided_practice'); currentItemIndex = 0; renderCurrentQuestion();");
    f.data.set('existing-progress', 'keep-intact');
    const heartbeat = f.run('sendTrialHeartbeat()');
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(await f.run('ensureLessonAccess(getCurrentItem())'), true);
    f.element('#lessonFeedback').innerHTML = 'Current authorized lesson';
    release(); await heartbeat;
    assert.equal(f.run('lessonLocked'), entitlement === 'free');
    assert.equal(f.element('#lessonAnswer').disabled, entitlement === 'free');
    assert.equal(f.element('#submitLessonAnswer').disabled, entitlement === 'free');
    if (entitlement === 'free') assert.match(f.element('#lessonFeedback').innerHTML, /Upgrade to continue/);
    else {
      assert.equal(f.element('#lessonFeedback').innerHTML, 'Current authorized lesson');
      assert.equal(await f.run('ensureLessonAccess(getCurrentItem())'), true);
    }
    assert.equal(f.run('masteryResults.length'), 0);
    assert.deepEqual([...f.data], [['existing-progress', 'keep-intact']]);
    assert.equal(f.requests.filter(r => r.url === '/api/trial-heartbeat').length, 1);
    assert.ok(f.requests.every(r => r.options.headers.Authorization === `Bearer ${owner.access_token}`));
  });
}

test('Tutor grades five real mastery items and sends a server-valid owned 100% report', async () => {
  const f = fixture();
  await f.completeMastery();
  assert.match(f.status(), /Progress saved/);
  const report = JSON.parse(f.requests.find(r => r.url === '/api/lesson-progress').options.body);
  assert.equal(report.owner_user_id, owner.user.id);
  assert.equal(report.mastery_score, 100);
  assert.equal(report.item_records.length, 5);
  assert.equal(normalizeLessonProgressReport(report).client_completion_id, id);
  assert.equal(f.data.has(pendingKey), false);
  assert.equal(JSON.parse(f.data.get(localKey)).owner_user_id, owner.user.id);
});

test('Tutor queues before transmission and reuses the same completion for offline retry', async () => {
  let offline = true;
  const f = fixture({ respond() {
    assert.equal(f.report().owner_user_id, owner.user.id);
    if (offline) throw new Error('Offline');
    return response();
  } });
  await f.bind();
  assert.equal((await f.save()).synced, false);
  const report = f.data.get(pendingKey);
  offline = false;
  assert.equal((await f.save()).synced, true);
  assert.deepEqual(f.requests.map(r => r.options.body), [report, report]);
});

for (const [label, next] of [['account switch', other], ['sign-out', null]]) {
  test(`Tutor ${label} blocks counted interaction and result reassignment`, async () => {
    const f = fixture(); await f.bind(); f.setActive(next);
    assert.equal(await f.cachedAccess(), false);
    assert.equal((await f.save()).synced, false);
    assert.equal(f.requests.length, 0);
    assert.equal(f.report().owner_user_id, owner.user.id);
  });
}

test('Tutor refreshes a stale token once only for the original student', async () => {
  for (const repeated of [false, true]) {
    let calls = 0;
    const f = fixture({ respond() { return ++calls === 1 || repeated ? response(401, {}) : response(); } });
    await f.bind();
    assert.equal((await f.save()).synced, !repeated);
    assert.equal(f.refreshes, 1);
    assert.deepEqual(f.requests.map(r => r.options.headers.Authorization), ['Bearer student-a-token', 'Bearer refreshed-a']);
    assert.equal(f.data.has(pendingKey), repeated);
  }
});

test('Tutor refresh into another account cannot submit the original report', async () => {
  const f = fixture({ refreshed: other, respond: () => response(401, {}) });
  await f.bind(); assert.equal((await f.save()).synced, false);
  assert.equal(f.requests.length, 1);
  assert.equal(f.report().owner_user_id, owner.user.id);
});

test('Tutor account changes during requests or JSON parsing retain recovery records', async () => {
  for (const parsing of [false, true]) {
    const f = fixture({ respond() {
      if (!parsing) f.setActive(other);
      return { status: 200, ok: true, async json() { f.setActive(other); return { activity: {} }; } };
    } });
    await f.bind(); assert.equal((await f.save()).synced, false);
    assert.equal(f.report().owner_user_id, owner.user.id);
  }
});

test('Tutor access cannot count work after an account change during 401 or parsing', async () => {
  for (const parsing of [false, true]) {
    const f = fixture({ respond() {
      if (!parsing) { f.setActive(other); return response(401, {}); }
      return { status: 200, ok: true, async json() { f.setActive(other); return { allowed: true }; } };
    } });
    assert.equal(await f.access(), false);
    assert.equal(f.refreshes, 0);
    assert.equal(f.run('countedLessonInteractions.size'), 0);
  }
});

test('Tutor usage 401 retries once for the same account and denies a different refreshed account', async () => {
  for (const sameOwner of [true, false]) {
    let calls = 0;
    const f = fixture({ refreshed: sameOwner ? { ...owner, access_token: 'fresh' } : other,
      respond() { return ++calls === 1 ? response(401, {}) : response(200, { allowed: true }); } });
    assert.equal(await f.access(), sameOwner);
    assert.equal(f.refreshes, 1);
    assert.equal(f.requests.length, sameOwner ? 2 : 1);
  }
});

test('Tutor completion displays queue status and its retry button saves the same attempt', async () => {
  let offline = true;
  const f = fixture({ respond: () => offline ? response(503, {}) : response() });
  await f.bind(); await f.render();
  assert.match(f.status(), /Saved on this device for the account/);
  assert.equal(f.element('#retryLessonSaveBtn').hidden, false);
  offline = false; await f.retry();
  assert.match(f.status(), /Progress saved/);
  assert.equal(f.element('#retryLessonSaveBtn').hidden, true);
  assert.equal(f.element('#returnDashboardBtn').disabled, false);
  assert.deepEqual(f.requests.map(r => JSON.parse(r.options.body).completion_id), [id, id]);
});

test('Tutor never claims a device save when both storage and network fail', async () => {
  const f = fixture({ storageFails: true, respond: () => response(503, {}) });
  await f.bind(); await f.render();
  assert.match(f.status(), /could not be saved to your account or this device/);
  assert.doesNotMatch(f.status(), /Saved on this device/);
  assert.equal(f.element('#retryLessonSaveBtn').hidden, false);
});

test('Tutor completion without an identified owner is preserved but never uploaded', async () => {
  const f = fixture({ initial: null }); await f.render();
  assert.equal(f.requests.length, 0);
  assert.equal(f.report().owner_user_id, null);
  assert.match(f.status(), /Saved on this device/);
  f.setActive(owner); assert.equal((await f.save()).synced, false);
  assert.equal(f.requests.length, 0);
});

test('signed-out or bridged readiness still reaches only the two server-approved free diagnostic items', async () => {
  for (const session of [null, { access_token: 'tolux-free-diagnostic', user: null }]) {
    const f = fixture({ initial: session, respond: () => response(200, { allowed: true, isFreeDiagnostic: true }) });
    f.run("currentStageType = 'diagnostic'");
    for (const itemId of ['A5A-D01', 'A5A-D02']) {
      assert.equal(await f.run(`ensureLessonAccess({ id: '${itemId}' })`), true);
    }
    assert.equal(await f.run("ensureLessonAccess({ id: 'A5A-G01' })"), false);
    assert.equal(f.run('lessonOwnerId'), null);
    assert.equal(f.requests.length, 2);
    assert.equal(f.requests[0].options.headers.Authorization, undefined);
  }
});

test('free diagnostic requires explicit server confirmation and never bypasses a bound lesson owner', async () => {
  for (const result of [response(200, { allowed: true }), response(403, { allowed: true, isFreeDiagnostic: true })]) {
    const f = fixture({ initial: null, respond: () => result });
    f.run("currentStageType = 'diagnostic'");
    assert.equal(await f.run("ensureLessonAccess({ id: 'A5A-D01' })"), false);
  }
  const f = fixture(); await f.bind(); f.setActive(other); f.run("currentStageType = 'diagnostic'");
  assert.equal(await f.run("ensureLessonAccess({ id: 'A5A-D01' })"), false);
  assert.equal(f.requests.length, 0);
});

for (const initial of [null, { access_token: 'tolux-free-diagnostic', user: null }]) {
  for (const next of [owner, other]) test(`public diagnostic ${initial ? 'bridge' : 'guest'} rechecks identity when ${next.user.id} signs in during access`, async () => {
    let changed = false;
    const f = fixture({ initial, respond(_url, _options, api) {
      if (!changed) { changed = true; api.setActive(next); }
      return response(200, { allowed: true, isFreeDiagnostic: true, isSubscriber: true });
    } });
    f.run("currentStageType = 'diagnostic'");
    f.data.set('qa-existing-evidence', 'keep-intact');
    assert.equal(await f.run("ensureLessonAccess({ id: 'A5A-D01' })"), false);
    assert.match(f.element('#lessonFeedback').innerHTML, /Account changed/);
    assert.equal(f.requests.length, 1);
    assert.equal(f.requests[0].options.headers.Authorization, undefined);
    assert.equal(f.run('countedLessonInteractions.size'), 0);
    assert.equal(f.run('lessonOwnerId'), next.user.id);
    assert.equal(f.data.size, 1); assert.equal(f.data.get('qa-existing-evidence'), 'keep-intact');
    assert.equal(await f.run("ensureLessonAccess({ id: 'A5A-D01' })"), true);
    assert.equal(f.requests.length, 2);
    assert.equal(f.requests[1].options.headers.Authorization, `Bearer ${next.access_token}`);
    assert.equal(f.data.size, 1);
  });
}

test('dashboard leaves unowned legacy Tutor data byte-for-byte intact, with or without completion ids', async () => {
  const f = fixture();
  const legacy = JSON.stringify({ module_id: module.module_id, mastery_score: 80 });
  const pending = JSON.stringify({ module_id: module.module_id, completion_id: id, mastery_score: 80 });
  f.data.set(localKey, legacy); f.data.set(pendingKey, pending);
  await f.dashboard();
  assert.equal(f.requests.length, 0);
  assert.equal(f.data.get(localKey), legacy);
  assert.equal(f.data.get(pendingKey), pending);
});

test('offline Tutor result replays only after the original account returns', async () => {
  let offline = true;
  const f = fixture({ respond: () => { if (offline) throw new Error('Offline'); return response(); } });
  await f.bind(); await f.save();
  const pending = f.data.get(pendingKey);
  f.setActive(other); offline = false; await f.dashboard();
  assert.equal(f.requests.length, 1);
  assert.equal(f.data.get(pendingKey), pending);
  f.setActive(owner); await f.dashboard();
  assert.equal(f.requests.length, 2);
  assert.equal(f.data.has(pendingKey), false);
});

test('already-confirmed server-shaped Tutor history is not migrated into another completion', async () => {
  const f = fixture({ respond: (_url, options) => {
    const report = JSON.parse(options.body);
    return response(200, { activity: { ...report, client_completion_id: report.completion_id } });
  } });
  await f.bind(); await f.save();
  const confirmed = f.data.get(localKey);
  await f.dashboard();
  assert.equal(f.requests.length, 1);
  assert.equal(f.data.get(localKey), confirmed);
  assert.equal(f.data.has(pendingKey), false);
});

test('other students cannot consume the 25-record Tutor replay limit', async () => {
  const f = fixture();
  for (let i = 0; i < 26; i++) f.data.set(`toluxPendingLessonProgress:other-${i}`, JSON.stringify({
    completion_id: `other-${i}`, module_id: module.module_id, owner_user_id: other.user.id
  }));
  f.data.set(pendingKey, JSON.stringify({ completion_id: id, module_id: module.module_id, owner_user_id: owner.user.id }));
  await f.dashboard(); assert.equal(f.requests.length, 1); assert.equal(f.data.size, 26);
});

test('dashboard uses the current same-owner token rather than its stale argument', async () => {
  const f = fixture();
  f.data.set(pendingKey, JSON.stringify({ completion_id: id, module_id: module.module_id, owner_user_id: owner.user.id }));
  // Resolve the dashboard session argument, then replace the active token before replay reads auth.
  f.run('globalThis.LESSON_PROGRESS_PREFIX = "toluxLessonProgress:"; globalThis.PENDING_PROGRESS_PREFIX = "toluxPendingLessonProgress:";');
  f.run(migration + replay);
  f.setActive({ ...owner, access_token: 'current-token' });
  await f.run(`syncPendingLessonProgress(${JSON.stringify(owner)})`);
  assert.equal(f.requests[0].options.headers.Authorization, 'Bearer current-token');
});

test('dashboard keeps Tutor pending after malformed success, 401, failure, or parsing error', async () => {
  for (const result of [response(200, {}), response(401, {}), response(503, {}),
    { status: 200, ok: true, async json() { throw new Error('Invalid JSON'); } }]) {
    const f = fixture({ respond: () => result });
    f.data.set(pendingKey, JSON.stringify({ completion_id: id, module_id: module.module_id, owner_user_id: owner.user.id }));
    await f.dashboard(); assert.equal(f.data.has(pendingKey), true);
  }
});

test('dashboard account changes during Tutor replay or JSON parsing cannot clear recovery or send the next record', async () => {
  for (const parsing of [false, true]) {
    const f = fixture({ respond() {
      if (!parsing) f.setActive(other);
      return { status: 200, ok: true, async json() { f.setActive(other); return { activity: {} }; } };
    } });
    for (const completion of [id, 'second']) f.data.set(`toluxPendingLessonProgress:${completion}`, JSON.stringify({
      completion_id: completion, module_id: module.module_id, owner_user_id: owner.user.id
    }));
    await f.dashboard();
    assert.equal(f.requests.length, 1);
    assert.equal(f.data.size, 2);
  }
});

test('local Tutor and Practice fallback history requires its confirmed owner, without deleting unowned data', () => {
  const f = fixture();
  const completed_at = new Date().toISOString();
  for (const [key, moduleId, ownerId] of [
    ['a', module.module_id, owner.user.id], ['b', 'practice-alg1-a5b', other.user.id],
    ['c', 'alg1-legacy', undefined], ['d', 'practice-legacy', undefined]
  ]) f.data.set(`toluxLessonProgress:${key}`, JSON.stringify({ module_id: moduleId, owner_user_id: ownerId, completed_at }));
  const original = [...f.data];
  assert.equal(f.local(owner.user.id).length, 1);
  assert.equal(f.local(other.user.id).length, 1);
  assert.equal(f.local(null).length, 0);
  assert.deepEqual([...f.data], original);
});

test('device-only readiness result never appears under a later account', () => {
  const f = fixture();
  const completed_at = new Date().toISOString();
  const diagnosticModule = `diagnostic-${module.module_id}`;
  for (const [key, ownerId] of [
    ['device', null],
    ['student-a', owner.user.id],
    ['student-b', other.user.id]
  ]) f.data.set(`toluxLessonProgress:diagnostic-${key}`, JSON.stringify({
    module_id: diagnosticModule,
    owner_user_id: ownerId,
    completed_at,
    mastery_score: 50
  }));

  assert.deepEqual(
    Array.from(f.local(null), activity => activity.owner_user_id),
    [null]
  );
  assert.deepEqual(
    Array.from(f.local(owner.user.id), activity => activity.owner_user_id),
    [owner.user.id]
  );
  assert.deepEqual(
    Array.from(f.local(other.user.id), activity => activity.owner_user_id),
    [other.user.id]
  );
});

test('failed account-history loading shows only the same signed-in owner\'s Tutor fallback', async () => {
  const f = fixture({ respond: () => response(503, {}) });
  for (const student of [owner, other]) f.data.set(`toluxLessonProgress:${student.user.id}`, JSON.stringify({
    module_id: module.module_id, completed_at: new Date().toISOString(), owner_user_id: student.user.id
  }));
  const displayed = await f.refreshDashboard();
  assert.equal(displayed.length, 1);
  assert.equal(displayed[0].owner_user_id, owner.user.id);
});

test('account switches or sign-out during history loading cannot expose the earlier owner\'s Tutor fallback', async () => {
  for (const next of [other, null]) {
    const f = fixture({ respond() { f.setActive(next); return response(503, {}); } });
    f.data.set(localKey, JSON.stringify({ module_id: module.module_id, completed_at: new Date().toISOString(), owner_user_id: owner.user.id }));
    assert.equal((await f.refreshDashboard()).length, 0);
    assert.equal(f.data.has(localKey), true);
  }
});
