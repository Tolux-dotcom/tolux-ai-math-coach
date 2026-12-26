import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

const root = new URL('../', import.meta.url);
const upstreamFixture = new URL('./fixtures/full-access-upstream.mjs', import.meta.url);

async function startServer(configuration = 'ready') {
  // Explicit whitelist: never inherit production credentials or environment files.
  const env = { PATH: process.env.PATH, PORT: '0',
    SUPABASE_AUTH_URL: 'https://server-access-qa.supabase.co',
    SUPABASE_URL: configuration === 'mismatch' ? 'https://wrong-project.supabase.co' : 'https://server-access-qa.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_dummy', GROWTH_ADMIN_USER_IDS: 'qa-admin' };
  if (configuration !== 'missing-key') env.SUPABASE_SERVICE_ROLE_KEY = 'dummy-server-key';
  const child = spawn(process.execPath, ['--import', upstreamFixture.href, 'server.mjs'], {
    cwd: root, env, stdio: ['ignore', 'pipe', 'pipe', 'ipc']
  });
  let diagnostics = '';
  child.stderr.on('data', data => { diagnostics = (diagnostics + data).slice(-2000); });
  async function stop() {
    if (child.exitCode !== null || child.signalCode !== null) return;
    const exited = once(child, 'exit');
    child.kill();
    await exited;
  }
  try {
    const port = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Server startup timeout: ${diagnostics}`)), 10000);
      child.once('error', error => { clearTimeout(timer); reject(error); });
      child.once('exit', code => { clearTimeout(timer); reject(new Error(`Server exited ${code}: ${diagnostics}`)); });
      child.on('message', message => {
        if (message?.kind === 'ready') { clearTimeout(timer); resolve(message.port); }
      });
    });
    async function snapshot() {
      const response = new Promise((resolve, reject) => {
        const timer = setTimeout(() => { child.off('message', receive); reject(new Error('Fixture snapshot timeout')); }, 5000);
        function receive(message) {
          if (message?.kind !== 'snapshot') return;
          clearTimeout(timer); child.off('message', receive); resolve(message);
        }
        child.on('message', receive);
      });
      child.send({ kind: 'snapshot' });
      return response;
    }
    return { stop, snapshot, url: `http://127.0.0.1:${port}/api/test-prep/full-access` };
  } catch (error) { await stop(); throw error; }
}

async function check(state, token, expectedStatus) {
  const before = await state.snapshot();
  const response = await fetch(state.url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}, signal: AbortSignal.timeout(10000)
  });
  const body = await response.json();
  assert.equal(response.status, expectedStatus);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(body.allowed, expectedStatus === 200);
  const after = await state.snapshot();
  assert.deepEqual(after.violations, [], 'No external fetch/write or unrecognized upstream call is permitted');
  const calls = after.calls.slice(before.calls.length);
  if (!token) assert.deepEqual(calls, []);
  else {
    assert.equal(calls[0].pathname, '/auth/v1/user', 'Server must validate token before reading entitlement');
    assert.equal(calls[0].authorization, `Bearer ${token}`);
    assert.equal(calls[0].apiKey, 'sb_publishable_dummy');
    for (const call of calls.slice(1)) {
      assert.equal(call.owner, `eq.${token}`, 'Entitlement lookup must use the verified user ID');
      assert.equal(call.apiKey, 'dummy-server-key');
      assert.equal(call.method, 'GET');
    }
  }
  return { body, calls };
}

test('Full Simulation real server/SDK HTTP access decisions remain fail-closed', async t => {
  const state = await startServer();
  try {
    await t.test('missing bearer does not call upstream', () => check(state, null, 401));
    await t.test('invalid token never reads privileged entitlement', async () => {
      assert.equal((await check(state, 'invalid-token', 401)).calls.length, 1);
    });
    await t.test('free account cannot self-upgrade via user metadata', async () => {
      const { body, calls } = await check(state, 'qa-free', 403);
      assert.equal(body.upgradeRequired, true);
      assert.deepEqual(calls.map(call => call.pathname), ['/auth/v1/user', '/rest/v1/student_usage', '/rest/v1/growth_admins']);
    });
    await t.test('database subscriber receives access', async () => {
      assert.deepEqual((await check(state, 'qa-subscriber', 200)).body, { allowed: true, isSubscriber: true });
    });
    await t.test('existing server-configured administrator contract is preserved', async () => {
      assert.deepEqual((await check(state, 'qa-admin', 200)).body, { allowed: true, isSubscriber: false, isAdministrator: true });
    });
    await t.test('unavailable entitlement fails closed', async () => {
      const { body } = await check(state, 'qa-storage-fail', 503);
      assert.equal(body.error, 'Full Simulation access cannot be verified right now.');
    });
  } finally { await state.stop(); }
  for (const configuration of ['missing-key', 'mismatch']) {
    await t.test(`${configuration} validates identity but never reads privileged storage`, async () => {
      const isolated = await startServer(configuration);
      try { assert.equal((await check(isolated, 'qa-subscriber', 503)).calls.length, 1); }
      finally { await isolated.stop(); }
    });
  }
});
