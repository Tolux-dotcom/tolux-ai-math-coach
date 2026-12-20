import test from 'node:test';
import assert from 'node:assert/strict';
import { persistPracticeCompletion } from '../public/practice-progress.mjs';
const owner = { access_token: 'old-token', user: { id: 'owner-a' } };
const refreshed = { ...owner, access_token: 'fresh-token' };
for (const moduleId of ['practice-alg1-a5a-linear-equations', 'alg1-a5a-linear-equations', 'diagnostic-alg1-a5a-linear-equations']) {
  for (const outcome of ['success', 'another owner', 'repeated 401']) {
    test(`${moduleId}/${outcome}: stalled 401 body never blocks bounded owner-safe refresh`, async () => {
      const report = { owner_user_id: 'owner-a', module_id: moduleId, completion_id: 'same-attempt',
        mastery_score: 50, item_records: [{ item_id: 'item-a', first_attempt_correct: false }] };
      const data = new Map(), posts = [];
      let refreshes = 0, bodyReads = 0, active = owner;
      const options = { report, requestTimeoutMs: 15,
        storage: { getItem: k => data.get(k) ?? null, setItem: (k,v) => data.set(k,String(v)), removeItem: k => data.delete(k) },
        getSession: async () => active,
        refreshSession: async () => {
          refreshes++;
          active = outcome === 'another owner' ? { access_token: 'other-token', user: { id: 'owner-b' } } : refreshed;
          return active;
        }, fetchImpl: async (_url, init) => {
          posts.push(init);
          assert.equal(init.headers.Authorization, posts.length === 1 ? 'Bearer old-token' : 'Bearer fresh-token');
          const unauthorized = posts.length === 1 || outcome === 'repeated 401';
          return { status: unauthorized ? 401 : 200, ok: !unauthorized,
            json: () => {
              if (unauthorized) { bodyReads++; return new Promise(() => {}); }
              return Promise.resolve({ activity: { ...report, client_completion_id: report.completion_id } });
            } };
        } };
      const result = await persistPracticeCompletion(options);
      assert.equal(refreshes, 1); assert.equal(bodyReads, 0);
      assert.equal(posts.length, outcome === 'another owner' ? 1 : 2);
      for (const post of posts) assert.deepEqual(JSON.parse(post.body), report);
      assert.equal(result.synced, outcome === 'success');
      const key = 'toluxPendingLessonProgress:' + report.completion_id;
      if (outcome === 'success') assert.equal(data.has(key), false);
      else {
        assert.equal(result.pendingSaved, true); assert.equal(data.get(key), JSON.stringify(report));
        active = owner;
        assert.equal((await persistPracticeCompletion({ ...options, fetchImpl: async (_url, init) => {
          assert.deepEqual(JSON.parse(init.body), report);
          return { status: 200, ok: true, json: async () => ({ activity: { ...report, client_completion_id: report.completion_id } }) };
        } })).synced, true);
        assert.equal(data.has(key), false);
      }
    });
  }
}
