import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const files = ['a12a-help.js', 'a12b-help.js', 'batch5-help.js', 'batch6-help.js',
  'batch7-help.js', 'batch8-help.js', 'batch9-help.js', 'audit4-lesson-help.js', 'audit5-lesson-help.js'];
for (const file of files) {
  const source = fs.readFileSync(new URL(`../public/${file}`, import.meta.url), 'utf8');
  const moduleId = source.match(/['"](alg1-[^'"]+)['"]/)?.[1];
  for (const mode of ['connection', 'access', 'wrong', 'hint', 'alternate', 'mastery']) {
    test(`${file}: ${mode} feedback preserves its intended controls and disclosure`, async () => {
      const text = { connection: 'Connection problem Please check your connection and try again.',
        access: 'Unable to continue Access service temporarily unavailable. Please try again.',
        wrong: 'Not quite. Try again.', hint: 'Hint 3', alternate: 'Another way', mastery: 'Not quite. Try again.' }[mode];
      let markup = '', mutations = 0;
      const feedback = { textContent: text,
        querySelector(selector) { return selector === '.lesson-state-error > strong' && ['connection', 'access'].includes(mode)
          ? { textContent: mode === 'access' ? 'Unable to continue' : 'Connection problem' } : null; },
        insertAdjacentHTML(_position, html) { markup += html; mutations++; },
        set innerHTML(html) { markup = html; mutations++; } };
      const answer = { disabled: false }, check = { disabled: false }, next = { textContent: 'Next', style: { display: 'none' } };
      const nodes = { '#lessonFeedback': feedback, '#lessonStage': { textContent: mode === 'mastery' ? 'Mastery Check' : 'Guided Practice' },
        '#lessonAnswer': answer, '#submitLessonAnswer': check, '#nextLessonStep': next };
      const document = { readyState: 'complete', querySelector: selector => nodes[selector] || null,
        querySelectorAll: () => [{ textContent: 'fixture-item' }] };
      const item = { id: 'fixture-item', answer_key: 'synthetic-answer', solution_steps: [{ equation: 'synthetic-answer', explanation: 'Fixture only' }] };
      const context = vm.createContext({ document, location: { search: `?module=${moduleId}` }, window: { location: { search: `?module=${moduleId}` } },
        URLSearchParams, console, setTimeout: () => 0,
        MutationObserver: class { observe() {} disconnect() {} },
        fetch: async () => ({ ok: true, json: async () => ({ items: [item] }) }) });
      vm.runInContext(source, context);
      await new Promise(resolve => setImmediate(resolve));
      const disclose = !['connection', 'access', 'mastery'].includes(mode), lock = mode === 'wrong';
      assert.equal(markup.includes('synthetic-answer'), disclose);
      assert.equal(mutations > 0, disclose);
      assert.equal(answer.disabled, lock); assert.equal(check.disabled, lock);
      assert.equal(next.style.display, lock ? 'inline-block' : 'none');
      assert.equal(feedback.textContent, text);
    });
  }
}
