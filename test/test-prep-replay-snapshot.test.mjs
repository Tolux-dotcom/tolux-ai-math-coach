import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source = fs.readFileSync(new URL('../public/assessment-progress.js', import.meta.url), 'utf8');
const session = { access_token: 'synthetic-a', user: { id: 'owner-a' } };
const key = 'toluxTestPrepPendingProgress:v2:owner-a';

function fixture(mode, phase, change) {
  const data = new Map(), posts = [];
  let reads = 0, mutate = true;
  let reports;
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
  function replace(at) {
    if (!mutate || at !== phase) return;
    if (change === 'unreadable') data.set(key, '{preserve unreadable');
    else if (change === 'non-array') data.set(key, '{"preserve":"not a queue"}');
    else data.set(key, JSON.stringify(change === 'removed' ? [reports[0]]
      : [reports[0], { ...reports[1], mastery_score: 80, mastery_label: 'Mastered' }]));
  }
  const client = { auth: { getSession: async () => {
    if (++reads === 3) replace('identity');
    return { data: { session } };
  } } };
  const context = vm.createContext({ window: { TOLUX_PUBLIC_CONFIG: {}, localStorage: storage },
    document: { currentScript: { dataset: { deferReplay: 'true' } } }, AbortController, setTimeout, clearTimeout });
  vm.runInContext(source, context);
  const api = context.window.toluxTestPrepProgress;
  reports = ['first', 'second'].map(completionId => api.buildReport({ modeId: mode, completionId,
    percent: 50, completedAt: '2026-12-17T12:00:00Z', startedAt: Date.parse('2026-12-17T11:59:00Z'),
    itemRecords: [{ item_id: completionId, first_attempt_correct: false }] }));
  data.set(key, JSON.stringify(reports));
  const dependencies = { client, storage, fetchImpl: async (_url, init) => {
    assert.equal(init.headers.Authorization, 'Bearer synthetic-a');
    const report = JSON.parse(init.body); posts.push(report);
    if (posts.length === 1) replace('headers');
    return { ok: true, status: 200, json: async () => {
      if (posts.length === 1) replace('body');
      return { activity: { ...report, client_completion_id: report.completion_id } };
    } };
  } };
  return { api, reports, data, posts, run: () => api.flushPending(dependencies), stopMutation: () => { mutate = false; } };
}

for (const mode of ['quick', 'half', 'full']) {
  for (const phase of ['headers', 'body', 'identity']) for (const change of ['evidence', 'removed', 'unreadable', 'non-array']) {
    test(`${mode}/${phase}/${change}: replay skips stale later completion`, async () => {
      const f = fixture(mode, phase, change);
      await f.run();
      assert.equal(f.posts.length, 1, 'Never upload the old second report after its queue entry changed');
      assert.equal(f.posts[0].completion_id, 'first');
      f.stopMutation();
      if (change === 'evidence') {
        assert.equal(JSON.parse(f.data.get(key))[0].mastery_score, 80);
        assert.equal((await f.run()).synced, 1);
        assert.equal(f.posts[1].mastery_score, 80);
        assert.equal(JSON.parse(f.data.get(key)).length, 0);
      } else if (change === 'removed') {
        assert.equal(JSON.parse(f.data.get(key)).length, 0);
      } else {
        const bytes = f.data.get(key);
        await f.run(); assert.equal(f.data.get(key), bytes); assert.equal(f.posts.length, 1);
      }
    });
  }
  test(`${mode}: unchanged batch still submits both completions`, async () => {
    const f = fixture(mode); f.stopMutation();
    assert.equal((await f.run()).synced, 2);
    assert.deepEqual(f.posts.map(p => p.completion_id), ['first', 'second']);
    assert.equal(JSON.parse(f.data.get(key)).length, 0);
  });
}
