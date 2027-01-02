import test from 'node:test';
import assert from 'node:assert/strict';
import { persistPracticeCompletion } from '../public/practice-progress.mjs';
const owner = { user: { id: 'owner-a' }, access_token: 'synthetic-a' };
const reportFor = module_id => ({ owner_user_id: 'owner-a', completion_id: 'attempt-a', module_id,
  mastery_score: 50, mastery_label: 'Developing', completed_at: '2026-12-19T12:00:00Z',
  item_records: [{ item_id: 'item-a', attempt_count: 2, first_attempt_correct: false }] });
for (const moduleId of ['practice-alg1-a5a-linear-equations', 'alg1-a5a-linear-equations', 'diagnostic-alg1-a5a-linear-equations']) {
  for (const phase of ['initial session', 'headers', 'body', 'refresh', 'final identity', 'unchanged']) {
    for (const field of phase === 'unchanged' ? ['control'] : ['summary', 'nested evidence']) {
      test(`${moduleId}/${phase}/${field}: save confirms the original private snapshot`, async () => {
        const report = reportFor(moduleId), original = structuredClone(report), data = new Map(), posts = [];
        let reads = 0;
        const mutate = at => {
          if (at !== phase) return;
          if (field === 'summary') { report.mastery_score = 80; report.completion_id = 'changed-id'; }
          else { report.item_records[0].first_attempt_correct = true; report.item_records.push({ item_id: 'changed' }); }
        };
        const result = await persistPracticeCompletion({ report,
          storage: { getItem: k => data.get(k) ?? null, setItem: (k,v) => data.set(k,String(v)), removeItem: k => data.delete(k) },
          getSession: async () => { reads++; mutate(reads === 1 ? 'initial session' : reads === 3 ? 'final identity' : 'none'); return owner; },
          refreshSession: async () => { mutate('refresh'); return owner; },
          fetchImpl: async (_url, init) => {
            assert.equal(init.headers.Authorization, 'Bearer synthetic-a');
            const sent = JSON.parse(init.body); posts.push(sent);
            mutate('headers');
            const unauthorized = phase === 'refresh' && posts.length === 1;
            return { status: unauthorized ? 401 : 200, ok: !unauthorized, json: async () => {
              mutate('body'); return unauthorized ? {} : { activity: { ...original, client_completion_id: original.completion_id } };
            } };
          } });
        assert.equal(result.synced, true);
        assert.equal(posts.length, phase === 'refresh' ? 2 : 1);
        for (const sent of posts) assert.deepEqual(sent, original);
        assert.equal(data.has('toluxPendingLessonProgress:attempt-a'), false);
        assert.equal(JSON.parse(data.get('toluxLessonProgress:' + moduleId)).mastery_score, 50);
        if (phase !== 'unchanged') assert.notDeepEqual(report, original, 'Caller object remains mutable and independent');
      });
    }
  }
}

for (const kind of ['circular', 'bigint']) {
  test(`${kind} report fails without touching existing device data or making a request`, async () => {
    const report = reportFor('practice-alg1-a5a-linear-equations');
    if (kind === 'circular') report.loop = report; else report.unsupported = 1n;
    let reads = 0, posts = 0, writes = 0;
    const result = await persistPracticeCompletion({ report,
      storage: { setItem() { writes++; }, getItem() { return 'existing data'; } },
      getSession: async () => { reads++; return owner; }, fetchImpl: async () => { posts++; throw Error('Unexpected request'); } });
    assert.equal(result.synced, false); assert.equal(result.pendingSaved, false);
    assert.equal(writes, 0); assert.equal(reads, 0); assert.equal(posts, 0);
  });
}
