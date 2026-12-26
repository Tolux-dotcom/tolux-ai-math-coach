import test from 'node:test';
import assert from 'node:assert/strict';
import { persistPracticeCompletion } from '../public/practice-progress.mjs';

const owner = { access_token: 'synthetic-a', user: { id: 'owner-a' } };
const other = { access_token: 'synthetic-b', user: { id: 'owner-b' } };
const report = { owner_user_id: 'owner-a', completion_id: 'same-completion',
  module_id: 'diagnostic-alg1-a5a-linear-equations', mastery_score: 50 };
const pendingKey = `toluxPendingLessonProgress:${report.completion_id}`;

async function bounded(promise) {
  let timer;
  try {
    return await Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Save is stranded on session lookup')), 500);
    })]);
  } finally { clearTimeout(timer); }
}

for (const [label, stalledRead, use401, stallRefresh, expectedPosts] of [
  ['initial session', 1, false, false, 0],
  ['post-save owner check', 2, false, false, 1],
  ['final owner check', 3, false, false, 1],
  ['401 token refresh', 0, true, true, 1],
  ['post-retry owner check', 3, true, false, 2],
  ['final retried owner check', 4, true, false, 2]
]) {
  test(`${label}: deadline preserves completion and ignores late other-account resolution`, async () => {
    const data = new Map(), posts = [];
    const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) };
    let reads = 0, release;
    const delayed = new Promise(resolve => { release = resolve; });
    const result = await bounded(persistPracticeCompletion({ report, storage, requestTimeoutMs: 10,
      getSession: async () => ++reads === stalledRead ? delayed : owner,
      refreshSession: async () => stallRefresh ? delayed : owner,
      fetchImpl: async (_url, init) => {
        posts.push(init.body);
        const unauthorized = use401 && posts.length === 1;
        return { ok: !unauthorized, status: unauthorized ? 401 : 200,
          json: async () => unauthorized ? {} : { activity: { ...report, client_completion_id: report.completion_id } } };
      } }));
    assert.equal(result.synced, false);
    assert.equal(result.pendingSaved, true);
    assert.match(result.reason, /session.*timed out/i);
    assert.equal(posts.length, expectedPosts);
    assert.equal(data.get(pendingKey), JSON.stringify(report));
    const bytes = JSON.stringify([...data]);
    release(other);
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(posts.length, expectedPosts, 'Late SDK completion must not continue POSTs');
    assert.equal(JSON.stringify([...data]), bytes, 'Late result cannot clear/reassign the queue');
    assert.equal((await persistPracticeCompletion({ report, storage, requestTimeoutMs: 10,
      getSession: async () => owner, fetchImpl: async (_url, init) => {
        assert.equal(init.body, JSON.stringify(report));
        assert.equal(init.headers.Authorization, 'Bearer synthetic-a');
        return { ok: true, status: 200, json: async () => ({ activity: { ...report, client_completion_id: report.completion_id } }) };
      } })).synced, true);
    assert.equal(data.has(pendingKey), false);
  });
}

test('session deadline with unavailable storage reports no recoverable device queue', async () => {
  const result = await bounded(persistPracticeCompletion({ report, storage: null, requestTimeoutMs: 10,
    getSession: () => new Promise(() => {}), fetchImpl: () => assert.fail('No confirmed identity') }));
  assert.equal(result.synced, false);
  assert.equal(result.pendingSaved, false);
  assert.match(result.reason, /session.*timed out/i);
});
