import { DEFAULT_AUTH_CONFIG } from '../public-auth-config.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { normalizeLessonProgressReport } from '../lesson-progress.mjs';

const source = fs.readFileSync(
  new URL('../public/assessment-progress.js', import.meta.url),
  'utf8'
);

function acceptedReport(body, status = 200) {
  return { ok: status >= 200 && status < 300, status,
    json: async () => ({ activity: normalizeLessonProgressReport(JSON.parse(body)) }) };
}

function fixture({
  session = null,
  refreshedSession = {
    access_token: 'refreshed-token',
    user: { id: 'student-1' }
  },
  responses = [],
  storageData = new Map(),
  storageFailure = false,
  deferReplay = false
} = {}) {
  const requests = [];
  let responseIndex = 0;
  let activeSession = session;
  const storage = {
    getItem(key) {
      return storageData.get(key) || null;
    },
    setItem(key, value) {
      if (storageFailure) throw new Error('Storage unavailable');
      storageData.set(key, String(value));
    }
  };
  const client = {
    auth: {
      async getSession() {
        return { data: { session: activeSession }, error: null };
      },
      async refreshSession() {
        activeSession = refreshedSession;
        return { data: { session: activeSession }, error: null };
      }
    }
  };
  const fetch = async (url, options) => {
    requests.push({ url, options });
    const status = responses[responseIndex++] ?? 200;
    return acceptedReport(options.body, status);
  };
  const window = {
    TOLUX_PUBLIC_CONFIG: DEFAULT_AUTH_CONFIG,
    localStorage: storage,
    fetch,
    crypto: {
      randomUUID() {
        return '123e4567-e89b-42d3-a456-426614174000';
      }
    },
    supabase: {
      createClient() {
        return client;
      }
    }
  };
  const context = { window, document: { currentScript: { dataset: { deferReplay: String(deferReplay) } } }, Date, JSON, Map, Number, String, Boolean, Array, Error,
    AbortController, clearTimeout,
    setTimeout(callback, delay) { return setTimeout(callback, delay === 15000 ? 10 : delay); }
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  return {
    api: window.toluxTestPrepProgress,
    client,
    fetch,
    requests,
    storage,
    storageData,
    setSession(value) {
      activeSession = value;
    }
  };
}

const baseInput = {
  modeId: 'half',
  percent: 76,
  startedAt: Date.parse('2026-09-18T12:00:00.000Z'),
  completedAt: new Date('2026-09-18T12:10:00.000Z'),
  itemRecords: [
    { item_id: 'ht1', first_attempt_correct: true, first_error_tag: null },
    { item_id: 'ht2', first_attempt_correct: false, first_error_tag: 'A.5A' }
  ]
};

async function bounded(promise) {
  let timer;
  try {
    return await Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Test Prep progress remained stalled')), 250);
    })]);
  } finally { clearTimeout(timer); }
}

for (const fault of ['empty', 'html', 'wrong-id', 'wrong-module', 'wrong-score', 'wrong-time',
  'wrong-label', 'wrong-duration', 'wrong-items', 'missing-items', 'accepted-only', 'stalled-body']) {
  for (const replay of [false, true]) {
    test(`${replay ? 'replay' : 'direct'} save retains the exact result for ${fault} acknowledgement`, async () => {
      const state = fixture({ deferReplay: true,
        session: { access_token: 'owner-token', user: { id: 'student-1' } } });
      const report = state.api.buildReport(baseInput);
      const key = 'toluxTestPrepPendingProgress:v2:student-1';
      if (replay) state.storageData.set(key, JSON.stringify([report]));
      let finish;
      const badResponse = (_url, options) => {
        const activity = normalizeLessonProgressReport(JSON.parse(options.body));
        if (fault === 'wrong-id') activity.client_completion_id = '123e4567-e89b-42d3-a456-426614174999';
        if (fault === 'wrong-module') activity.module_id = 'test-prep-quick-check';
        if (fault === 'wrong-score') activity.mastery_score = 99;
        if (fault === 'wrong-time') activity.completed_at = '2026-09-18T12:11:00.000Z';
        if (fault === 'wrong-label') activity.mastery_label = 'Mastered';
        if (fault === 'wrong-duration') activity.time_on_skill_seconds = 1;
        if (fault === 'wrong-items') activity.item_records[0].first_attempt_correct = false;
        if (fault === 'missing-items') delete activity.item_records;
        return { ok: true, status: fault === 'accepted-only' ? 202 : 200,
          json: () => fault === 'html' ? Promise.reject(new SyntaxError('Not JSON'))
            : fault === 'stalled-body' ? new Promise(resolve => { finish = resolve; })
            : Promise.resolve(fault === 'empty' ? {} : { activity }) };
      };
      const result = await bounded(replay ? state.api.flushPending({ fetchImpl: badResponse })
        : state.api.save(baseInput, { fetchImpl: badResponse }));
      assert.equal(replay ? result.synced : result.status, replay ? 0 : 'queued');
      assert.equal(state.storageData.get(key), JSON.stringify([report]));
      if (finish) {
        finish({ activity: normalizeLessonProgressReport(JSON.parse(JSON.stringify(report))) });
        await new Promise(resolve => setTimeout(resolve, 0));
        assert.equal(state.storageData.get(key), JSON.stringify([report]), 'Late JSON cannot acknowledge a timed-out save');
      }
      const recovered = await state.api.flushPending();
      assert.equal(recovered.synced, 1);
      assert.equal(state.requests.at(-1).options.body, JSON.stringify(report));
      assert.equal(state.api.readPending('student-1').length, 0);
    });
  }
}

test('confirmed save accepts equivalent database timestamp and extra server fields', async () => {
  const state = fixture({ deferReplay: true,
    session: { access_token: 'owner-token', user: { id: 'student-1' } } });
  const result = await state.api.save(baseInput, { fetchImpl: async (_url, options) => {
    const response = acceptedReport(options.body);
    const payload = await response.json();
    payload.activity.completed_at = '2026-09-18T12:10:00+00:00';
    payload.activity.is_subscriber = true;
    return { ...response, json: async () => payload };
  } });
  assert.equal(result.status, 'synced');
});

for (const change of ['same-id', 'new-id', 'unreadable', 'write-failure']) {
  test(`replay acknowledgement preserves ${change} queue state changed during POST`, async () => {
    const state = fixture({ deferReplay: true,
      session: { access_token: 'owner-token', user: { id: 'student-1' } } });
    const key = 'toluxTestPrepPendingProgress:v2:student-1';
    const report = state.api.buildReport(baseInput);
    state.storageData.set(key, JSON.stringify([report]));
    let expected;
    const result = await state.api.flushPending({ fetchImpl: async (_url, options) => {
      assert.equal(options.body, JSON.stringify(report));
      const changed = { ...report, mastery_score: 88 };
      if (change === 'new-id') changed.completion_id = '123e4567-e89b-42d3-a456-426614174999';
      expected = change === 'unreadable' ? '{interrupted'
        : JSON.stringify(change === 'write-failure' ? [report] : change === 'new-id' ? [report, changed] : [changed]);
      state.storageData.set(key, expected);
      if (change === 'write-failure') state.storage.setItem = () => { throw new Error('Quota'); };
      return acceptedReport(options.body);
    } });
    assert.equal(result.synced, 1); // Server accepted the original report only.
    assert.equal(result.status, 'partial');
    if (change === 'new-id') {
      const remaining = JSON.parse(state.storageData.get(key));
      assert.equal(remaining.length, 1);
      assert.equal(remaining[0].completion_id, '123e4567-e89b-42d3-a456-426614174999');
    } else assert.equal(state.storageData.get(key), expected);
  });
}

