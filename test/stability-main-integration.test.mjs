import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('standard commands retain progress and Algebra 2 checks and both test directories', () => {
  const { scripts } = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  for (const path of ['diagnostic-progress.mjs', 'practice-progress.mjs', 'assessment-progress.js',
    'algebra2-parent-functions.mjs', 'algebra2-course-page.js', 'algebra2-square-root-transformations.mjs']) {
    assert.ok(scripts.check.includes(`node --check public/${path}`), path);
  }
  assert.ok(scripts.test.includes("'test/**/*.test.mjs'"));
  assert.ok(scripts.test.includes("'tests/**/*.test.mjs'"));
});

test('lesson keeps diagnostic persistence and reciprocal helpers as real resolvable imports', async () => {
  const source = fs.readFileSync(new URL('../public/lesson.js', import.meta.url), 'utf8');
  const imports = [...source.matchAll(/import\s*\{([^}]+)\}\s*from\s*["']([^"']+)["']/g)];
  for (const [path, required] of [
    ['./diagnostic-progress.mjs', ['buildDiagnosticProgressReport', 'persistDiagnosticProgress', 'summarizeDiagnosticReadiness']],
    ['./practice-progress.mjs', ['persistPracticeCompletion']],
    ['./algebra2-parent-functions.mjs', ['graphSamples', 'gradeReciprocalIntervalMinimum', 'reciprocalInterval', 'reciprocalIntervalEndpoints']]
  ]) {
    const entry = imports.find(match => match[2] === path);
    assert.ok(entry, path);
    const names = entry[1].split(',').map(name => name.trim());
    const exports = await import(new URL('../public/' + path.slice(2), import.meta.url));
    for (const name of required) {
      assert.ok(names.includes(name), `${path}: ${name}`);
      assert.notEqual(exports[name], undefined, name);
    }
  }
});
