// Child-process-only transport fixture. Never falls through to external fetch.
import { Server } from 'node:http';
const calls = [];
const violations = [];
const json = (value, status = 200) => new Response(JSON.stringify(value), {
  status, headers: { 'Content-Type': 'application/json' }
});
const listen = Server.prototype.listen;
Server.prototype.listen = function (...args) {
  this.once('listening', () => process.send?.({ kind: 'ready', port: this.address().port }));
  return listen.apply(this, args);
};
process.on('message', message => {
  if (message?.kind === 'snapshot') process.send?.({ kind: 'snapshot', calls, violations });
});
globalThis.fetch = async (input, options = {}) => {
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
  const method = (options.method || input?.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers || input?.headers);
  const call = { method, origin: url.origin, pathname: url.pathname,
    owner: url.searchParams.get('user_id'), authorization: headers.get('authorization'), apiKey: headers.get('apikey') };
  calls.push(call);
  if (url.origin !== 'https://server-access-qa.supabase.co' || method !== 'GET') {
    violations.push(call);
    throw new Error('Test fixture blocked an unexpected upstream URL or write.');
  }
  if (url.pathname === '/auth/v1/user') {
    const id = headers.get('authorization')?.replace('Bearer ', '');
    if (!['qa-free', 'qa-subscriber', 'qa-admin', 'qa-storage-fail'].includes(id)) {
      return json({ message: 'Invalid token', code: 'bad_jwt' }, 401);
    }
    return json({ id, aud: 'authenticated', role: 'authenticated',
      user_metadata: { is_subscriber: true, is_administrator: true } });
  }
  if (url.pathname === '/rest/v1/student_usage') {
    const id = url.searchParams.get('user_id')?.replace('eq.', '');
    if (id === 'qa-storage-fail') return json({ message: 'Synthetic storage unavailable' }, 500);
    return json([{ user_id: id, questions_used: 0, is_subscriber: id === 'qa-subscriber' }]);
  }
  if (url.pathname === '/rest/v1/growth_admins') return json([]);
  violations.push(call);
  throw new Error('Test fixture blocked an unexpected upstream path.');
};