test('direct save acknowledgement cannot remove a changed same-ID report', async () => {
  const state = fixture({ deferReplay: true,
    session: { access_token: 'owner-token', user: { id: 'student-1' } } });
  const key = 'toluxTestPrepPendingProgress:v2:student-1';
  let expected;
  const saved = await state.api.save(baseInput, { fetchImpl: async (_url, options) => {
    expected = JSON.stringify([{ ...JSON.parse(options.body), mastery_score: 88 }]);
    state.storageData.set(key, expected);
    return acceptedReport(options.body);
  } });
  assert.equal(saved.status, 'synced'); // Direct result was accepted, not the replacement.
  assert.equal(state.storageData.get(key), expected);
});

for (const raw of ['{broken', '{}', 'null', '"not an array"', '']) {
  test(`unreadable queue ${JSON.stringify(raw)} is not overwritten by a failed new save`, async () => {
    const state = fixture({ deferReplay: true,
      session: { access_token: 'owner-token', user: { id: 'student-1' } } });
    const key = 'toluxTestPrepPendingProgress:v2:student-1';
    state.storageData.set(key, raw);
    // Preserve empty strings too: the normal fixture supplies a null fallback.
    state.storage.getItem = name => state.storageData.has(name) ? state.storageData.get(name) : null;
    const saved = await state.api.save(baseInput, { fetchImpl: async () => ({ ok: false, status: 503 }) });
    assert.equal(saved.status, 'local-only');
    assert.equal(saved.pendingSaved, false);
    assert.equal(state.storageData.get(key), raw);
    assert.equal(state.storageData.get(`toluxTestPrepProgress:${saved.report.completion_id}`), JSON.stringify(saved.report));
    // A successful direct retry must not clear the unreadable queue either.
    const retry = await state.api.save({ ...baseInput, completionId: saved.report.completion_id,
      completedAt: saved.report.completed_at, originalOwnerId: saved.originalOwnerId });
    assert.equal(retry.status, 'synced');
    assert.equal(state.storageData.get(key), raw);
    assert.equal(state.requests.at(-1).options.body, JSON.stringify(saved.report));
  });
}

test('queue read failure never licenses a replacement write', async () => {
  const state = fixture({ deferReplay: true,
    session: { access_token: 'owner-token', user: { id: 'student-1' } } });
  const key = 'toluxTestPrepPendingProgress:v2:student-1';
  const raw = JSON.stringify([state.api.buildReport(baseInput)]);
  state.storageData.set(key, raw);
  state.storage.getItem = () => { throw new Error('Temporary read failure'); };
  const saved = await state.api.save(baseInput, { fetchImpl: async () => ({ ok: false, status: 503 }) });
  assert.equal(saved.pendingSaved, false);
  assert.equal(saved.status, 'local-only');
  assert.equal(state.storageData.get(key), raw);
});

test('acknowledgement preserves queue data that becomes unreadable during the request', async () => {
  const state = fixture({ deferReplay: true,
    session: { access_token: 'owner-token', user: { id: 'student-1' } } });
  const key = 'toluxTestPrepPendingProgress:v2:student-1';
  const raw = '{interrupted-write';
  const saved = await state.api.save(baseInput, { fetchImpl: async (_url, options) => {
    state.storageData.set(key, raw);
    return acceptedReport(options.body);
  } });
  assert.equal(saved.status, 'synced');
  assert.equal(state.storageData.get(key), raw);
});

for (const count of [20, 23]) {
  test(`a full ${count}-report queue retains every older result when a new save fails`, async () => {
    const state = fixture({ deferReplay: true,
      session: { access_token: 'owner-token', user: { id: 'student-1' } } });
    const key = 'toluxTestPrepPendingProgress:v2:student-1';
    const reports = Array.from({ length: count }, (_, index) => state.api.buildReport({
      ...baseInput, completionId: `123e4567-e89b-42d3-a456-${String(index).padStart(12, '0')}`
    }));
    const original = JSON.stringify(reports);
    state.storageData.set(key, original);
    state.storageData.set('toluxTestPrepPendingProgress:v2:student-2', original);
    const saved = await state.api.save(baseInput, { fetchImpl: async () => ({ ok: false, status: 503 }) });
    assert.equal(saved.status, 'local-only');
    assert.equal(saved.pendingSaved, false);
    assert.equal(saved.localSaved, true);
    assert.equal(state.storageData.get(key), original);
    assert.equal(state.storageData.get('toluxTestPrepPendingProgress:v2:student-2'), original);
    assert.equal(state.storageData.get(`toluxTestPrepProgress:${saved.report.completion_id}`), JSON.stringify(saved.report));
    // Once the owner replays older work, the exact new result can be retried.
    const replay = await state.api.flushPending();
    assert.equal(replay.synced, count);
    const retry = await state.api.save({ ...baseInput,
      completionId: saved.report.completion_id, completedAt: saved.report.completed_at,
      originalOwnerId: saved.originalOwnerId });
    assert.equal(retry.status, 'synced');
    assert.equal(state.requests.at(-1).options.body, JSON.stringify(saved.report));
    assert.equal(state.storageData.get('toluxTestPrepPendingProgress:v2:student-2'), original);
  });
}

test('retrying an existing report in an oversized queue does not trim unrelated reports', async () => {
  const state = fixture({ deferReplay: true,
    session: { access_token: 'owner-token', user: { id: 'student-1' } } });
  const key = 'toluxTestPrepPendingProgress:v2:student-1';
  const reports = Array.from({ length: 23 }, (_, index) => state.api.buildReport({
    ...baseInput, completionId: `123e4567-e89b-42d3-a456-${String(index).padStart(12, '0')}`
  }));
  state.storageData.set(key, JSON.stringify(reports));
  const saved = await state.api.save({ ...baseInput, completionId: reports[0].completion_id }, {
    fetchImpl: async () => ({ ok: false, status: 503 })
  });
  assert.equal(saved.status, 'queued');
  const after = state.api.readPending('student-1');
  assert.equal(after.length, 23);
  assert.equal(JSON.stringify(after.slice(0, -1)), JSON.stringify(reports.slice(1)));
  assert.equal(JSON.stringify(after.at(-1)), JSON.stringify(saved.report));
});

for (const stalledCall of [1, 2, 3]) {
  test(`session lookup ${stalledCall} times out without late acknowledgement and recovers the same report`, async () => {
    const state = fixture({ deferReplay: true,
      session: { access_token: 'owner-token', user: { id: 'student-1' } } });
    const original = state.client.auth.getSession;
    let calls = 0, finish;
    state.client.auth.getSession = () => ++calls === stalledCall
      ? new Promise(resolve => { finish = resolve; }) : original();
    const saved = await bounded(state.api.save(baseInput));
    assert.equal(saved.status, stalledCall === 1 ? 'session-unavailable' : 'queued');
    assert.equal(state.requests.length, stalledCall === 3 ? 1 : 0);
    const snapshot = JSON.stringify([...state.storageData]);
    finish({ data: { session: { access_token: 'late-token', user: { id: 'student-2' } } } });
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(JSON.stringify([...state.storageData]), snapshot);
    assert.equal(state.requests.length, stalledCall === 3 ? 1 : 0);
    state.client.auth.getSession = original;
    const retry = await bounded(state.api.save({ ...baseInput,
      completionId: saved.report.completion_id, completedAt: saved.report.completed_at,
      originalOwnerId: saved.originalOwnerId }));
    assert.equal(retry.status, 'synced');
    assert.equal(state.requests.at(-1).options.body, JSON.stringify(saved.report));
    assert.equal(state.api.readPending('student-1').length, 0);
  });
}

