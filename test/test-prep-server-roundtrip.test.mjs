import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import vm from 'node:vm';
import { buildDiagnosticProgressReport, persistDiagnosticProgress } from '../public/diagnostic-progress.mjs';
import { persistPracticeCompletion } from '../public/practice-progress.mjs';

const root = new URL('../', import.meta.url);
const source = fs.readFileSync(new URL('../public/assessment-progress.js', import.meta.url), 'utf8');
const ownerA = '123e4567-e89b-42d3-a456-426614174001';
const ownerB = '123e4567-e89b-42d3-a456-426614174002';
const sessionA = { access_token: 'token-a', user: { id: ownerA } };
const sessionB = { access_token: 'token-b', user: { id: ownerB } };

function progressClient(url, session = sessionA, storageData = new Map()) {
  let active = session;
  const client = { auth: { getSession: async () => ({ data: { session: active }, error: null }) } };
  const storage = { getItem: key => storageData.get(key) ?? null,
    setItem: (key, value) => storageData.set(key, String(value)) };
  const requests = [];
  const fetchImpl = async (path, options) => {
    assert.equal(path, '/api/lesson-progress');
    requests.push(JSON.parse(options.body));
    return fetch(url, options);
  };
  const context = vm.createContext({ window: { TOLUX_PUBLIC_CONFIG: {}, localStorage: storage,
    fetch: fetchImpl }, document: { currentScript: { dataset: { deferReplay: 'true' } } },
    AbortController, setTimeout, clearTimeout });
  vm.runInContext(source, context);
  return { api: context.window.toluxTestPrepProgress, storageData, requests,
    dependencies: { client, storage, fetchImpl }, setSession: value => { active = value; } };
}

