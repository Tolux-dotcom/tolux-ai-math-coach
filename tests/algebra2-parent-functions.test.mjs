import test from 'node:test';
import assert from 'node:assert/strict';
import {families,practice,grade,graphSamples} from '../public/algebra2-parent-functions.mjs';
test('parent function values and restricted domains',()=>{assert.equal(families.quadratic.evaluate(-3),9);assert.equal(families.squareRoot.evaluate(-1),null);assert.equal(families.reciprocal.evaluate(0),null);assert.equal(families.logarithmic.evaluate(0),null);assert.equal(families.cubeRoot.evaluate(-8),-2);});
test('deterministic practice and grading',()=>{for(let i=0;i<45;i++){const q=practice(i);assert.deepEqual(q,practice(i));assert.ok(grade(q,String(q.answer)));assert.ok(!grade(q,''));assert.ok(!grade(q,q.answer+1));}});
test('reciprocal graph breaks at pole',()=>{assert.ok(graphSamples('reciprocal',-1,1,3).some(p=>p.y===null));});