test('stalled refresh retains the exact report and ignores a late refresh result', async () => {
  const state = fixture({ deferReplay: true, responses: [401],
    session: { access_token: 'owner-token', user: { id: 'student-1' } } });
  let finish, refreshes = 0;
  state.client.auth.refreshSession = () => {
    refreshes++;
    return new Promise(resolve => { finish = resolve; });
  };
  const saved = await bounded(state.api.save(baseInput));
  assert.equal(saved.status, 'queued');
  assert.equal(refreshes, 1);
  assert.equal(state.requests.length, 1);
  const snapshot = JSON.stringify([...state.storageData]);
  finish({ data: { session: { access_token: 'late-token', user: { id: 'student-1' } } } });
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(state.requests.length, 1);
  assert.equal(JSON.stringify([...state.storageData]), snapshot);
  const replay = await bounded(state.api.flushPending());
  assert.equal(replay.status, 'synced');
  assert.equal(state.requests[1].options.body, state.requests[0].options.body);
});

test('stalled replay session lookup preserves every queued byte', async () => {
  const state = fixture({ deferReplay: true });
  const key = 'toluxTestPrepPendingProgress:v2:student-1';
  state.storageData.set(key, JSON.stringify([state.api.buildReport(baseInput)]));
  const snapshot = JSON.stringify([...state.storageData]);
  state.client.auth.getSession = () => new Promise(() => {});
  const replay = await bounded(state.api.flushPending());
  assert.equal(replay.synced, 0);
  assert.equal(state.requests.length, 0);
  assert.equal(JSON.stringify([...state.storageData]), snapshot);
});

for (const modeId of ['quick', 'half', 'full']) {
  test(`${modeId} stalled save aborts, preserves the queue, and permits the exact attempt to recover`, async () => {
    const state = fixture({ session: { access_token: 'owner-token', user: { id: 'student-1' } } });
    let finish, signal;
    const bodies = [];
    const saved = await bounded(state.api.save({ ...baseInput, modeId }, {
      fetchImpl: (_url, options) => {
        bodies.push(options.body); signal = options.signal;
        return new Promise(resolve => { finish = resolve; });
      }
    }));
    assert.equal(saved.status, 'queued');
    assert.equal(saved.pendingSaved, true);
    assert.equal(signal.aborted, true);
    const queued = JSON.stringify(state.api.readPending('student-1', state.storage));
    finish({ ok: true, status: 200 });
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(JSON.stringify(state.api.readPending('student-1', state.storage)), queued);
    const retry = await state.api.save({ ...baseInput, modeId,
      completionId: saved.report.completion_id, completedAt: saved.report.completed_at
    }, { fetchImpl: async (_url, options) => {
      bodies.push(options.body); return acceptedReport(options.body);
    } });
    assert.equal(retry.status, 'synced');
    assert.equal(bodies[0], bodies[1]);
    assert.equal(state.api.readPending('student-1', state.storage).length, 0);
  });
}

test('stalled Test Prep save with failed storage returns unsaved, not queued', async () => {
  const state = fixture({ session: { access_token: 'owner-token', user: { id: 'student-1' } }, storageFailure: true });
  const result = await bounded(state.api.save(baseInput, { fetchImpl: () => new Promise(() => {}) }));
  assert.equal(result.status, 'unsaved');
  assert.equal(result.pendingSaved, false);
  assert.equal(result.localSaved, false);
});

test('Test Prep 401 gets one bounded same-owner retry, preserving the exact report', async () => {
  const state = fixture({ session: { access_token: 'expired-token', user: { id: 'student-1' } } });
  const requests = [];
  let refreshes = 0;
  const refresh = state.client.auth.refreshSession;
  state.client.auth.refreshSession = async () => { refreshes++; return refresh(); };
  const result = await bounded(state.api.save(baseInput, { fetchImpl: (_url, options) => {
    requests.push(options);
    return requests.length === 1 ? Promise.resolve({ ok: false, status: 401 }) : new Promise(() => {});
  } }));
  assert.equal(result.status, 'queued');
  assert.equal(refreshes, 1);
  assert.equal(requests.length, 2);
  assert.equal(requests[0].body, requests[1].body);
  assert.equal(requests[1].headers.Authorization, 'Bearer refreshed-token');
  assert.equal(requests[1].signal.aborted, true);
  assert.equal(state.api.readPending('student-1', state.storage).length, 1);
});

test('Test Prep stalled replay stops the batch, retains every report and recovers only for its owner', async () => {
  const owner = { access_token: 'owner-token', user: { id: 'student-1' } };
  const state = fixture({ session: owner, responses: [503, 503] });
  await state.api.save(baseInput);
  await state.api.save({ ...baseInput, completionId: '123e4567-e89b-42d3-a456-426614174001' });
  const original = JSON.stringify(state.api.readPending('student-1', state.storage));
  let calls = 0, signal;
  const result = await bounded(state.api.flushPending({ fetchImpl: (_url, options) => {
    calls++; signal = options.signal; return new Promise(() => {});
  } }));
  assert.equal(result.status, 'partial');
  assert.equal(result.synced, 0);
  assert.equal(calls, 1);
  assert.equal(signal.aborted, true);
  assert.equal(JSON.stringify(state.api.readPending('student-1', state.storage)), original);
  state.setSession({ access_token: 'other-token', user: { id: 'student-2' } });
  assert.equal((await state.api.flushPending()).status, 'empty');
  assert.equal(JSON.stringify(state.api.readPending('student-1', state.storage)), original);
  state.setSession(owner);
  const bodies = [];
  assert.equal((await state.api.flushPending({ fetchImpl: async (_url, options) => {
    bodies.push(JSON.parse(options.body)); return acceptedReport(options.body);
  } })).synced, 2);
  assert.equal(JSON.stringify(bodies), original);
  assert.equal(state.api.readPending('student-1', state.storage).length, 0);
});

test('successful Test Prep save clears its timer without a later abort', async () => {
  const state = fixture({ session: { access_token: 'owner-token', user: { id: 'student-1' } } });
  let signal;
  assert.equal((await state.api.save(baseInput, { fetchImpl: async (_url, options) => {
    signal = options.signal; return acceptedReport(options.body);
  } })).status, 'synced');
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.equal(signal.aborted, false);
});

test('builds a bounded lesson-progress report for a Test Prep session', () => {
  const { api } = fixture();
  const report = api.buildReport(baseInput);

  assert.equal(report.module_id, 'test-prep-half-test');
  assert.equal(report.mastery_label, 'Developing');
  assert.equal(report.mastery_score, 76);
  assert.equal(report.time_on_skill_seconds, 600);
  assert.deepEqual(
    JSON.parse(JSON.stringify(report.item_records)),
    [
      {
        item_id: 'ht1',
        attempt_count: 1,
        first_attempt_correct: true,
        hint_count: 0,
        first_error_tag: null
      },
      {
        item_id: 'ht2',
        attempt_count: 1,
        first_attempt_correct: false,
        hint_count: 0,
        first_error_tag: 'A.5A'
      }
    ]
  );
});

test('keeps signed-out Quick Check progress local without attributing it to a later account', async () => {
  const { api, requests, storageData, storage } = fixture();
  const outcome = await api.save({ ...baseInput, modeId: 'quick' });

  assert.equal(outcome.status, 'local-only');
  assert.equal(requests.length, 0);
  assert.ok(storageData.has(`toluxTestPrepProgress:${outcome.report.completion_id}`));
  assert.equal(api.readPending('student-1', storage).length, 0);
});

test('loads persistence before the unified assessment runner and exposes save status', () => {
  const html = fs.readFileSync(
    new URL('../public/test-prep.html', import.meta.url),
    'utf8'
  );
  const sharedIndex = html.indexOf('/assessment-progress.js');
  const accessIndex = html.indexOf('/subscriber-access-client.js');
  const runnerIndex = html.indexOf('/test-prep.js');

  assert.ok(sharedIndex > 0);
  assert.ok(sharedIndex < runnerIndex);
  assert.ok(accessIndex < runnerIndex);
  assert.doesNotMatch(html, /test-prep-full\.js/);
  assert.match(html, /id="testPrepSaveStatus"/);
});

