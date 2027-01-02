import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const server = read('server.mjs');
const app = read('public/app.js');
const index = read('public/index.html');
const robots = read('public/robots.txt');

test('browser and server validate sessions against the same Supabase project', () => {
  assert.match(app, /window\.TOLUX_PUBLIC_CONFIG\.url/);
  assert.match(server, /resolvePublicAuthConfig\(process\.env\)/);
  assert.match(server, /const supabaseAuth = createClient\(/);
  assert.match(server, /supabaseAuth\.auth\.getUser\(token\)/);
  assert.doesNotMatch(server, /supabaseAdmin\.auth\.getUser\(token\)/);
});

test('static launch page keeps Algebra 1A and 1B and links the Algebra 2 course before JavaScript runs', () => {
  assert.match(index, /Algebra 1A/);
  assert.match(index, /Modules 1–27/);
  assert.match(index, /Algebra 1B/);
  assert.match(index, /Modules 28–49/);
  assert.match(index, /Algebra 2 is here/);
  assert.match(index, /48 Texas topics mapped/);
  assert.match(index, /more still being added/);
  assert.doesNotMatch(index, /Algebra 2 is ready/);
  assert.match(index, /href="\/algebra2\.html">Open Algebra 2/);
});

test('public site has an explicit crawler policy', () => {
  assert.match(robots, /User-agent: \*/);
  assert.match(robots, /Allow: \//);
});
