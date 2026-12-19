import test from 'node:test';
import assert from 'node:assert/strict';
import { persistPracticeCompletion } from '../public/practice-progress.mjs';

const owner = { access_token: 'synthetic-owner-token', user: { id: 'owner-a' } };
const modules = ['practice-alg1-a5a-linear-equations', 'alg1-a5a-linear-equations', 'diagnostic-alg1-a5a-linear-equations'];
const reportFor = moduleId => ({ completion_id: 'attempt-a', owner_user_id: owner.user.id,
  module_id: moduleId, completed_at: '2026-12-16T12:00:00.000Z', mastery_score: 50,
  mastery_label: 'Developing', time_on_skill_seconds: 60, item_records: [{ item_id: 'item-a',
    attempt_count: 2, first_attempt_correct: false, hint_count: 1, first_error_tag: 'distribution' }] });
const ack = report => ({ ...structuredClone(report), client_completion_id: report.completion_id });

function harness(report, hook = () => {}) {
  const data = new Map(), posts = [];
  const moduleKey = 'toluxLessonProgress:' + report.module_id;
  const pendingKey = 'toluxPendingLessonProgress:' + report.completion_id;
  let reads = 0;
  const storage = { getItem: k => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) };
  const options = { report, storage, getSession: async () => {
    if (++reads === 3) hook('identity', data, moduleKey, pendingKey);
    return owner;
  }, fetchImpl: async (_url, init) => {
    assert.equal(init.headers.Authorization, 'Bearer synthetic-owner-token');
    const sent = JSON.parse(init.body); posts.push(sent);
    hook('headers', data, moduleKey, pendingKey);
    return { status: 200, ok: true, json: async () => {
      hook('body', data, moduleKey, pendingKey); return { activity: ack(sent) };
    } };
  } };
  return { data, posts, moduleKey, pendingKey, storage, options, save: () => persistPracticeCompletion(options) };
}

for (const moduleId of modules) {
  for (const stage of ['headers', 'body', 'identity']) {
    for (const change of ['evidence', 'other owner', 'unreadable', 'removed']) {
      test(`${moduleId}/${stage}/${change}: old direct-save reply preserves changed local and pending records`, async () => {
        const report = reportFor(moduleId);
        const replacement = change === 'removed' ? null : change === 'unreadable' ? '{preserve unreadable bytes'
          : JSON.stringify({ ...report, ...(change === 'evidence' ? { mastery_score: 80 }
            : { owner_user_id: 'owner-b' }) });
        let mutate = true;
        const f = harness(report, (phase, data, local, pending) => {
          if (mutate && phase === stage) for (const key of [local, pending]) {
            if (replacement === null) data.delete(key); else data.set(key, replacement);
          }
        });
        const result = await f.save();
        assert.equal(result.synced, true, 'The submitted old completion was confirmed, not the replacement');
        assert.equal(f.data.get(f.moduleKey) ?? null, replacement);
        assert.equal(f.data.get(f.pendingKey) ?? null, replacement);
        assert.deepEqual(f.posts, [report]);
        if (change === 'evidence') {
          mutate = false;
          const retry = JSON.parse(replacement);
          assert.equal((await persistPracticeCompletion({ ...f.options, report: retry })).synced, true);
          assert.equal(f.data.has(f.pendingKey), false);
          assert.equal(JSON.parse(f.data.get(f.moduleKey)).mastery_score, 80);
          assert.deepEqual(f.posts[1], retry);
        }
      });
    }
  }
  for (const target of ['module', 'pending']) {
    test(`${moduleId}: reconcile unchanged key independently of changed ${target} key`, async () => {
      const report = reportFor(moduleId), replacement = JSON.stringify({ ...report, mastery_score: 80 });
      const f = harness(report, (phase, data, local, pending) => {
        if (phase === 'body') data.set(target === 'module' ? local : pending, replacement);
      });
      assert.equal((await f.save()).synced, true);
      if (target === 'module') {
        assert.equal(f.data.get(f.moduleKey), replacement);
        assert.equal(f.data.has(f.pendingKey), false);
      } else {
        assert.equal(f.data.get(f.pendingKey), replacement);
        assert.deepEqual(JSON.parse(f.data.get(f.moduleKey)), ack(report));
      }
    });
  }
  test(`${moduleId}: unchanged direct save updates local projection and clears only its pending entry`, async () => {
    const report = reportFor(moduleId), f = harness(report);
    assert.equal((await f.save()).synced, true);
    assert.deepEqual(JSON.parse(f.data.get(f.moduleKey)), ack(report));
    assert.equal(f.data.has(f.pendingKey), false);
  });
  test(`${moduleId}: unreadable storage at acknowledgement never triggers blind overwrite/removal`, async () => {
    const report = reportFor(moduleId), f = harness(report);
    f.storage.getItem = () => { throw new Error('Read disabled'); };
    assert.equal((await f.save()).synced, true);
    assert.equal(f.data.get(f.moduleKey), JSON.stringify(report));
    assert.equal(f.data.get(f.pendingKey), JSON.stringify(report));
  });
  test(`${moduleId}: overlapping completions finishing out of order retain the newer local result`, async () => {
    const first = reportFor(moduleId), second = { ...first, completion_id: 'attempt-b', mastery_score: 80 };
    const f = harness(first);
    let release;
    const entered = Promise.withResolvers();
    const original = persistPracticeCompletion({ ...f.options, fetchImpl: async (_url, init) => {
      assert.deepEqual(JSON.parse(init.body), first);
      entered.resolve();
      return new Promise(resolve => { release = () => resolve({ status: 200, ok: true,
        json: async () => ({ activity: ack(first) }) }); });
    } });
    await entered.promise;
    assert.equal((await persistPracticeCompletion({ ...f.options, report: second })).synced, true);
    const latestBytes = f.data.get(f.moduleKey);
    release(); assert.equal((await original).synced, true);
    assert.equal(f.data.get(f.moduleKey), latestBytes);
    assert.equal(JSON.parse(latestBytes).client_completion_id, second.completion_id);
    assert.equal(f.data.has(f.pendingKey), false);
    assert.equal(f.data.has('toluxPendingLessonProgress:' + second.completion_id), false);
  });
}