test('saves signed-in progress through the authenticated server endpoint', async () => {
  const { api, requests } = fixture({
    session: { access_token: 'initial-token', user: { id: 'student-1' } }
  });
  const outcome = await api.save(baseInput);

  assert.equal(outcome.status, 'synced');
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, '/api/lesson-progress');
  assert.equal(requests[0].options.headers.Authorization, 'Bearer initial-token');
  assert.equal(JSON.parse(requests[0].options.body).module_id, 'test-prep-half-test');
});

test('queues an owned result before the request settles and clears it only after success', async () => {
  const state = fixture({
    session: { access_token: 'student-1-token', user: { id: 'student-1' } }
  });
  let finishRequest;
  let requestStarted;
  const started = new Promise(resolve => { requestStarted = resolve; });
  const pending = state.api.save(baseInput, {
    fetchImpl: async () => {
      requestStarted();
      return new Promise(resolve => { finishRequest = resolve; });
    }
  });
  await started;
  const queued = state.api.readPending('student-1', state.storage);
  assert.equal(queued.length, 1);
  assert.equal(queued[0].module_id, 'test-prep-half-test');
  assert.ok(state.storageData.has(`toluxTestPrepProgress:${queued[0].completion_id}`));
  finishRequest(acceptedReport(JSON.stringify(queued[0])));
  assert.equal((await pending).status, 'synced');
  assert.equal(state.api.readPending('student-1', state.storage).length, 0);
  assert.ok(state.storageData.has(`toluxTestPrepProgress:${queued[0].completion_id}`));
});

test('does not claim an offline Test Prep result was queued when device storage failed', async () => {
  const state = fixture({
    session: { access_token: 'student-1-token', user: { id: 'student-1' } },
    storageFailure: true
  });

  const outcome = await state.api.save(baseInput, {
    fetchImpl: async () => { throw new Error('Offline'); }
  });

  assert.equal(outcome.status, 'unsaved');
  assert.equal(outcome.localSaved, false);
  assert.equal(outcome.pendingSaved, false);
  assert.equal(state.storageData.size, 0);
});

test('same-page retry reuses the original Test Prep completion instead of creating a duplicate', async () => {
  const state = fixture({
    session: { access_token: 'student-1-token', user: { id: 'student-1' } },
    responses: [503, 200]
  });

  const first = await state.api.save(baseInput);
  assert.equal(first.status, 'queued');
  const retry = await state.api.save({
    ...baseInput,
    completionId: first.report.completion_id,
    completedAt: first.report.completed_at
  });

  assert.equal(retry.status, 'synced');
  assert.equal(state.requests.length, 2);
  assert.deepEqual(
    JSON.parse(state.requests[1].options.body),
    JSON.parse(state.requests[0].options.body)
  );
  assert.equal(state.api.readPending('student-1', state.storage).length, 0);
});

for (const failure of ['timeout', 'error', 'rejection']) {
  for (const storageFailure of [false, true]) {
    test(`initial ${failure} with storage ${storageFailure ? 'blocked' : 'available'} keeps UI Retry available`, async () => {
      const state = fixture({ deferReplay: true, storageFailure,
        session: { access_token: 'owner-token', user: { id: 'student-1' } } });
      const original = state.client.auth.getSession;
      let finish;
      state.client.auth.getSession = failure === 'timeout'
        ? () => new Promise(resolve => { finish = resolve; })
        : failure === 'error' ? async () => ({ data: { session: null }, error: new Error('Unavailable') })
          : async () => { throw new Error('Unavailable'); };
      const runner = fs.readFileSync(new URL('../public/test-prep.js', import.meta.url), 'utf8');
      const context = vm.createContext({
        window: { toluxTestPrepProgress: state.api }, lastSaveInput: { ...baseInput }, saveInFlight: false,
        saveStatus: { textContent: '' }, retrySaveButton: { hidden: true, disabled: false }, console
      });
      vm.runInContext(runner.slice(runner.indexOf('function testPrepSaveMessage('),
        runner.indexOf('function persistResult(')), context);
      await bounded(context.saveLastResult());
      assert.equal(context.retrySaveButton.hidden, false);
      assert.equal(context.retrySaveButton.disabled, false);
      assert.equal(context.saveInFlight, false);
      assert.match(context.saveStatus.textContent, /could not check your account/i);
      assert.match(context.saveStatus.textContent, storageFailure ? /not saved on this device/i : /saved only on this device/i);
      assert.equal(state.requests.length, 0);
      assert.equal(state.api.readPending('student-1').length, 0);
      const snapshot = JSON.stringify([...state.storageData]);
      finish?.({ data: { session: { access_token: 'late-token', user: { id: 'student-2' } } } });
      await new Promise(resolve => setTimeout(resolve, 0));
      assert.equal(state.requests.length, 0);
      assert.equal(JSON.stringify([...state.storageData]), snapshot);
      const input = { ...context.lastSaveInput };
      state.client.auth.getSession = original;
      await bounded(context.saveLastResult({ retrying: true }));
      assert.equal(state.requests.length, 1);
      assert.equal(state.requests[0].options.body, JSON.stringify(state.api.buildReport(input)));
      assert.equal(state.requests[0].options.headers.Authorization, 'Bearer owner-token');
      assert.equal(context.retrySaveButton.hidden, true);
      assert.match(context.saveStatus.textContent, /Saved to your Tolux progress dashboard/);
    });
  }
}

test('confirmed signed-out UI still keeps results device-only without offering account Retry', async () => {
  const state = fixture({ deferReplay: true });
  const runner = fs.readFileSync(new URL('../public/test-prep.js', import.meta.url), 'utf8');
  const context = vm.createContext({
    window: { toluxTestPrepProgress: state.api }, lastSaveInput: { ...baseInput }, saveInFlight: false,
    saveStatus: { textContent: '' }, retrySaveButton: { hidden: true, disabled: false }, console
  });
  vm.runInContext(runner.slice(runner.indexOf('function testPrepSaveMessage('),
    runner.indexOf('function persistResult(')), context);
  await context.saveLastResult();
  assert.equal(context.retrySaveButton.hidden, true);
  assert.match(context.saveStatus.textContent, /Sign in before starting a future session/);
  assert.equal(state.requests.length, 0);
  assert.equal(state.api.readPending('student-1').length, 0);
});

for (const failure of ['full-queue', 'unreadable-queue', 'session-check', 'refresh']) {
  test(`runner and saver recover ${failure} with visible Retry and unchanged attempt`, async () => {
    const state = fixture({ deferReplay: true,
      session: { access_token: 'owner-token', user: { id: 'student-1' } },
      responses: failure === 'refresh' ? [401, 200] : [503, 200] });
    const key = 'toluxTestPrepPendingProgress:v2:student-1';
    let originalQueue;
    if (failure === 'full-queue') {
      originalQueue = JSON.stringify(Array.from({ length: 20 }, (_, index) => state.api.buildReport({
        ...baseInput, completionId: `123e4567-e89b-42d3-a456-${String(index).padStart(12, '0')}`
      })));
    } else if (failure === 'unreadable-queue') originalQueue = '{unreadable';
    if (originalQueue) state.storageData.set(key, originalQueue);
    const originalSession = state.client.auth.getSession;
    const originalRefresh = state.client.auth.refreshSession;
    let reads = 0;
    if (failure === 'session-check') {
      state.client.auth.getSession = () => ++reads === 2 ? new Promise(() => {}) : originalSession();
    }
    if (failure === 'refresh') state.client.auth.refreshSession = () => new Promise(() => {});
    const runner = fs.readFileSync(new URL('../public/test-prep.js', import.meta.url), 'utf8');
    const context = vm.createContext({
      window: { toluxTestPrepProgress: state.api }, lastSaveInput: { ...baseInput },
      saveInFlight: false, saveStatus: { textContent: '' },
      retrySaveButton: { hidden: true, disabled: false }, console
    });
    vm.runInContext(runner.slice(runner.indexOf('function testPrepSaveMessage('),
      runner.indexOf('function persistResult(')), context);
    await bounded(context.saveLastResult());
    assert.equal(context.saveInFlight, false);
    assert.equal(context.retrySaveButton.hidden, false);
    assert.equal(context.retrySaveButton.disabled, false);
    assert.doesNotMatch(context.saveStatus.textContent, /Saved to your Tolux progress dashboard/);
    assert.match(context.saveStatus.textContent, /retry/i);
    if (originalQueue) {
      assert.match(context.saveStatus.textContent, /only on this device.*could not be queued/i);
      assert.equal(state.storageData.get(key), originalQueue);
    }
    const input = JSON.stringify(context.lastSaveInput);
    const report = state.storageData.get(`toluxTestPrepProgress:${context.lastSaveInput.completionId}`);
    state.client.auth.getSession = originalSession;
    state.client.auth.refreshSession = originalRefresh;
    // Restore connectivity without rewriting any queued data.
    const bodies = [];
    const save = state.api.save;
    state.api.save = value => save(value, { fetchImpl: async (_url, options) => {
      bodies.push(options.body); return acceptedReport(options.body);
    } });
    await bounded(context.saveLastResult({ retrying: true }));
    assert.equal(bodies.length, 1);
    assert.equal(bodies[0], report);
    assert.equal(JSON.stringify(context.lastSaveInput), input);
    assert.equal(context.retrySaveButton.hidden, true);
    assert.equal(context.retrySaveButton.disabled, false);
    assert.match(context.saveStatus.textContent, /Saved to your Tolux progress dashboard/);
    if (originalQueue) assert.equal(state.storageData.get(key), originalQueue);
    else assert.equal(state.api.readPending('student-1').length, 0);
  });
}

