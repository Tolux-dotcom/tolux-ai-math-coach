import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const publicRoot = new URL('../public/', import.meta.url);
const html = readFileSync(new URL('lesson.html', publicRoot), 'utf8');

test('every local lesson HTML script parses, including optional graph overlays', () => {
  const scripts = [...html.matchAll(/<script[^>]*src="\/(.*?)"/g)]
    .map(match => match[1]).filter(path => path !== 'public-auth-config.js');
  assert.ok(scripts.includes('audit4-visual.js'));
  for (const path of scripts) {
    assert.doesNotThrow(() => execFileSync(process.execPath,
      ['--check', fileURLToPath(new URL(path, publicRoot))], { stdio: 'pipe' }), path);
  }
});

test('downward quadratic overlay keeps vertex (-1, 3) and correct symmetry', () => {
  const source = readFileSync(new URL('audit4-visual.js', publicRoot), 'utf8');
  const expression = source.match(/const down=`<path d="\$\{pathFor\(x=>(.*?)\)\}/)?.[1];
  assert.ok(expression, 'Test the actual rendered curve expression');
  const y = new Function('x', `return ${expression};`);
  for (const [x, expected] of [[-3, -1], [-2, 2], [-1, 3], [0, 2], [1, -1]]) {
    assert.equal(y(x), expected);
  }
});
