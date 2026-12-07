import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { gradeAlgebra2Answer } from '../public/algebra2-grader.mjs';
import { answersEquivalent } from '../public/lesson-core.mjs';
import { findCourseModule } from '../public/course-core.mjs';

const readJson = url => JSON.parse(readFileSync(url, 'utf8'));
const publicDir = new URL('../public/', import.meta.url);
const catalog = readJson(new URL('algebra2-course.json', publicDir));
const lessons = readdirSync(publicDir).filter(file => /^algebra2-[2-8][a-z]-.*\.json$/.test(file))
  .map(file => readJson(new URL(file, publicDir)));
const byId = new Map(lessons.flatMap(lesson => lesson.items.map(item => [item.id, item])));
const probes = readJson(new URL('./fixtures/algebra2-grading-regressions.json', import.meta.url));

test('all 48 lessons remain available and all 960 stored keys and alternatives are recognized', () => {
  assert.equal(lessons.length, 48);
  assert.equal(byId.size, 960);
  for (const mod of lessons) {
    assert.ok(findCourseModule(catalog, mod.module_id)?.available_modes.includes('lesson'), mod.module_id);
    for (const item of mod.items) {
      for (const key of [item.answer_key, ...(item.accepted_answers || [])]) {
        assert.equal(gradeAlgebra2Answer(key, item), true, item.id + ': ' + key);
      }
    }
  }
});

test('every reproducible grading probe in the audit has the expected result', () => {
  assert.equal(probes.length, 301);
  for (const { id, input, expected } of probes) {
    assert.ok(byId.has(id), id);
    assert.equal(gradeAlgebra2Answer(input, byId.get(id)), expected, id + ': ' + input);
  }
});

test('corrected content and the scope of the Algebra 2 grader', () => {
  for (const [id, correct, wrong] of [
    ['A3E-D01', '3x+2y<=18', 'yes'],
    ['A6D-M05', '2', '3'],
    ['A8B-P02', 'upward', 'downward'],
    ['A2A-M01', '{x∈ℝ | x≠0}', 'all real numbers'],
    ['A7B-M03', '-2x^2-6x-2', '-2x2-6x-2'],
  ]) {
    assert.equal(gradeAlgebra2Answer(correct, byId.get(id)), true, id);
    assert.equal(gradeAlgebra2Answer(wrong, byId.get(id)), false, id);
  }
  assert.equal(gradeAlgebra2Answer('y=3', {answer_key:'x=3'}), false);
  assert.equal(gradeAlgebra2Answer('1 2', {answer_key:'12'}), false);
  assert.equal(gradeAlgebra2Answer('(2,1)', {answer_key:'(1,2)'}), false);
  assert.equal(gradeAlgebra2Answer('1/2', {answer_key:'0.5'}), true);
  assert.equal(byId.get('A8B-L02').answer_key, '18');
  assert.match(byId.get('A4D-P01').prompt, /x²\+6x\+5/);
  assert.match(byId.get('A4D-P02').prompt, /2x²\+8x\+1/);
  assert.match(byId.get('A6I-P02').reference_problem, /x−1/);
  assert.equal(answersEquivalent('x=6', {answer_key:'6'}), true);
  const entry = readFileSync(new URL('lesson.js', publicDir), 'utf8');
  assert.match(entry, /lessonModule\?\.course === "Algebra 2" \? gradeAlgebra2Answer : answersEquivalent/);
  assert.match(entry, /displayText\(item\.reference_problem\)/);
});