for (const failure of ['timeout', 'error', 'rejection']) {
  for (const storageFailure of [false, true]) {
    test(`owned ${failure} retry with ${storageFailure ? 'blocked' : 'working'} storage retains ownership and reports an unavailable check`, async () => {
      const owner = { access_token: 'owner-token', user: { id: 'student-1' } };
      const state = fixture({ deferReplay: true, session: owner, responses: [503, 200], storageFailure });
      const runner = fs.readFileSync(new URL('../public/test-prep.js', import.meta.url), 'utf8');
      const context = vm.createContext({ window: { toluxTestPrepProgress: state.api },
        lastSaveInput: { ...baseInput }, saveInFlight: false, saveStatus: { textContent: '' },
        retrySaveButton: { hidden: true, disabled: false }, console });
      vm.runInContext(runner.slice(runner.indexOf('function testPrepSaveMessage('),
        runner.indexOf('function persistResult(')), context);
      await context.saveLastResult();
      assert.equal(context.lastSaveInput.originalOwnerId, 'student-1');
      const snapshot = JSON.stringify([...state.storageData]);
      const input = JSON.stringify(context.lastSaveInput);
      const original = state.client.auth.getSession;
      let finish;
      state.client.auth.getSession = failure === 'timeout' ? () => new Promise(resolve => { finish = resolve; })
        : failure === 'error' ? async () => ({ data: { session: null }, error: new Error('Unavailable') })
          : async () => { throw new Error('Unavailable'); };
      await bounded(context.saveLastResult({ retrying: true }));
      assert.match(context.saveStatus.textContent, /could not check your account/i);
      assert.match(context.saveStatus.textContent, /existing result has not been changed/i);
      assert.doesNotMatch(context.saveStatus.textContent, /not saved on this device/i);
      assert.equal(context.retrySaveButton.hidden, false);
      assert.equal(context.retrySaveButton.disabled, false);
      assert.equal(state.requests.length, 1);
      assert.equal(JSON.stringify(context.lastSaveInput), input);
      assert.equal(JSON.stringify([...state.storageData]), snapshot);
      finish?.({ data: { session: { access_token: 'late-token', user: { id: 'student-2' } } } });
      await new Promise(resolve => setTimeout(resolve, 0));
      assert.equal(state.requests.length, 1);
      assert.equal(JSON.stringify([...state.storageData]), snapshot);
      state.client.auth.getSession = original;
      state.setSession({ access_token: 'other-token', user: { id: 'student-2' } });
      await context.saveLastResult({ retrying: true });
      assert.match(context.saveStatus.textContent, /original account/i);
      assert.equal(state.requests.length, 1);
      assert.equal(JSON.stringify([...state.storageData]), snapshot);
      state.setSession(owner);
      await context.saveLastResult({ retrying: true });
      assert.equal(state.requests.length, 2);
      assert.equal(state.requests[1].options.body, state.requests[0].options.body);
      assert.equal(state.requests[1].options.headers.Authorization, 'Bearer owner-token');
      assert.equal(context.retrySaveButton.hidden, true);
    });
  }
}

for (const previousOutcome of ['success', 'failure', 'exception']) {
  test(`newer completion saves after an in-flight ${previousOutcome} without stale UI acknowledgement`, async () => {
    const state = fixture({ deferReplay: true,
      session: { access_token: 'owner-token', user: { id: 'student-1' } } });
    const save = state.api.save;
    const bodies = [];
    let finish, fail, started;
    const waiting = new Promise(resolve => { started = resolve; });
    state.api.save = input => save(input, { fetchImpl: (_url, options) => {
      bodies.push(options.body);
      if (bodies.length === 1) {
        started();
        return new Promise((resolve, reject) => { finish = resolve; fail = reject; });
      }
      return Promise.resolve(acceptedReport(options.body));
    } });
    const runner = fs.readFileSync(new URL('../public/test-prep.js', import.meta.url), 'utf8');
    const context = vm.createContext({ window: { toluxTestPrepProgress: state.api },
      lastSaveInput: { ...baseInput }, saveInFlight: false, saveStatus: { textContent: '' },
      retrySaveButton: { hidden: true, disabled: false }, console });
    vm.runInContext(runner.slice(runner.indexOf('function testPrepSaveMessage('),
      runner.indexOf('function persistResult(')), context);
    const previousSave = context.saveLastResult();
    await waiting;
    context.lastSaveInput = { ...baseInput, modeId: 'quick', percent: 90,
      completionId: '123e4567-e89b-42d3-a456-426614174001' };
    await context.saveLastResult(); // Simulates persistResult while another POST is in flight.
    assert.equal(bodies.length, 1);
    if (previousOutcome === 'exception') fail(new Error('Offline'));
    else finish(acceptedReport(bodies[0], previousOutcome === 'success' ? 200 : 503));
    await bounded(previousSave);
    assert.equal(bodies.length, 2);
    const first = JSON.parse(bodies[0]), second = JSON.parse(bodies[1]);
    assert.notEqual(first.completion_id, second.completion_id);
    assert.equal(second.completion_id, '123e4567-e89b-42d3-a456-426614174001');
    assert.equal(second.mastery_score, 90);
    assert.equal(second.module_id, 'test-prep-quick-check');
    assert.equal(context.lastSaveInput.completionId, second.completion_id);
    assert.equal(context.lastSaveInput.originalOwnerId, 'student-1');
    assert.match(context.saveStatus.textContent, /Saved to your Tolux progress dashboard/);
    assert.equal(context.retrySaveButton.hidden, true);
    assert.equal(context.saveInFlight, false);
    const queued = state.api.readPending('student-1');
    assert.equal(queued.length, previousOutcome === 'success' ? 0 : 1);
    if (queued.length) assert.equal(JSON.stringify(queued[0]), bodies[0]);
  });
}

