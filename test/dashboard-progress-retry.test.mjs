import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const fn = source.slice(source.indexOf('async function refreshDashboardProgress('), source.indexOf('\nfunction updateDashboardActivity('));
const original = { access_token: 'owner-token', user: { id: 'owner-a' } };
const reply = status => ({ status, ok: status === 200, json: async () => ({ activities: [] }) });
const tick = () => new Promise(resolve => setImmediate(resolve));

function fixture() {
  let active = original, responder = () => reply(503), refreshes = 0;
  const requests = [], renders = [];
  const status = { children: [], _text: '', set textContent(value) { this._text = value; this.children = []; },
    get textContent() { return this._text; }, append(...children) { this.children.push(...children.filter(x => typeof x !== 'string')); } };
  const context = vm.createContext({ AbortController, setTimeout, clearTimeout,
    window: { toluxTestPrepProgress: { flushPending: async () => {} } },
    supabaseClient: { auth: { getSession: async () => ({ data: { session: active } }),
      refreshSession: async () => { refreshes++; active = { ...original, access_token: 'fresh-token' }; return { error: null }; } } },
    progressRefreshSequence: 0, syncPendingLessonProgress: async () => {},
    fetch: async (url, options) => { assert.equal(url, '/api/lesson-progress'); requests.push(options); return responder(); },
    renderDashboardProgress: (_activities, source) => { renders.push(source); status.textContent = source === 'account' ? 'Synced' : ''; },
    renderDeviceOnlyTestPrep() {}, readLocalLessonActivities: () => [],
    document: { querySelector: () => status, createElement(tag) {
      assert.equal(tag, 'button'); return { disabled: false, listeners: {},
        addEventListener(event, listener) { this.listeners[event] = listener; },
        click() { return this.listeners.click(); } };
    } }, console: { error() {} }
  });
  vm.runInContext(fn, context);
  return { context, status, requests, renders, get button() { return status.children[0]; },
    get refreshes() { return refreshes; }, respond: value => { responder = value; },
    session: value => { active = value; }, load: () => context.refreshDashboardProgress(original) };
}

test('unavailable account progress exposes a native, explicitly labeled retry button', async () => {
  const state = fixture(); await state.load();
  assert.match(state.status.textContent, /temporarily unavailable/);
  assert.equal(state.button.type, 'button');
  assert.equal(state.button.textContent, 'Retry account progress');
  assert.equal(state.button.disabled, false);
});

test('retry disables duplicate activation and clears on confirmed history recovery', async () => {
  const state = fixture(); await state.load(); const button = state.button;
  let finish; state.respond(() => new Promise(resolve => { finish = resolve; }));
  const pending = button.click(); await tick();
  assert.equal(button.disabled, true);
  await button.click(); assert.equal(state.requests.length, 2);
  finish(reply(200)); await pending;
  assert.deepEqual(state.renders, ['local', 'account']);
  assert.equal(state.status.children.length, 0);
  assert.equal(state.requests[1].headers.Authorization, 'Bearer owner-token');
});

test('failed retry restores one usable retry control with truthful fallback', async () => {
  const state = fixture(); await state.load(); const first = state.button;
  await first.click();
  assert.equal(state.status.children.length, 1);
  assert.notEqual(state.button, first);
  assert.equal(state.button.disabled, false);
  assert.match(state.status.textContent, /temporarily unavailable/);
});

test('a stale retry control cannot restart loading after a newer signed-out view', async () => {
  const state = fixture(); await state.load(); const button = state.button;
  await state.context.refreshDashboardProgress(null);
  await button.click();
  assert.equal(state.requests.length, 1);
  assert.equal(state.status.children.length, 0);
});

test('retry cannot load another account history after an unnoticed session switch', async () => {
  const state = fixture(); await state.load();
  state.session({ access_token: 'other-token', user: { id: 'owner-b' } });
  await state.button.click();
  assert.equal(state.requests.length, 1);
  assert.deepEqual(state.renders, ['local', 'local']);
  assert.match(state.status.textContent, /temporarily unavailable/);
});

test('retry preserves the single refreshed-token recovery path', async () => {
  const state = fixture(); await state.load();
  let calls = 0; state.respond(() => reply(++calls === 1 ? 401 : 200));
  await state.button.click();
  assert.equal(state.refreshes, 1);
  assert.deepEqual(state.requests.map(x => x.headers.Authorization), ['Bearer owner-token', 'Bearer owner-token', 'Bearer fresh-token']);
  assert.deepEqual(state.renders, ['local', 'account']);
});
