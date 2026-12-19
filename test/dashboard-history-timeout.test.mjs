import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const fn = source.slice(source.indexOf('async function refreshDashboardProgress('), source.indexOf('\nfunction updateDashboardActivity('));
const session = { access_token: 'owner-token', user: { id: 'owner-a' } };
const success = () => ({ status: 200, ok: true, json: async () => ({ activities: [{ module_id: 'test-prep-quick-check' }] }) });

function fixture(fetchImpl) {
  const timers = new Map(), requests = [], renders = [];
  let next = 0, refreshes = 0;
  const status = { textContent: '', append() {} };
  const storage = new Map([['owned-pending', 'keep-intact']]);
  const context = vm.createContext({
    AbortController,
    setTimeout(callback, delay) { assert.equal(delay, 15000); timers.set(++next, callback); return next; },
    clearTimeout(id) { timers.delete(id); },
    window: { toluxTestPrepProgress: { flushPending: async () => {} } },
    supabaseClient: { auth: { getSession: async () => ({ data: { session } }),
      refreshSession: async () => { refreshes++; return { error: null }; } } },
    syncPendingLessonProgress: async () => {},
    fetch: async (url, options) => { assert.equal(url, '/api/lesson-progress'); requests.push(options); return fetchImpl(options); },
    progressRefreshSequence: 0,
    renderDashboardProgress: (_activities, source) => renders.push(source),
    renderDeviceOnlyTestPrep: () => {}, readLocalLessonActivities: () => [],
    localStorage: { getItem: key => storage.get(key), setItem() { throw Error('Unexpected storage write'); },
      removeItem() { throw Error('Unexpected storage removal'); } },
    document: { querySelector: () => status, createElement: () => ({ addEventListener() {} }) }, console: { error() {} }
  });
  vm.runInContext(fn, context);
  return { context, requests, renders, status, timers, storage, get refreshes() { return refreshes; },
    expire() { assert.equal(timers.size, 1, 'Dashboard operation must have a 15-second deadline'); [...timers.values()][0](); } };
}
const tick = () => new Promise(resolve => setImmediate(resolve));

for (const phase of ['headers', 'body']) {
  test(`stalled history ${phase} aborts, ignores late data, and permits a fresh read`, async () => {
    let finish, recovered = false;
    const state = fixture(() => recovered ? success() : phase === 'headers'
      ? new Promise(resolve => { finish = resolve; })
      : { status: 200, ok: true, json: () => new Promise(resolve => { finish = resolve; }) });
    const pending = state.context.refreshDashboardProgress(session);
    await tick();
    state.expire(); await pending;
    assert.equal(state.requests[0].signal.aborted, true);
    assert.deepEqual(state.renders, ['local']);
    assert.match(state.status.textContent, /temporarily unavailable/);
    assert.equal(state.timers.size, 0);
    finish(phase === 'headers' ? success() : { activities: [{ module_id: 'late-record' }] });
    await tick();
    assert.deepEqual(state.renders, ['local'], 'Late data cannot overwrite fallback');
    assert.deepEqual([...state.storage], [['owned-pending', 'keep-intact']]);
    recovered = true;
    await state.context.refreshDashboardProgress(session);
    assert.deepEqual(state.renders, ['local', 'account']);
    assert.equal(state.requests[1].headers.Authorization, 'Bearer owner-token');
    assert.equal(state.timers.size, 0);
  });
}

test('401 refresh does not await an unusable response body', async () => {
  let calls = 0;
  const state = fixture(() => ++calls === 1
    ? { status: 401, ok: false, json() { throw Error('401 body must not block refresh'); } } : success());
  await state.context.refreshDashboardProgress(session);
  assert.equal(state.refreshes, 1);
  assert.equal(calls, 2);
  assert.deepEqual(state.renders, ['account']);
  assert.equal(state.timers.size, 0);
});

for (const fault of ['network', 'malformed']) {
  test(`${fault} history failure clears the read timer and shows truthful fallback`, async () => {
    const state = fixture(() => {
      if (fault === 'network') throw Error('Offline');
      return { status: 200, ok: true, json: async () => { throw SyntaxError('Not JSON'); } };
    });
    await state.context.refreshDashboardProgress(session);
    assert.deepEqual(state.renders, ['local']);
    assert.match(state.status.textContent, /temporarily unavailable/);
    assert.equal(state.timers.size, 0);
  });
}

test('successful history read clears its timer without aborting', async () => {
  const state = fixture(success);
  await state.context.refreshDashboardProgress(session);
  assert.deepEqual(state.renders, ['account']);
  assert.equal(state.timers.size, 0);
  assert.equal(state.requests[0].signal.aborted, false);
});

test('an old timed-out history read cannot replace the newer signed-out view', async () => {
  const state = fixture(() => new Promise(() => {}));
  const pending = state.context.refreshDashboardProgress(session);
  await tick();
  await state.context.refreshDashboardProgress(null);
  state.expire(); await pending;
  assert.deepEqual(state.renders, ['local']);
  assert.equal(state.status.textContent, '');
});

