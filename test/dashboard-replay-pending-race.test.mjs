import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const source = app.slice(app.indexOf('function readPendingLessonProgress('), app.indexOf('function renderDashboardProgress('));
const owner = { access_token: 'owner-token', user: { id: 'owner-a' } };
const prefix = 'toluxPendingLessonProgress:';
const reportFor = moduleId => ({ completion_id: 'attempt-a', owner_user_id: owner.user.id,
  module_id: moduleId, completed_at: '2026-12-15T12:00:00.000Z', mastery_score: 50,
  mastery_label: 'Developing', time_on_skill_seconds: 60, item_records: [] });

function harness(report, hook = () => {}, whitespace = false) {
  const key = prefix + report.completion_id, data = new Map([[key, JSON.stringify(report, null, whitespace ? 2 : 0)]]);
  const posts = []; let reads = 0;
  const context = vm.createContext({ AbortController, setTimeout, clearTimeout,
    PENDING_PROGRESS_PREFIX: prefix, migrateLegacyLocalLessonProgress() {}, console: { warn() {} },
    supabaseClient: { auth: { getSession: async () => {
      if (++reads === 3) hook('identity', data, key);
      return { data: { session: owner } };
    } } },
    localStorage: { get length() { return data.size; }, key: i => [...data.keys()][i],
      getItem: k => data.get(k) ?? null, removeItem: k => data.delete(k) },
    fetch: async (_url, init) => {
      assert.equal(init.headers.Authorization, 'Bearer owner-token');
      const submitted = JSON.parse(init.body); posts.push(submitted); hook('headers', data, key);
      return { status: 200, ok: true, json: async () => {
        hook('body', data, key); return { activity: { ...submitted, client_completion_id: submitted.completion_id } };
      } };
    }
  });
  vm.runInContext(source, context);
  return { data, posts, key, replay: () => vm.runInContext(`syncPendingLessonProgress(${JSON.stringify(owner)})`, context) };
}

for (const moduleId of ['practice-alg1-a5a-linear-equations', 'alg1-a5a-linear-equations', 'diagnostic-alg1-a5a-linear-equations']) {
  for (const stage of ['headers', 'body', 'identity']) for (const change of ['evidence', 'other owner', 'unreadable']) {
    test(`${moduleId}/${stage}/${change}: old acknowledgement cannot delete replacement pending bytes`, async () => {
      const report = reportFor(moduleId);
      const replacement = change === 'unreadable' ? '{keep damaged bytes'
        : JSON.stringify({ ...report, ...(change === 'evidence' ? { mastery_score: 80 } : { owner_user_id: 'owner-b' }) });
      let mutate = true;
      const f = harness(report, (phase, data, key) => { if (mutate && phase === stage) data.set(key, replacement); });
      await f.replay(); assert.equal(f.data.get(f.key), replacement);
      assert.deepEqual(f.posts, [report]);
      mutate = false; await f.replay();
      if (change === 'evidence') {
        assert.equal(f.data.has(f.key), false);
        assert.equal(f.posts[1].mastery_score, 80);
      } else {
        assert.equal(f.data.get(f.key), replacement);
        assert.equal(f.posts.length, 1, 'Never replay malformed or another owner’s replacement');
      }
    });
  }
  test(`${moduleId}: unchanged whitespace-formatted report still confirms and clears`, async () => {
    const f = harness(reportFor(moduleId), undefined, true);
    await f.replay(); assert.equal(f.data.size, 0);
  });
  test(`${moduleId}: changed later batch entry is not submitted from a stale snapshot`, async () => {
    const first = reportFor(moduleId), second = { ...first, completion_id: 'attempt-b' };
    const key = prefix + second.completion_id, replacement = JSON.stringify({ ...second, mastery_score: 80 });
    let mutate = true;
    const f = harness(first, (phase, data) => { if (mutate && phase === 'headers') data.set(key, replacement); });
    f.data.set(key, JSON.stringify(second));
    await f.replay(); assert.deepEqual(f.posts, [first]); assert.equal(f.data.get(key), replacement);
    mutate = false; await f.replay(); assert.equal(f.posts[1].mastery_score, 80); assert.equal(f.data.size, 0);
  });
}