for (const previousStatus of [200, 503]) {
  for (const storageFailure of [false, true]) {
    test(`handed-off result failure retains owner-safe Retry after ${previousStatus} with storage ${storageFailure ? 'blocked' : 'working'}`, async () => {
      const owner = { access_token: 'owner-token', user: { id: 'student-1' } };
      const state = fixture({ deferReplay: true, session: owner, storageFailure });
      const save = state.api.save;
      const requests = [];
      let finish, started;
      const waiting = new Promise(resolve => { started = resolve; });
      state.api.save = input => save(input, { fetchImpl: (_url, options) => {
        requests.push(options);
        if (requests.length === 1) {
          started();
          return new Promise(resolve => { finish = resolve; });
        }
        const status = requests.length === 2 ? 503 : 200;
        return Promise.resolve(acceptedReport(options.body, status));
      } });
      const runner = fs.readFileSync(new URL('../public/test-prep.js', import.meta.url), 'utf8');
      const context = vm.createContext({ window: { toluxTestPrepProgress: state.api },
        lastSaveInput: { ...baseInput }, saveInFlight: false, saveStatus: { textContent: '' },
        retrySaveButton: { hidden: true, disabled: false }, console });
      vm.runInContext(runner.slice(runner.indexOf('function testPrepSaveMessage('),
        runner.indexOf('function persistResult(')), context);
      const previousSave = context.saveLastResult();
      await waiting;
      context.lastSaveInput = { ...baseInput, modeId: 'quick', percent: 90,
        completionId: '123e4567-e89b-42d3-a456-426614174001' };
      await context.saveLastResult();
      finish(acceptedReport(requests[0].body, previousStatus));
      await bounded(previousSave);
      assert.equal(requests.length, 2);
      assert.equal(context.retrySaveButton.hidden, false);
      assert.equal(context.retrySaveButton.disabled, false);
      assert.equal(context.saveInFlight, false);
      assert.equal(context.lastSaveInput.originalOwnerId, 'student-1');
      assert.equal(context.lastSaveInput.completionId, '123e4567-e89b-42d3-a456-426614174001');
      assert.doesNotMatch(context.saveStatus.textContent, /Saved to your Tolux progress dashboard/);
      assert.match(context.saveStatus.textContent, storageFailure ? /could not be saved/i : /Saved on this device for this account/i);
      const snapshot = JSON.stringify([...state.storageData]);
      const queued = state.api.readPending('student-1');
      assert.equal(queued.length, storageFailure ? 0 : previousStatus === 200 ? 1 : 2);
      if (!storageFailure) assert.equal(JSON.stringify(queued.at(-1)), requests[1].body);
      state.setSession({ access_token: 'other-token', user: { id: 'student-2' } });
      await context.saveLastResult({ retrying: true });
      assert.equal(requests.length, 2);
      assert.equal(JSON.stringify([...state.storageData]), snapshot);
      assert.match(context.saveStatus.textContent, /original account/i);
      assert.equal(context.retrySaveButton.hidden, false);
      state.setSession(owner);
      await context.saveLastResult({ retrying: true });
      assert.equal(requests.length, 3);
      assert.equal(requests[2].body, requests[1].body);
      assert.equal(requests[2].headers.Authorization, 'Bearer owner-token');
      assert.equal(context.retrySaveButton.hidden, true);
      assert.match(context.saveStatus.textContent, /Saved to your Tolux progress dashboard/);
      const remaining = state.api.readPending('student-1');
      assert.equal(remaining.length, !storageFailure && previousStatus === 503 ? 1 : 0);
      if (remaining.length) assert.equal(JSON.stringify(remaining[0]), requests[0].body);
    });
  }
}

for (const storageFailure of [false, true]) {
  test(`same-page retry stays with its original account when storage is ${storageFailure ? 'blocked' : 'available'}`, async () => {
    const owner = { access_token: 'student-1-token', user: { id: 'student-1' } };
    const state = fixture({ session: owner, responses: [503, 200], storageFailure });
    const runner = fs.readFileSync(new URL('../public/test-prep.js', import.meta.url), 'utf8');
    const context = vm.createContext({
      window: { toluxTestPrepProgress: state.api },
      lastSaveInput: { ...baseInput }, saveInFlight: false,
      saveStatus: { textContent: '' }, retrySaveButton: { hidden: true, disabled: false }, console
    });
    vm.runInContext(runner.slice(runner.indexOf('function testPrepSaveMessage('),
      runner.indexOf('function persistResult(')), context);
    await context.saveLastResult();
    assert.equal(context.retrySaveButton.hidden, false);
    const stored = [...state.storageData];
    for (const session of [{ access_token: 'student-2-token', user: { id: 'student-2' } }, null]) {
      state.setSession(session);
      await context.saveLastResult({ retrying: true });
      assert.equal(state.requests.length, 1);
      assert.deepEqual([...state.storageData], stored);
      assert.match(context.saveStatus.textContent, /original account/i);
      assert.equal(context.retrySaveButton.hidden, false);
      assert.equal(context.retrySaveButton.disabled, false);
    }
    state.setSession(owner);
    await context.saveLastResult({ retrying: true });
    assert.equal(state.requests.length, 2);
    assert.equal(state.requests[1].options.headers.Authorization, 'Bearer student-1-token');
    assert.equal(state.requests[1].options.body, state.requests[0].options.body);
    assert.equal(context.retrySaveButton.hidden, true);
    assert.match(context.saveStatus.textContent, /Saved to your Tolux progress dashboard/);
    assert.equal(state.api.readPending('student-1', state.storage).length, 0);
  });
}

test('a reloaded page replays an interrupted Quick Check only for its original owner', async () => {
  const state = fixture({
    session: { access_token: 'student-1-token', user: { id: 'student-1' } }
  });
  let requestStarted;
  const started = new Promise(resolve => { requestStarted = resolve; });
  // Simulate a request abandoned by navigation: its promise never settles.
  void state.api.save({ ...baseInput, modeId: 'quick' }, {
    fetchImpl: () => {
      requestStarted();
      return new Promise(() => {});
    }
  });
  await started;
  const report = state.api.readPending('student-1', state.storage)[0];
  assert.ok(report?.completion_id);

  const other = fixture({
    session: { access_token: 'student-2-token', user: { id: 'student-2' } },
    storageData: state.storageData
  });
  await other.api.flushPending();
  assert.equal(other.requests.length, 0);
  assert.equal(other.api.readPending('student-1', other.storage).length, 1);

  const original = fixture({
    session: { access_token: 'student-1-new-token', user: { id: 'student-1' } },
    storageData: state.storageData
  });
  // Automatic page-load replay is allowed to finish before assertions.
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(original.requests.length > 0);
  assert.equal(JSON.parse(original.requests[0].options.body).completion_id, report.completion_id);
  assert.equal(original.requests[0].options.headers.Authorization, 'Bearer student-1-new-token');
  assert.equal(original.api.readPending('student-1', original.storage).length, 0);
  assert.ok(original.storageData.has(`toluxTestPrepProgress:${report.completion_id}`));
});

test('refreshes once after 401 and queues a result after a later server failure', async () => {
  const first = fixture({
    session: { access_token: 'expired-token', user: { id: 'student-1' } },
    responses: [401, 200]
  });
  const refreshed = await first.api.save(baseInput);
  assert.equal(refreshed.status, 'synced');
  assert.equal(first.requests.length, 2);
  assert.equal(first.requests[1].options.headers.Authorization, 'Bearer refreshed-token');

  const second = fixture({
    session: { access_token: 'valid-token', user: { id: 'student-1' } },
    responses: [503]
  });
  const queued = await second.api.save(baseInput);
  assert.equal(queued.status, 'queued');
  assert.equal(second.api.readPending('student-1', second.storage).length, 1);
});

test('never retries an owned result with a refreshed session from another account', async () => {
  const state = fixture({
    session: { access_token: 'student-1-expired', user: { id: 'student-1' } },
    refreshedSession: {
      access_token: 'student-2-token',
      user: { id: 'student-2' }
    },
    responses: [401]
  });

  const outcome = await state.api.save(baseInput);

  assert.equal(outcome.status, 'queued');
  assert.equal(state.requests.length, 1);
  assert.equal(
    state.requests[0].options.headers.Authorization,
    'Bearer student-1-expired'
  );
  assert.equal(state.api.readPending('student-1', state.storage).length, 1);
  assert.equal(state.api.readPending('student-2', state.storage).length, 0);
});

