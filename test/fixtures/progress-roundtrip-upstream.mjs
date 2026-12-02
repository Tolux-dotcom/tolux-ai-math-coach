// Child-only synthetic Auth/PostgREST transport. No external fetch fallback.
import { Server } from 'node:http';
const owners = {
  'token-a': '123e4567-e89b-42d3-a456-426614174001',
  'token-b': '123e4567-e89b-42d3-a456-426614174002'
};
const rows = new Map(), calls = [], violations = [];
let failWrites = false;
const json = (value, status = 200) => new Response(JSON.stringify(value), {
  status, headers: { 'Content-Type': 'application/json' }
});
const listen = Server.prototype.listen;
Server.prototype.listen = function (...args) {
  this.once('listening', () => process.send?.({ kind: 'ready', port: this.address().port }));
  return listen.apply(this, args);
};
process.on('message', message => {
  if (message?.kind === 'control') {
    failWrites = Boolean(message.failWrites);
    process.send?.({ kind: 'control', rows: [...rows.values()], calls, violations });
  }
});
globalThis.fetch = async (input, options = {}) => {
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
  const method = (options.method || input?.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers || input?.headers);
  const owner = url.searchParams.get('user_id')?.replace('eq.', '');
  const call = { method, path: url.pathname, owner, key: headers.get('apikey') };
  calls.push(call);
  const reject = () => { violations.push(call); throw new Error('Unexpected synthetic upstream request'); };
  if (url.origin !== 'https://progress-roundtrip-qa.supabase.co') return reject();
  if (url.pathname === '/auth/v1/user' && method === 'GET' && call.key === 'sb_publishable_dummy') {
    const id = owners[headers.get('authorization')?.replace('Bearer ', '')];
    return id ? json({ id, aud: 'authenticated', role: 'authenticated' })
      : json({ message: 'Invalid token', code: 'bad_jwt' }, 401);
  }
  if (call.key !== 'dummy-server-key') return reject();
  if (url.pathname === '/rest/v1/student_usage' && method === 'GET' && Object.values(owners).includes(owner)) {
    return json([{ user_id: owner, questions_used: 0, is_subscriber: true }]);
  }
  if (url.pathname === '/rest/v1/growth_admins' && method === 'GET') return json([]);
  if (url.pathname !== '/rest/v1/lesson_completions') return reject();
  if (method === 'POST') {
    const row = JSON.parse(options.body);
    if (!Object.values(owners).includes(row.user_id) ||
        url.searchParams.get('on_conflict') !== 'user_id,client_completion_id' ||
        !headers.get('prefer')?.includes('resolution=merge-duplicates')) return reject();
    if (failWrites) return json({ message: 'Synthetic write failure' }, 500);
    rows.set(`${row.user_id}:${row.client_completion_id}`, row);
    // Match the real server projection: do not expose user_id or updated_at.
    const { user_id, updated_at, ...activity } = row;
    return json(activity);
  }
  if (method === 'GET' && Object.values(owners).includes(owner)) {
    let selected = [...rows.values()].filter(row => row.user_id === owner);
    if (url.searchParams.has('module_id')) selected = selected.filter(row => row.module_id.startsWith('test-prep-'));
    selected.sort((a, b) => Date.parse(b.completed_at) - Date.parse(a.completed_at));
    return json(selected.slice(0, Number(url.searchParams.get('limit')) || 25).map(row => {
      const { user_id, updated_at, ...activity } = row;
      return activity;
    }));
  }
  return reject();
};
