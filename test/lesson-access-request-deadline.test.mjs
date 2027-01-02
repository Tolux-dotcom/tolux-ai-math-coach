import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source = fs.readFileSync(new URL('../public/lesson.js', import.meta.url), 'utf8');
function fixture(fetch) {
  const timers = new Set();
  const context = vm.createContext({ fetch, AbortController,
    setTimeout(fn, delay) { assert.equal(delay, 15000); const id = setTimeout(fn, 15); timers.add(id); return id; },
    clearTimeout(id) { clearTimeout(id); timers.delete(id); } });
  vm.runInContext(source.slice(source.indexOf('async function fetchLessonAccessResponse('), source.indexOf('async function fetchWithLessonSession(')), context);
  return { run: options => { context.options = options; return vm.runInContext("fetchLessonAccessResponse('/api/lesson-usage', options)", context); }, timers };
}
for (const signedIn of [false, true]) for (const phase of ['headers', 'body']) {
  test(`${signedIn ? 'signed-in' : 'public'} access: ${phase} stall expires, aborts, ignores late grant and retries`, async () => {
    let release, signal, stalled = true;
    const pending = new Promise(resolve => { release = resolve; });
    const grant = { allowed: true, isFreeDiagnostic: true, isSubscriber: signedIn };
    const response = { status: 200, ok: true, json: () => stalled && phase === 'body' ? pending : Promise.resolve(grant) };
    const f = fixture(async (_url, options) => { signal = options.signal; return stalled && phase === 'headers' ? pending : response; });
    const options = { method: 'POST', headers: signedIn ? { Authorization: 'Bearer synthetic-owner' } : {}, body: '{"itemId":"A5A-D01"}' };
    let result;
    await assert.rejects(f.run(options).then(r => { result = r; }), /access check timed out/i);
    assert.equal(signal.aborted, true); assert.equal(f.timers.size, 0);
    stalled = false; release(phase === 'headers' ? response : grant);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(result, undefined, 'Late allow cannot resume the expired caller');
    const recovered = await f.run(options);
    assert.equal(recovered.ok, true); assert.equal((await recovered.json()).allowed, true);
    assert.equal(signal.aborted, false); assert.equal(f.timers.size, 0);
    assert.equal(options.signal, undefined);
  });
}
test('401 does not await an unauthorized body, so token refresh can proceed', async () => {
  let reads = 0;
  const f = fixture(async () => ({ status: 401, ok: false, json() { reads++; return new Promise(() => {}); } }));
  const r = await f.run({}); assert.equal(r.status, 401); assert.equal(reads, 0); assert.equal(f.timers.size, 0);
});
for (const phase of ['fetch', 'json']) test(`${phase} rejection clears timer without inventing access`, async () => {
  const f = fixture(async () => { if (phase === 'fetch') throw Error('offline'); return { status: 200, ok: true, json() { throw Error('bad JSON'); } }; });
  await assert.rejects(f.run({}), /offline|bad JSON/); assert.equal(f.timers.size, 0);
});
