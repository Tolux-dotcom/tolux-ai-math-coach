import test from 'node:test';
import assert from 'node:assert/strict';
import { persistPracticeCompletion } from '../public/practice-progress.mjs';

const session = { access_token: 'synthetic-token', user: { id: 'original-owner' } };
for (const moduleId of ['practice-alg1-a5a-linear-equations', 'alg1-a5a-linear-equations', 'diagnostic-alg1-a5a-linear-equations']) {
  const report = { completion_id: 'same-attempt', owner_user_id: session.user.id,
    module_id: moduleId, completed_at: '2026-12-12T12:00:00.000Z', mastery_label: 'Developing',
    mastery_score: 50, time_on_skill_seconds: 60, item_records: [{ item_id: 'A5A-D01',
      attempt_count: 2, first_attempt_correct: false, hint_count: 1, first_error_tag: 'distribution' }] };
  const acknowledged = () => ({ ...structuredClone(report), client_completion_id: report.completion_id });
  for (const [label, change] of [
    ['empty activity', () => ({})], ['wrong completion', a => ({ ...a, client_completion_id: 'another-attempt' })],
    ['wrong module', a => ({ ...a, module_id: 'other-module' })],
    ['wrong score', a => ({ ...a, mastery_score: 100 })],
    ['wrong label', a => ({ ...a, mastery_label: 'Mastered' })],
    ['wrong time', a => ({ ...a, time_on_skill_seconds: 0 })],
    ['wrong completion date', a => ({ ...a, completed_at: 'invalid' })],
    ['missing item records', a => ({ ...a, item_records: undefined })],
    ['missing item', a => ({ ...a, item_records: [] })],
    ['changed first attempt', a => ({ ...a, item_records: [{ ...a.item_records[0], first_attempt_correct: true }] })],
    ['changed attempt count', a => ({ ...a, item_records: [{ ...a.item_records[0], attempt_count: 1 }] })],
    ['changed misconception', a => ({ ...a, item_records: [{ ...a.item_records[0], first_error_tag: null }] })]
  ]) {
    test(`${moduleId}: HTTP 200/${label} retains original queued report for retry`, async () => {
      const data = new Map(), pending = `toluxPendingLessonProgress:${report.completion_id}`;
      const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) };
      let recover = false;
      const options = { report, storage, getSession: async () => session,
        fetchImpl: async (_url, init) => {
          assert.equal(init.body, JSON.stringify(report));
          return { status: 200, ok: true, json: async () => ({ activity: recover ? acknowledged() : change(acknowledged()) }) };
        } };
      const first = await persistPracticeCompletion(options);
      assert.equal(first.synced, false);
      assert.equal(first.pendingSaved, true);
      assert.equal(data.get(pending), JSON.stringify(report));
      recover = true;
      assert.equal((await persistPracticeCompletion(options)).synced, true);
      assert.equal(data.has(pending), false);
    });
  }
  test(`${moduleId}: matching server projection accepts equivalent timestamp and server-owned flags`, async () => {
    const activity = { ...acknowledged(), completed_at: '2026-12-12T12:00:00+00:00',
      is_subscriber: true, qa_mode: false };
    delete activity.owner_user_id;
    assert.equal((await persistPracticeCompletion({ report, storage: null, getSession: async () => session,
      fetchImpl: async () => ({ status: 200, ok: true, json: async () => ({ activity }) }) })).synced, true);
  });
}
