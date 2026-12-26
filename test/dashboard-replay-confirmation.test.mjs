import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const app = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const source = app.slice(app.indexOf('function readPendingLessonProgress('), app.indexOf('function renderDashboardProgress('));
const owner = { access_token: 'original-token', user: { id: 'owner-a' } };
const prefix = 'toluxPendingLessonProgress:';
const makeReport = moduleId => ({ completion_id: 'original-completion', owner_user_id: owner.user.id,
  module_id: moduleId, completed_at: '2026-12-14T12:00:00.000Z', mastery_label: 'Developing',
  mastery_score: 50, time_on_skill_seconds: 60, item_records: [{ item_id: 'A5A-D01',
    attempt_count: 2, first_attempt_correct: false, hint_count: 1, first_error_tag: 'distribution' }] });

function harness(report, reply) {
  const key = prefix + report.completion_id, bytes = JSON.stringify(report);
  const records = new Map([[key, bytes]]), posts = [];
  const context = vm.createContext({ AbortController, setTimeout, clearTimeout,
    PENDING_PROGRESS_PREFIX: prefix, migrateLegacyLocalLessonProgress() {}, console: { warn() {} },
    supabaseClient: { auth: { getSession: async () => ({ data: { session: owner } }) } },
    localStorage: { get length() { return records.size; }, key: i => [...records.keys()][i],
      getItem: k => records.get(k), removeItem: k => records.delete(k) },
    fetch: async (_url, init) => { assert.equal(init.headers.Authorization, 'Bearer original-token');
      posts.push(JSON.parse(init.body)); return reply(); }
  });
  vm.runInContext(source, context);
  return { records, posts, key, bytes, replay: () => vm.runInContext(`syncPendingLessonProgress(${JSON.stringify(owner)})`, context) };
}

for (const moduleId of ['practice-alg1-a5a-linear-equations', 'alg1-a5a-linear-equations', 'diagnostic-alg1-a5a-linear-equations']) {
  const report = makeReport(moduleId);
  const ack = () => ({ ...structuredClone(report), client_completion_id: report.completion_id });
  for (const [label, change] of [
    ['empty', () => ({})], ['wrong ID', a => ({ ...a, client_completion_id: 'other' })],
    ['wrong module', a => ({ ...a, module_id: 'other-module' })],
    ['wrong score', a => ({ ...a, mastery_score: 100 })], ['wrong label', a => ({ ...a, mastery_label: 'Mastered' })],
    ['wrong duration', a => ({ ...a, time_on_skill_seconds: 0 })], ['invalid timestamp', a => ({ ...a, completed_at: 'invalid' })],
    ['no records', a => ({ ...a, item_records: undefined })], ['missing item', a => ({ ...a, item_records: [] })],
    ['wrong first attempt', a => ({ ...a, item_records: [{ ...a.item_records[0], first_attempt_correct: true }] })],
    ['wrong attempts', a => ({ ...a, item_records: [{ ...a.item_records[0], attempt_count: 1 }] })],
    ['wrong misconception', a => ({ ...a, item_records: [{ ...a.item_records[0], first_error_tag: null }] })]
  ]) test(`${moduleId}/${label}: retain exact pending bytes until matching replay acknowledgement`, async () => {
    let recover = false;
    const f = harness(report, () => ({ status: 200, ok: true,
      json: async () => ({ activity: recover ? ack() : change(ack()) }) }));
    await f.replay(); assert.equal(f.records.get(f.key), f.bytes);
    recover = true; await f.replay(); assert.equal(f.records.size, 0);
    assert.deepEqual(f.posts, [report, report]);
  });
  test(`${moduleId}: accept normalized timestamp and server-derived flags without owner field`, async () => {
    const activity = { ...ack(), completed_at: '2026-12-14T12:00:00+00:00', is_subscriber: true, qa_mode: false };
    delete activity.owner_user_id;
    const f = harness(report, () => ({ status: 200, ok: true, json: async () => ({ activity }) }));
    await f.replay(); assert.equal(f.records.size, 0);
  });
}

test('unowned legacy report is retained on mismatch and removed only on matching response without reassignment', async () => {
  const report = makeReport('legacy-lesson'); delete report.owner_user_id;
  let recover = false;
  const f = harness(report, () => ({ status: 200, ok: true,
    json: async () => ({ activity: recover ? { ...report, client_completion_id: report.completion_id } : {} }) }));
  await f.replay(); assert.equal(f.records.get(f.key), f.bytes);
  recover = true; await f.replay(); assert.equal(f.records.size, 0);
  assert.deepEqual(f.posts, [report, report]);
});

test('classic dashboard and direct-save confirmation rules stay identical', () => {
  const practice = fs.readFileSync(new URL('../public/practice-progress.mjs', import.meta.url), 'utf8');
  const direct = practice.slice(practice.indexOf('function confirmsProgressReport('), practice.indexOf('\nasync function sendProgressRequest('));
  const dashboard = app.slice(app.indexOf('function confirmsPendingProgressReport('), app.indexOf('\nasync function postPendingLessonProgress('));
  assert.equal(dashboard.replace('confirmsPendingProgressReport', 'confirmsProgressReport').trim(), direct.trim());
});