for (const lookup of [1, 2, 3, 4]) {
  test(`stalled dashboard session lookup ${lookup} stops safely and ignores late identity`, async () => {
    let calls = 0, finish;
    const state = fixture(() => lookup === 4 && state.requests.length === 1
      ? { status: 401, ok: false } : success());
    const auth = state.context.supabaseClient.auth;
    const original = auth.getSession;
    auth.getSession = () => ++calls === lookup ? new Promise(resolve => { finish = resolve; }) : original();
    const pending = state.context.refreshDashboardProgress(session);
    await tick();
    state.expire(); await pending;
    assert.deepEqual(state.renders, ['local']);
    assert.match(state.status.textContent, /temporarily unavailable/);
    const sent = state.requests.length;
    assert.equal(sent, lookup < 3 ? 0 : lookup === 3 ? 1 : 2);
    finish({ data: { session: { access_token: 'other-token', user: { id: 'other-owner' } } } });
    await tick();
    assert.equal(state.requests.length, sent, 'Late session cannot issue another history request');
    assert.deepEqual(state.renders, ['local']);
    assert.deepEqual([...state.storage], [['owned-pending', 'keep-intact']]);
    assert.equal(state.timers.size, 0);
    auth.getSession = original;
    await state.context.refreshDashboardProgress(session);
    assert.deepEqual(state.renders, ['local', 'account']);
  });
}

test('stalled dashboard token refresh cannot retry after its deadline', async () => {
  let finish, requests = 0;
  const state = fixture(() => ++requests === 1 ? { status: 401, ok: false } : success());
  state.context.supabaseClient.auth.refreshSession = () => new Promise(resolve => { finish = resolve; });
  const pending = state.context.refreshDashboardProgress(session);
  await tick(); state.expire(); await pending;
  assert.deepEqual(state.renders, ['local']);
  assert.equal(requests, 1);
  finish({ error: null }); await tick();
  assert.equal(requests, 1);
  assert.deepEqual(state.renders, ['local']);
  assert.equal(state.timers.size, 0);
  await state.context.refreshDashboardProgress(session);
  assert.deepEqual(state.renders, ['local', 'account']);
});

for (const fault of ['error', 'exception']) {
  test(`session ${fault} clears the dashboard auth deadline and uses fallback`, async () => {
    const state = fixture(success);
    state.context.supabaseClient.auth.getSession = async () => {
      if (fault === 'exception') throw Error('Session unavailable');
      return { data: { session: null }, error: Error('Session unavailable') };
    };
    await state.context.refreshDashboardProgress(session);
    assert.deepEqual(state.renders, ['local']);
    assert.equal(state.requests.length, 0);
    assert.equal(state.timers.size, 0);
  });
}

test('token-refresh failure clears the dashboard auth deadline without another request', async () => {
  const state = fixture(() => ({ status: 401, ok: false }));
  state.context.supabaseClient.auth.refreshSession = async () => ({ error: Error('Refresh unavailable') });
  await state.context.refreshDashboardProgress(session);
  assert.deepEqual(state.renders, ['local']);
  assert.equal(state.requests.length, 1);
  assert.equal(state.timers.size, 0);
});

test('integration: unconfirmed auth timeout cannot hang again in owner-only fallback', async () => {
  const state = fixture(success); let lookups = 0; const owners = [];
  state.context.readLocalLessonActivities = owner => { owners.push(owner); return []; };
  state.context.supabaseClient.auth.getSession = () => { lookups++; return new Promise(() => {}); };
  const pending = state.context.refreshDashboardProgress(session);
  await tick(); state.expire(); await pending;
  assert.equal(lookups, 1);
  assert.equal(state.requests.length, 0);
  assert.deepEqual(owners, [null], 'Unavailable identity cannot expose an owned local record');
  assert.deepEqual(state.renders, ['local']);
  assert.equal(state.timers.size, 0);
});

test('integration: fallback identity lookup is bounded and ignores a late other account', async () => {
  const state = fixture(() => ({ status: 503, ok: false, json: async () => ({}) }));
  let lookups = 0, finish; const owners = [];
  state.context.readLocalLessonActivities = owner => { owners.push(owner); return []; };
  state.context.supabaseClient.auth.getSession = () => ++lookups === 3
    ? new Promise(resolve => { finish = resolve; }) : Promise.resolve({ data: { session } });
  const pending = state.context.refreshDashboardProgress(session);
  await tick(); state.expire(); await pending;
  assert.deepEqual(owners, [null]);
  assert.deepEqual(state.renders, ['local']);
  finish({ data: { session: { access_token: 'other-token', user: { id: 'other-owner' } } } });
  await tick();
  assert.deepEqual(owners, [null]);
  assert.equal(state.requests.length, 1);
  assert.equal(state.timers.size, 0);
});
