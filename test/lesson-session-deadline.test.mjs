import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source = fs.readFileSync(new URL('../public/lesson.js', import.meta.url), 'utf8');
const functions = source.slice(source.indexOf('async function getLessonSession('), source.indexOf('async function fetchWithLessonSession('));
const owner = { access_token: 'synthetic-a', user: { id: 'owner-a' } };
const other = { access_token: 'synthetic-b', user: { id: 'owner-b' } };
function fixture(initialOwner = null) {
  const timers = new Set(); let active = owner, release;
  const pending = new Promise(resolve => { release = resolve; });
  let stalled = true;
  const read = () => stalled ? pending : Promise.resolve({ data: { session: active } });
  const context = vm.createContext({ lessonOwnerId: initialOwner, supabaseClient: { auth: { getSession: read, refreshSession: read } },
    setTimeout(fn, delay) { assert.equal(delay, 15000); const id = setTimeout(fn, 10); timers.add(id); return id; },
    clearTimeout(id) { clearTimeout(id); timers.delete(id); } });
  vm.runInContext(functions, context);
  return { run: name => vm.runInContext(`${name}()`, context), owner: () => context.lessonOwnerId,
    release, timers, recover: session => { stalled = false; active = session; } };
}
async function bounded(promise) {
  let timer;
  try { return await Promise.race([promise, new Promise((_, reject) => {
    timer = setTimeout(() => reject(Error('Test watchdog: session await never finished')), 300);
  })]); } finally { clearTimeout(timer); }
}
for (const [label, initialOwner, operation] of [
  ['first identity', null, 'getLessonSession'], ['bound identity', 'owner-a', 'getLessonSession'],
  ['token refresh', 'owner-a', 'refreshLessonSession']
]) {
  test(`${label}: deadline preserves owner and late resolution cannot bind another student`, async () => {
    const f = fixture(initialOwner);
    try {
      await assert.rejects(bounded(f.run(operation)), /session check timed out/i);
      assert.equal(f.owner(), initialOwner); assert.equal(f.timers.size, 0);
      f.release({ data: { session: other } });
      await new Promise(resolve => setTimeout(resolve, 0));
      assert.equal(f.owner(), initialOwner, 'Late SDK reply cannot resume expired session work');
      f.recover(owner);
      assert.equal((await f.run(operation)).user.id, 'owner-a');
      assert.equal(f.owner(), 'owner-a'); assert.equal(f.timers.size, 0);
    } finally { f.release({ data: { session: owner } }); }
  });
}
test('normal identity binds once, rejects another account, and clears deadline timers', async () => {
  const f = fixture(); f.recover(owner);
  assert.equal((await f.run('getLessonSession')).user.id, 'owner-a');
  f.recover(other);
  assert.equal(await f.run('getLessonSession'), null);
  assert.equal(await f.run('refreshLessonSession'), null);
  assert.equal(f.owner(), 'owner-a'); assert.equal(f.timers.size, 0);
});
test('refresh without a bound lesson owner remains denied without reading the SDK', async () => {
  const f = fixture();
  assert.equal(await f.run('refreshLessonSession'), null); assert.equal(f.timers.size, 0);
});