test('Test Prep and diagnostic helpers → actual server/SDK → synthetic storage roundtrip', async t => {
  // Whitelist env: no production credentials, .env loading or real database connection.
  const child = spawn(process.execPath, ['--import',
    new URL('./fixtures/progress-roundtrip-upstream.mjs', import.meta.url).href, 'server.mjs'], {
    cwd: root, env: { PATH: process.env.PATH, PORT: '0',
      SUPABASE_AUTH_URL: 'https://progress-roundtrip-qa.supabase.co',
      SUPABASE_URL: 'https://progress-roundtrip-qa.supabase.co',
      SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_dummy', SUPABASE_SERVICE_ROLE_KEY: 'dummy-server-key' },
    stdio: ['ignore', 'ignore', 'pipe', 'ipc']
  });
  let diagnostics = '';
  child.stderr.on('data', data => { diagnostics = (diagnostics + data).slice(-2000); });
  function message(kind, send) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => done(new Error(`Fixture ${kind} timeout: ${diagnostics}`)), 10000);
      function done(error, value) {
        clearTimeout(timer); child.off('message', receive); child.off('exit', exited); child.off('error', failed);
        error ? reject(error) : resolve(value);
      }
      function receive(value) { if (value?.kind === kind) done(null, value); }
      function exited(code) { done(new Error(`Fixture exited ${code}: ${diagnostics}`)); }
      function failed(error) { done(error); }
      child.on('message', receive); child.once('exit', exited); child.once('error', failed);
      if (send) child.send(send);
    });
  }
  const control = (failWrites = false) => message('control', { kind: 'control', failWrites });
  try {
    const { port } = await message('ready');
    const url = `http://127.0.0.1:${port}/api/lesson-progress`;
    const request = async (token, report) => {
      const response = await fetch(url, { method: report ? 'POST' : 'GET',
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), 'Content-Type': 'application/json' },
        ...(report ? { body: JSON.stringify(report) } : {}), signal: AbortSignal.timeout(10000) });
      assert.equal(response.headers.get('cache-control'), 'no-store');
      return { status: response.status, data: await response.json() };
    };
    const input = modeId => ({ modeId, percent: 80, startedAt: Date.parse('2026-12-01T12:00:00Z'),
      completedAt: '2026-12-01T12:10:00Z', completionId: `123e4567-e89b-42d3-a456-42661417400${['quick', 'half', 'full'].indexOf(modeId) + 3}`,
      itemRecords: [{ item_id: 'qa-item-1', first_attempt_correct: true }] });
    const a = progressClient(url);
    await t.test('signed-out and invalid tokens cannot read or write progress', async () => {
      const report = a.api.buildReport(input('quick'));
      for (const token of [null, 'invalid']) for (const body of [null, report]) {
        assert.equal((await request(token, body)).status, 401);
      }
      const state = await control();
      assert.equal(state.rows.length, 0);
      assert.ok(state.calls.every(call => call.path === '/auth/v1/user'));
    });
    for (const mode of ['quick', 'half', 'full']) {
      await t.test(`${mode}: matching server acknowledgement and owner history after simulated sign-in`, async () => {
        const saved = await a.api.save(input(mode), a.dependencies);
        assert.equal(saved.status, 'synced', diagnostics);
        assert.equal(a.api.readPending(ownerA, a.dependencies.storage).length, 0);
        a.setSession(null);
        const before = a.requests.length;
        assert.equal((await a.api.flushPending(a.dependencies)).status, 'signed-out');
        assert.equal(a.requests.length, before);
        // A new helper instance models loss of page memory, not actual browser authentication.
        const reloaded = progressClient(url, sessionA, a.storageData);
        assert.equal((await reloaded.api.flushPending(reloaded.dependencies)).status, 'empty');
        const history = await request('token-a');
        assert.equal(history.status, 200);
        const activity = history.data.activities.find(row => row.client_completion_id === saved.report.completion_id);
        assert.equal(activity.module_id, saved.report.module_id);
        assert.equal(activity.mastery_score, 80);
        assert.deepEqual(activity.item_records, JSON.parse(JSON.stringify(saved.report.item_records)));
        assert.equal((await request('token-b')).data.activities.length, 0);
        a.setSession(sessionA);
      });
    }
    await t.test('untrusted owner fields cannot reassign a completion; repeated writes use owner+completion conflict key', async () => {
      const report = { ...a.api.buildReport(input('quick')), user_id: ownerB, is_subscriber: false, qa_mode: true };
      for (let i = 0; i < 2; i++) assert.equal((await request('token-a', report)).status, 200);
      assert.equal((await control()).rows.length, 3);
      assert.equal((await request('token-b')).data.activities.length, 0);
      assert.equal((await request('token-b', { ...report, mastery_score: 60 })).status, 200);
      const state = await control();
      assert.equal(state.rows.length, 4);
      assert.ok(state.rows.filter(row => row.user_id === ownerA).every(row => row.is_subscriber && !row.qa_mode));
      assert.equal((await request('token-a')).data.activities.find(row => row.module_id === 'test-prep-quick-check').mastery_score, 80);
      assert.equal((await request('token-b')).data.activities[0].mastery_score, 60);
    });
    await t.test('failed backend write retains exact queued report; only original account replays it', async () => {
      await control(true);
      const queuedInput = { ...input('quick'), completedAt: '2026-12-01T12:11:00Z',
        completionId: '123e4567-e89b-42d3-a456-426614174009' };
      const saved = await a.api.save(queuedInput, a.dependencies);
      assert.equal(saved.status, 'queued');
      const bytes = JSON.stringify([...a.storageData]);
      a.setSession(sessionB);
      assert.equal((await a.api.flushPending(a.dependencies)).status, 'empty');
      assert.equal(JSON.stringify([...a.storageData]), bytes);
      await control(false);
      a.setSession(sessionA);
      const result = await a.api.flushPending(a.dependencies);
      assert.equal(result.synced, 1);
      assert.deepEqual(a.requests.at(-1), a.requests.at(-2));
      assert.equal(a.api.readPending(ownerA, a.dependencies.storage).length, 0);
      assert.ok((await request('token-a')).data.activities.some(row => row.client_completion_id === saved.report.completion_id));
    });
    await t.test('history preserves distinct Test Prep completion IDs sharing every summary field', async () => {
      const inputs = ['123e4567-e89b-42d3-a456-426614174007', '123e4567-e89b-42d3-a456-426614174008']
        .map((completionId, index) => ({ ...input('quick'), completionId, completedAt: '2026-12-01T12:12:00Z',
          itemRecords: [{ item_id: `distinct-item-${index}`, first_attempt_correct: true }] }));
      for (const value of inputs) assert.equal((await a.api.save(value, a.dependencies)).status, 'synced');
      const history = (await request('token-a')).data.activities;
      const matches = history.filter(row => inputs.some(value => value.completionId === row.client_completion_id));
      assert.equal(matches.length, 2, 'Summary deduplication must not hide a distinct saved completion');
      assert.deepEqual(matches.map(row => row.item_records[0].item_id).sort(), ['distinct-item-0', 'distinct-item-1']);
      assert.equal(new Set(history.map(row => row.client_completion_id)).size, history.length,
        'Recent-history/latest-Test-Prep overlap must still render once');
    });
    const bank = JSON.parse(fs.readFileSync(new URL('../public/a5a-linear-equations.json', import.meta.url), 'utf8'));
    const diagnosticItems = bank.items.filter(item => item.type === 'diagnostic');
    const diagnosticReport = (suffix, ownerId = ownerA) => buildDiagnosticProgressReport({
      moduleId: bank.module_id, items: diagnosticItems,
      itemRecords: diagnosticItems.map((item, index) => ({ item_id: item.id,
        attempt_count: index === 0 ? 2 : 1, first_attempt_correct: index !== 0,
        hint_count: 0, first_error_tag: index === 0 ? item.diagnostic_tag : null })),
      ownerId, completionId: `123e4567-e89b-42d3-a456-4266141740${suffix}`,
      completedAt: '2026-12-10T12:10:00Z', timeOnSkillSeconds: 42
    });
    const isDiagnostic = row => row.module_id === `diagnostic-${bank.module_id}`;
    const device = new Map();
    const storage = { getItem: key => device.get(key) ?? null,
      setItem: (key, value) => device.set(key, String(value)),
      removeItem: key => device.delete(key) };
    let diagnosticSession = sessionA;
    const diagnosticPosts = [];
    const saveDiagnostic = (report, targetStorage = storage) => persistDiagnosticProgress({ report, storage: targetStorage,
      persistOwned: () => persistPracticeCompletion({ report, storage: targetStorage,
        getSession: async () => diagnosticSession, refreshSession: async () => diagnosticSession,
        fetchImpl: async (path, options) => {
          assert.equal(path, '/api/lesson-progress');
          diagnosticPosts.push(JSON.parse(options.body));
          return fetch(url, options);
        } }) });

    await t.test('diagnostic first-attempt evidence survives server save and fresh account-history request', async () => {
      const report = diagnosticReport('21');
      assert.equal(report.mastery_score, 50);
      assert.equal((await saveDiagnostic(report)).synced, true);
      assert.equal(device.has(`toluxPendingLessonProgress:${report.completion_id}`), false);
      diagnosticSession = null;
      assert.equal((await request(null)).status, 401);
      diagnosticSession = structuredClone(sessionA);
      const saved = (await request(diagnosticSession.access_token)).data.activities.find(isDiagnostic);
      assert.equal(saved.client_completion_id, report.completion_id);
      assert.equal(saved.mastery_score, 50);
      assert.deepEqual(saved.item_records, report.item_records);
      assert.equal(saved.item_records[0].first_attempt_correct, false);
      assert.equal(saved.item_records[0].attempt_count, 2);
      assert.equal((await request('token-b')).data.activities.some(isDiagnostic), false);
    });
    await t.test('diagnostic write failure retains identical original-owner completion across account switch and retry', async () => {
      const report = diagnosticReport('22');
      await control(true);
      const failed = await saveDiagnostic(report);
      assert.equal(failed.synced, false);
      assert.equal(failed.pendingSaved, true);
      const pendingKey = `toluxPendingLessonProgress:${report.completion_id}`;
      const bytes = device.get(pendingKey), postsBeforeSwitch = diagnosticPosts.length;
      await control(false);
      diagnosticSession = sessionB;
      assert.equal((await saveDiagnostic(report)).synced, false);
      assert.equal(diagnosticPosts.length, postsBeforeSwitch, 'No request using another account');
      assert.equal(device.get(pendingKey), bytes);
      diagnosticSession = structuredClone(sessionA);
      assert.equal((await saveDiagnostic(report)).synced, true);
      assert.deepEqual(diagnosticPosts.at(-1), diagnosticPosts.at(-2));
      assert.equal(device.has(pendingKey), false);
      assert.equal((await control()).rows.filter(row => row.client_completion_id === report.completion_id).length, 1);
      assert.ok((await request('token-a')).data.activities.some(row => row.client_completion_id === report.completion_id));
      assert.equal((await request('token-b')).data.activities.some(isDiagnostic), false);
    });
    await t.test('guest diagnostic remains device-only after later sign-in and makes no server write', async () => {
      const report = diagnosticReport('23', null);
      const before = (await control()).rows.length, postsBefore = diagnosticPosts.length;
      diagnosticSession = null;
      assert.equal((await saveDiagnostic(report)).deviceOnly, true);
      diagnosticSession = sessionB;
      assert.equal((await saveDiagnostic(report)).deviceOnly, true);
      assert.equal(diagnosticPosts.length, postsBefore);
      assert.equal((await control()).rows.length, before);
      assert.equal(device.has(`toluxPendingLessonProgress:${report.completion_id}`), false);
      assert.equal(JSON.parse(device.get(`toluxLessonProgress:${report.module_id}`)).owner_user_id, null);
      diagnosticSession = sessionA;
    });
    await t.test('diagnostic server rejects invalid auth and derives owner/subscriber/QA fields itself', async () => {
      const report = { ...diagnosticReport('24', ownerB), user_id: ownerB, is_subscriber: false, qa_mode: true };
      assert.equal((await request('invalid', report)).status, 401);
      assert.equal((await request('token-a', report)).status, 200);
      const row = (await control()).rows.find(row => row.client_completion_id === report.completion_id);
      assert.equal(row.user_id, ownerA);
      assert.equal(row.is_subscriber, true);
      assert.equal(row.qa_mode, false);
      assert.equal((await request('token-b')).data.activities.some(isDiagnostic), false);
    });
    await t.test('dashboard replay retains a mismatched server reply then confirms the same saved completion', async () => {
      const report = diagnosticReport('25'), key = `toluxPendingLessonProgress:${report.completion_id}`;
      const pending = new Map([[key, JSON.stringify(report)]]), bodies = [];
      let mismatch = true;
      const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
      const replay = app.slice(app.indexOf('function readPendingLessonProgress('), app.indexOf('function renderDashboardProgress('));
      const context = vm.createContext({ AbortController, setTimeout, clearTimeout,
        PENDING_PROGRESS_PREFIX: 'toluxPendingLessonProgress:', migrateLegacyLocalLessonProgress() {}, console: { warn() {} },
        supabaseClient: { auth: { getSession: async () => ({ data: { session: sessionA } }) } },
        localStorage: { get length() { return pending.size; }, key: i => [...pending.keys()][i],
          getItem: k => pending.get(k), removeItem: k => pending.delete(k) },
        fetch: async (path, options) => {
          assert.equal(path, '/api/lesson-progress'); bodies.push(options.body);
          const response = await fetch(url, options);
          if (!mismatch) return response;
          const data = await response.json();
          return { status: response.status, ok: response.ok,
            json: async () => ({ activity: { ...data.activity, client_completion_id: 'other-completion' } }) };
        }
      });
      vm.runInContext(replay, context);
      const run = () => vm.runInContext(`syncPendingLessonProgress(${JSON.stringify(sessionA)})`, context);
      await run(); assert.equal(pending.get(key), JSON.stringify(report));
      mismatch = false; await run(); assert.equal(pending.size, 0);
      assert.deepEqual(bodies, [JSON.stringify(report), JSON.stringify(report)]);
      assert.equal((await control()).rows.filter(row => row.client_completion_id === report.completion_id).length, 1);
      assert.ok((await request('token-a')).data.activities.some(row => row.client_completion_id === report.completion_id));
      assert.equal((await request('token-b')).data.activities.some(isDiagnostic), false);
    });
    await t.test('direct diagnostic save preserves replaced device evidence while confirming actual server write', async () => {
      const report = diagnosticReport('26'), replacement = { ...report, mastery_score: 80 };
      const local = `toluxLessonProgress:${report.module_id}`, pending = `toluxPendingLessonProgress:${report.completion_id}`;
      const bytes = JSON.stringify(replacement);
      let replace = true;
      const options = { report, storage, getSession: async () => sessionA,
        fetchImpl: async (path, init) => {
          assert.equal(path, '/api/lesson-progress');
          assert.equal(init.headers.Authorization, 'Bearer token-a');
          const response = await fetch(url, init), data = await response.json();
          if (replace) { device.set(local, bytes); device.set(pending, bytes); }
          return { status: response.status, ok: response.ok, json: async () => data };
        } };
      assert.equal((await persistPracticeCompletion(options)).synced, true);
      assert.equal(device.get(local), bytes); assert.equal(device.get(pending), bytes);
      assert.equal((await request('token-a')).data.activities.find(row => row.client_completion_id === report.completion_id).mastery_score, 50);
      replace = false;
      assert.equal((await persistPracticeCompletion({ ...options, report: replacement })).synced, true);
      assert.equal(device.has(pending), false);
      assert.equal(JSON.parse(device.get(local)).mastery_score, 80);
      const rows = (await control()).rows.filter(row => row.client_completion_id === report.completion_id);
      assert.equal(rows.length, 1); assert.equal(rows[0].mastery_score, 80);
      assert.equal((await request('token-b')).data.activities.some(row => row.client_completion_id === report.completion_id), false);
    });
    await t.test('Test Prep replay skips replaced later evidence before actual server write and recovers fresh snapshot', async () => {
      const f = progressClient(url), queueKey = `toluxTestPrepPendingProgress:v2:${ownerA}`;
      const first = f.api.buildReport({ ...input('quick'), completionId: '123e4567-e89b-42d3-a456-426614174031' });
      const second = f.api.buildReport({ ...input('half'), percent: 50, completionId: '123e4567-e89b-42d3-a456-426614174032' });
      const replacement = { ...second, mastery_score: 80, mastery_label: 'Mastered' };
      f.storageData.set(queueKey, JSON.stringify([first, second]));
      let replace = true;
      const dependencies = { ...f.dependencies, fetchImpl: async (path, init) => {
        const response = await f.dependencies.fetchImpl(path, init);
        if (replace) { replace = false; f.storageData.set(queueKey, JSON.stringify([first, replacement])); }
        return response;
      } };
      assert.equal((await f.api.flushPending(dependencies)).synced, 1);
      assert.equal(f.requests.length, 1);
      assert.equal((await control()).rows.some(row => row.client_completion_id === second.completion_id), false);
      assert.equal((await f.api.flushPending(dependencies)).synced, 1);
      assert.equal(f.requests[1].mastery_score, 80);
      const rows = (await control()).rows.filter(row => row.client_completion_id === second.completion_id);
      assert.equal(rows.length, 1); assert.equal(rows[0].mastery_score, 80);
      assert.equal((await request('token-b')).data.activities.some(row => row.client_completion_id === second.completion_id), false);
      assert.equal(f.api.readPending(ownerA, f.dependencies.storage).length, 0);
    });
    await t.test('direct diagnostic save owns its evidence before a caller mutation during session lookup', async () => {
      const report = diagnosticReport('41'), original = structuredClone(report);
      let mutate = true;
      const result = await persistPracticeCompletion({ report, storage,
        getSession: async () => {
          if (mutate) { mutate = false; report.mastery_score = 100; report.item_records[0].first_attempt_correct = true; }
          return sessionA;
        }, fetchImpl: async (path, init) => {
          assert.equal(path, '/api/lesson-progress');
          assert.deepEqual(JSON.parse(init.body), original);
          return fetch(url, init);
        } });
      assert.equal(result.synced, true);
      const row = (await control()).rows.find(row => row.client_completion_id === original.completion_id);
      assert.equal(row.mastery_score, 50); assert.deepEqual(row.item_records, original.item_records);
      assert.equal(report.mastery_score, 100, 'The saver must not freeze or rewrite the caller object');
      assert.equal(device.has(`toluxPendingLessonProgress:${original.completion_id}`), false);
      assert.equal((await request('token-b')).data.activities.some(row => row.client_completion_id === original.completion_id), false);
    });
    await t.test('direct diagnostic save refreshes after actual 401 without reading stalled error body', async () => {
      const report = diagnosticReport('42'), requests = [];
      let active = { ...sessionA, access_token: 'invalid' }, refreshes = 0, bodyReads = 0;
      const result = await persistPracticeCompletion({ report, storage, requestTimeoutMs: 1000,
        getSession: async () => active,
        refreshSession: async () => { refreshes++; active = sessionA; return active; },
        fetchImpl: async (path, init) => {
          assert.equal(path, '/api/lesson-progress'); requests.push(init);
          const response = await fetch(url, init);
          if (response.status !== 401) return response;
          // Drain the real local response, then model a transport whose error
          // JSON never resolves. No production session or project is involved.
          await response.text();
          return { status: 401, ok: false, json() { bodyReads++; return new Promise(() => {}); } };
        } });
      assert.equal(result.synced, true); assert.equal(refreshes, 1); assert.equal(bodyReads, 0);
      assert.equal(requests.length, 2); assert.equal(requests[0].body, requests[1].body);
      assert.equal(requests[0].headers.Authorization, 'Bearer invalid');
      assert.equal(requests[1].headers.Authorization, 'Bearer token-a');
      const rows = (await control()).rows.filter(row => row.client_completion_id === report.completion_id);
      assert.equal(rows.length, 1); assert.equal(rows[0].mastery_score, 50);
      assert.equal(device.has(`toluxPendingLessonProgress:${report.completion_id}`), false);
      assert.equal((await request('token-b')).data.activities.some(row => row.client_completion_id === report.completion_id), false);
    });
    assert.deepEqual((await control()).violations, [], 'No other upstream host, method or path allowed');
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const stopped = once(child, 'exit'); child.kill(); await stopped;
    }
  }
});