test('isolates failed-save replay by the signed-in Supabase user', async () => {
  const storageData = new Map();
  const fixtureState = fixture({
    session: { access_token: 'student-1-token', user: { id: 'student-1' } },
    responses: [503, 200],
    storageData
  });

  const queued = await fixtureState.api.save(baseInput);
  assert.equal(queued.status, 'queued');
  assert.equal(fixtureState.api.readPending('student-1', fixtureState.storage).length, 1);
  assert.equal(fixtureState.api.readPending('student-2', fixtureState.storage).length, 0);

  fixtureState.setSession({
    access_token: 'student-2-token',
    user: { id: 'student-2' }
  });
  const otherAccount = await fixtureState.api.flushPending({
    storage: fixtureState.storage,
    client: fixtureState.client,
    fetchImpl: fixtureState.fetch
  });
  assert.deepEqual(
    JSON.parse(JSON.stringify(otherAccount)),
    { status: 'empty', synced: 0 }
  );
  assert.equal(fixtureState.requests.length, 1);

  fixtureState.setSession({
    access_token: 'student-1-token',
    user: { id: 'student-1' }
  });
  const originalAccount = await fixtureState.api.flushPending({
    storage: fixtureState.storage,
    client: fixtureState.client,
    fetchImpl: fixtureState.fetch
  });
  assert.deepEqual(
    JSON.parse(JSON.stringify(originalAccount)),
    { status: 'synced', synced: 1 }
  );
  assert.equal(fixtureState.api.readPending('student-1', fixtureState.storage).length, 0);
});

test('account switch during a replay response leaves the queue intact and stops the batch', async () => {
  const owner = { access_token: 'owner-token', user: { id: 'student-1' } };
  const state = fixture({ session: owner, responses: [503, 503] });
  await state.api.save(baseInput);
  await state.api.save({ ...baseInput, completionId: '123e4567-e89b-42d3-a456-426614174001' });
  const original = [...state.storageData];
  const requests = [];
  const result = await state.api.flushPending({ fetchImpl: async (_url, options) => {
    requests.push(options);
    state.setSession({ access_token: 'other-token', user: { id: 'student-2' } });
    return acceptedReport(options.body);
  } });
  assert.equal(requests.length, 1);
  assert.equal(result.status, 'partial');
  assert.equal(result.synced, 0);
  assert.deepEqual([...state.storageData], original);
  state.setSession(owner);
  assert.equal((await state.api.flushPending()).synced, 2);
  assert.equal(state.requests[2].options.body, requests[0].body);
});

test('a 401 received after sign-out does not refresh or retry the old account', async () => {
  const state = fixture({ session: { access_token: 'owner-token', user: { id: 'student-1' } } });
  let requests = 0, refreshes = 0;
  const refresh = state.client.auth.refreshSession;
  state.client.auth.refreshSession = async () => { refreshes++; return refresh(); };
  const result = await state.api.save(baseInput, { fetchImpl: async () => {
    requests++;
    state.setSession(null);
    return { ok: false, status: 401 };
  } });
  assert.equal(requests, 1);
  assert.equal(refreshes, 0);
  assert.equal(result.status, 'queued');
  assert.equal(state.api.readPending('student-1', state.storage).length, 1);
});

test('a refresh response for the original owner cannot override a different active account', async () => {
  const state = fixture({
    session: { access_token: 'owner-token', user: { id: 'student-1' } },
    responses: [401, 200]
  });
  state.client.auth.refreshSession = async () => {
    state.setSession({ access_token: 'other-token', user: { id: 'student-2' } });
    return { data: { session: { access_token: 'refreshed-token', user: { id: 'student-1' } } }, error: null };
  };
  const result = await state.api.save(baseInput);
  assert.equal(state.requests.length, 1);
  assert.equal(result.status, 'queued');
  assert.equal(state.api.readPending('student-1', state.storage).length, 1);
  assert.equal(state.api.readPending('student-2', state.storage).length, 0);
});

test('later replay items use the current token after a same-owner refresh', async () => {
  const state = fixture({
    session: { access_token: 'expired-token', user: { id: 'student-1' } },
    responses: [503, 503, 401, 200, 200]
  });
  await state.api.save(baseInput);
  await state.api.save({ ...baseInput, completionId: '123e4567-e89b-42d3-a456-426614174001' });
  assert.equal((await state.api.flushPending()).synced, 2);
  const batch = state.requests.slice(2).map(({ options }) => options);
  assert.deepEqual(batch.map(options => options.headers.Authorization),
    ['Bearer expired-token', 'Bearer refreshed-token', 'Bearer refreshed-token']);
  assert.equal(batch[0].body, batch[1].body);
  assert.notEqual(batch[1].body, batch[2].body);
});

for (const damaged of [null, {}, { completion_id: 'damaged-report', mastery_score: 200 }]) {
  test(`a server-rejected pending report ${JSON.stringify(damaged)} cannot block the next valid result`, async () => {
    const state = fixture({ session: { access_token: 'owner-token', user: { id: 'student-1' } }, deferReplay: true });
    const valid = state.api.buildReport(baseInput);
    const key = 'toluxTestPrepPendingProgress:v2:student-1';
    state.storageData.set(key, JSON.stringify([damaged, valid]));
    const requests = [];
    const result = await state.api.flushPending({ fetchImpl: async (_url, options) => {
      const report = JSON.parse(options.body); requests.push(options);
      try {
        normalizeLessonProgressReport(report);
        return acceptedReport(options.body);
      } catch {
        return { ok: false, status: 400 };
      }
    } });
    assert.equal(result.status, 'partial');
    assert.equal(result.synced, 1);
    assert.equal(requests.length, 2);
    assert.equal(requests[1].body, JSON.stringify(valid));
    assert.equal(state.storageData.get(key), JSON.stringify([damaged]));
  });
}

test('Test Prep replay still stops on authentication, network and server failures', async () => {
  for (const status of [401, 403, 429, 503, 'offline']) {
    const state = fixture({ session: { access_token: 'owner-token', user: { id: 'student-1' } }, deferReplay: true });
    const reports = [state.api.buildReport(baseInput),
      state.api.buildReport({ ...baseInput, completionId: '123e4567-e89b-42d3-a456-426614174001' })];
    const key = 'toluxTestPrepPendingProgress:v2:student-1';
    const original = JSON.stringify(reports); state.storageData.set(key, original);
    let calls = 0;
    const result = await state.api.flushPending({ fetchImpl: async () => {
      calls++;
      if (status === 'offline') throw new Error('Offline');
      return { ok: false, status };
    } });
    assert.equal(result.synced, 0);
    assert.equal(calls, status === 401 ? 2 : 1);
    assert.equal(state.storageData.get(key), original);
  }
});

