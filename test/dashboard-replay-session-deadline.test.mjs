import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const source = app.slice(app.indexOf('function readPendingLessonProgress('), app.indexOf('function renderDashboardProgress('));
const owner = { access_token: 'synthetic-a', user: { id: 'owner-a' } };
const other = { access_token: 'synthetic-b', user: { id: 'owner-b' } };
const prefix = 'toluxPendingLessonProgress:';

for (const moduleId of ['practice-alg1-a5a-linear-equations', 'alg1-a5a-linear-equations', 'diagnostic-alg1-a5a-linear-equations']) {
  for (const [label, stalledRead, use401, stallRefresh, expectedPosts] of [
    ['initial identity', 1, false, false, 0],
    ['post-save identity', 2, false, false, 1],
    ['final identity', 3, false, false, 1],
    ['401 refresh', 0, true, true, 1],
    ['before-retry identity', 3, true, false, 1],
    ['post-retry identity', 4, true, false, 2],
    ['final retried identity', 5, true, false, 2]
  ]) {
    test(`${moduleId}/${label}: stop stalled replay, preserve batch and ignore late identity`, async () => {
      const records = new Map([0, 1].map(index => {
        const report = { completion_id: `attempt-${index}`, owner_user_id: owner.user.id,
          module_id: moduleId, mastery_score: 50 };
        return [prefix + report.completion_id, JSON.stringify(report)];
      }));
      const bytes = JSON.stringify([...records]), posts = [], timers = new Set();
      let reads = 0, release, stalled = true;
      const delayed = new Promise(resolve => { release = resolve; });
      const context = vm.createContext({ AbortController,
        setTimeout(fn, ms) {
          const id = setTimeout(() => { timers.delete(id); fn(); }, ms === 15000 ? 10 : ms);
          timers.add(id); return id;
        },
        clearTimeout(id) { timers.delete(id); clearTimeout(id); },
        PENDING_PROGRESS_PREFIX: prefix, migrateLegacyLocalLessonProgress() {}, console: { warn() {} },
        supabaseClient: { auth: {
          getSession: async () => ({ data: { session: stalled && ++reads === stalledRead ? await delayed : owner } }),
          refreshSession: async () => ({ data: { session: stalled && stallRefresh ? await delayed : owner } })
        } },
        localStorage: { get length() { return records.size; }, key: i => [...records.keys()][i],
          getItem: k => records.get(k), removeItem: k => records.delete(k) },
        fetch: async (_url, init) => {
          assert.equal(init.headers.Authorization, 'Bearer synthetic-a');
          const report = JSON.parse(init.body); posts.push(report);
          const unauthorized = use401 && posts.length === 1;
          return { status: unauthorized ? 401 : 200, ok: !unauthorized,
            json: async () => ({ activity: { ...report, client_completion_id: report.completion_id } }) };
        }
      });
      vm.runInContext(source, context);
      let watchdog;
      try {
        await Promise.race([vm.runInContext(`syncPendingLessonProgress(${JSON.stringify(owner)})`, context),
          new Promise((_, reject) => { watchdog = setTimeout(() => reject(new Error('Replay stranded on SDK session')), 500); })]);
      } finally { clearTimeout(watchdog); }
      assert.equal(posts.length, expectedPosts);
      assert.equal(JSON.stringify([...records]), bytes, 'Both pending records must remain byte-identical');
      assert.equal(timers.size, 0, 'Clear all completed/expired deadline timers');
      release(other);
      await new Promise(resolve => setTimeout(resolve, 0));
      assert.equal(posts.length, expectedPosts, 'No late POST or second-record replay');
      assert.equal(JSON.stringify([...records]), bytes, 'Late SDK completion cannot delete/reassign work');
      stalled = false;
      await vm.runInContext(`syncPendingLessonProgress(${JSON.stringify(owner)})`, context);
      assert.equal(records.size, 0, 'Fresh replay can recover both original-owner completions');
      assert.equal(timers.size, 0);
      assert.deepEqual(posts.slice(-2).map(report => report.completion_id), ['attempt-0', 'attempt-1']);
    });
  }
}