test('dashboard replays an owned failed Quick Check before fetching account history', async () => {
  const state = fixture({
    session: { access_token: 'valid-token', user: { id: 'student-1' } },
    responses: [503, 200]
  });
  await state.api.save({ ...baseInput, modeId: 'quick' });
  const appSource = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const fn = appSource.slice(appSource.indexOf('async function refreshDashboardProgress('), appSource.indexOf('\nfunction updateDashboardActivity('));
  const calls = [];
  const context = {
    window: { toluxTestPrepProgress: state.api },
    AbortController, setTimeout, clearTimeout,
    supabaseClient: state.client,
    progressRefreshSequence: 0, AbortController, setTimeout, clearTimeout,
    syncPendingLessonProgress: async () => calls.push('lessons'),
    fetch: async () => {
      assert.equal(state.api.readPending('student-1', state.storage).length, 0);
      calls.push('history');
      return { ok: true, json: async () => ({ activities: [{ module_id: 'test-prep-quick-check', mastery_score: 76 }] }) };
    },
    renderDashboardProgress: (activities, source) => calls.push([source, activities[0].module_id]),
    renderDeviceOnlyTestPrep: (activities, accountAvailable) =>
      calls.push(['device', accountAvailable, activities.length]),
    console
  };
  vm.createContext(context);
  vm.runInContext(fn, context);
  await context.refreshDashboardProgress({ access_token: 'valid-token', user: { id: 'student-1' } });
  assert.deepEqual(calls, [
    'lessons',
    'history',
    ['account', 'test-prep-quick-check'],
    ['device', true, 1]
  ]);
  const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.ok(html.indexOf('/assessment-progress.js') < html.indexOf('/app.js'));
  assert.match(html, /assessment-progress.js" data-defer-replay="true"/);
});

function dashboardFixture({ session, replay = async () => {}, statuses = [200] }) {
  const state = fixture({ session });
  const appSource = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const fn = appSource.slice(appSource.indexOf('async function refreshDashboardProgress('), appSource.indexOf('\nfunction updateDashboardActivity('));
  const requests = [];
  const rendered = [];
  const context = {
    window: { toluxTestPrepProgress: { flushPending: () => replay(state) } },
    AbortController, setTimeout, clearTimeout,
    supabaseClient: state.client,
    progressRefreshSequence: 0, AbortController, setTimeout, clearTimeout,
    syncPendingLessonProgress: async () => {},
    fetch: async (url, options) => {
      requests.push(options.headers.Authorization);
      const status = statuses[requests.length - 1] ?? 200;
      return { status, ok: status === 200, json: async () => ({ activities: [{ module_id: 'test-prep-quick-check', mastery_score: 76 }] }) };
    },
    renderDashboardProgress: (activities, source) => rendered.push(source),
    renderDeviceOnlyTestPrep: () => {},
    readLocalLessonActivities: () => [],
    document: { querySelector: () => null },
    console: { error() {} }
  };
  vm.createContext(context);
  vm.runInContext(fn, context);
  return { context, state, requests, rendered };
}

test('dashboard uses the refreshed token after replay instead of hiding saved account history', async () => {
  const session = { access_token: 'expired-token', user: { id: 'student-1' } };
  const state = dashboardFixture({
    session,
    replay: async state => state.client.auth.refreshSession()
  });
  await state.context.refreshDashboardProgress(session);
  assert.deepEqual(state.requests, ['Bearer refreshed-token']);
  assert.deepEqual(state.rendered, ['account']);
});

test('dashboard retries an expired history token once and keeps server failures visible', async () => {
  const session = { access_token: 'expired-token', user: { id: 'student-1' } };
  const recovered = dashboardFixture({ session, statuses: [401, 200] });
  await recovered.context.refreshDashboardProgress(session);
  assert.deepEqual(recovered.requests, ['Bearer expired-token', 'Bearer refreshed-token']);
  assert.deepEqual(recovered.rendered, ['account']);
  const unavailable = dashboardFixture({ session, statuses: [401, 401] });
  await unavailable.context.refreshDashboardProgress(session);
  assert.equal(unavailable.requests.length, 2);
  assert.deepEqual(unavailable.rendered, ['local']);
});

test('dashboard never loads another account history after a session switch during replay', async () => {
  const session = { access_token: 'student-1-token', user: { id: 'student-1' } };
  const state = dashboardFixture({
    session,
    replay: async state => state.setSession({ access_token: 'student-2-token', user: { id: 'student-2' } })
  });
  await state.context.refreshDashboardProgress(session);
  assert.deepEqual(state.requests, []);
  assert.ok(!state.rendered.includes('account'));
});

test('signing out invalidates an in-flight dashboard refresh', async () => {
  const session = { access_token: 'student-1-token', user: { id: 'student-1' } };
  let release;
  const replay = new Promise(resolve => { release = resolve; });
  const state = dashboardFixture({ session, replay: () => replay });
  const pending = state.context.refreshDashboardProgress(session);
  state.state.setSession(null);
  await state.context.refreshDashboardProgress(null);
  release();
  await pending;
  assert.deepEqual(state.requests, []);
  assert.deepEqual(state.rendered, ['local']);
});

test('dashboard displays the latest account Test Prep result separately from recent activity', () => {
  const appSource = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const start = appSource.indexOf('function renderLatestTestPrepProgress(');
  const end = appSource.indexOf('\nfunction renderDeviceOnlyTestPrep(', start);
  const fn = appSource.slice(start, end);
  const panel = {
    hidden: true,
    children: [],
    replaceChildren() { this.children = []; },
    append(...children) { this.children.push(...children); }
  };
  const context = {
    document: {
      querySelector: selector => selector === '#latestTestPrepProgress' ? panel : null,
      createElement: tagName => ({ tagName, textContent: '' })
    },
    moduleTitle: () => 'Test Prep Quick Check',
    formatCompletionDate: () => 'Sep 1, 2026, 7:00 AM',
    Array,
    String
  };
  vm.createContext(context);
  vm.runInContext(fn, context);
  context.renderLatestTestPrepProgress([
    { module_id: 'alg1-a5a-linear-equations', mastery_score: 100 },
    {
      module_id: 'test-prep-quick-check',
      mastery_score: 70,
      completed_at: '2026-09-01T12:00:00.000Z'
    }
  ], 'account');
  assert.equal(panel.hidden, false);
  assert.deepEqual(
    panel.children.map(child => child.textContent),
    ['Latest Test Prep result', 'Test Prep Quick Check • 70% • Sep 1, 2026, 7:00 AM']
  );
  context.renderLatestTestPrepProgress([], 'local');
  assert.equal(panel.hidden, true);
  assert.match(
    fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8'),
    /id="latestTestPrepProgress"[^>]+hidden/
  );
});

test('dashboard surfaces an unconfirmed device-only Test Prep result without attributing it to the account', () => {
  const appSource = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const start = appSource.indexOf('function readLocalTestPrepActivities(');
  const end = appSource.indexOf('\nfunction readPendingLessonProgress(', start);
  const functions = appSource.slice(start, end);
  const storageData = new Map([
    ['toluxTestPrepProgress:local-result', JSON.stringify({
      completion_id: '123e4567-e89b-42d3-a456-426614174001',
      module_id: 'test-prep-quick-check',
      completed_at: '2026-10-01T08:00:00.000Z',
      mastery_score: 82
    })]
  ]);
  const panel = {
    hidden: true,
    children: [],
    replaceChildren() { this.children = []; },
    append(...children) { this.children.push(...children); }
  };
  const document = {
    querySelector(selector) {
      return selector === '#deviceOnlyTestPrep' ? panel : null;
    },
    createElement(tagName) {
      return { tagName, textContent: '' };
    }
  };
  const localStorage = {
    get length() { return storageData.size; },
    key(index) { return [...storageData.keys()][index] || null; },
    getItem(key) { return storageData.get(key) || null; }
  };
  const context = {
    LOCAL_TEST_PREP_PREFIX: 'toluxTestPrepProgress:',
    localStorage,
    document,
    moduleTitle: () => 'Test Prep Quick Check',
    formatCompletionDate: () => 'Oct 1, 2026, 3:00 AM',
    Date,
    JSON,
    Number,
    String,
    Set,
    Array,
    console
  };
  vm.createContext(context);
  vm.runInContext(functions, context);

  context.renderDeviceOnlyTestPrep([], true);

  assert.equal(panel.hidden, false);
  assert.deepEqual(
    panel.children.map(child => child.textContent),
    [
      'Test Prep result saved on this device only',
      'Test Prep Quick Check • 82% • Oct 1, 2026, 3:00 AM',
      'This result is not confirmed in the signed-in account. Keep this browser’s data intact while Tolux attempts recovery.'
    ]
  );
  assert.match(
    fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8'),
    /id="deviceOnlyTestPrep"[^>]+hidden/
  );
});
