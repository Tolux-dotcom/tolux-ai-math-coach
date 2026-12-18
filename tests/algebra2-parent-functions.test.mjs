import test from 'node:test';
import assert from 'node:assert/strict';
import {families,practice,grade,graphSamples,reciprocalIntervalEndpoints,gradeReciprocalIntervalMinimum} from '../public/algebra2-parent-functions.mjs';
test('parent function values and restricted domains',()=>{assert.equal(families.quadratic.evaluate(-3),9);assert.equal(families.squareRoot.evaluate(-1),null);assert.equal(families.reciprocal.evaluate(0),null);assert.equal(families.logarithmic.evaluate(0),null);assert.equal(families.cubeRoot.evaluate(-8),-2);});
test('Algebra 2 exponential and logarithmic bases include 2, 10, and e',()=>{assert.equal(families.exponential.evaluate(3),8);assert.equal(families.exponential10.evaluate(2),100);assert.ok(Math.abs(families.exponentialE.evaluate(1)-Math.E)<1e-12);assert.equal(families.logarithmic.evaluate(8),3);assert.equal(families.logarithmic10.evaluate(100),2);assert.ok(Math.abs(families.logarithmicE.evaluate(Math.E)-1)<1e-12);});
test('deterministic practice and grading',()=>{for(let i=0;i<91;i++){const q=practice(i);assert.deepEqual(q,practice(i));assert.ok(grade(q,String(q.answer)));assert.ok(!grade(q,''));assert.ok(!grade(q,q.answer+1));}});
test('reciprocal graph breaks at pole',()=>{assert.ok(graphSamples('reciprocal',-1,1,3).some(p=>p.y===null));});
test('every Algebra 2 parent family produces graph samples',()=>{for(const family of ['squareRoot','reciprocal','cubic','cubeRoot','exponential','exponential10','exponentialE','absolute','logarithmic','logarithmic10','logarithmicE'])assert.ok(graphSamples(family,-2,2,20).length>=21);});

test('equivalent numeric fractions and invalid responses',()=>{const q={answer:0.5};for(const a of ['1/2','2/4',' 1 / 2 ','5e-1',0.5])assert.ok(grade(q,a),String(a));for(const a of ['1/0','0/0','1/2/3','0x1','Infinity','0.6',null,true])assert.equal(grade(q,a),false,String(a));assert.ok(grade({answer:-0.75},'-3/4'));});

test('practice uses mathematical notation and valid signed inputs',()=>{const qs=Array.from({length:91},(_,i)=>practice(i));assert.ok(qs.some(q=>q.x<0));assert.ok(qs.some(q=>q.x===0));assert.ok(qs.every(q=>Number.isFinite(q.answer)&&q.prompt.includes('f(x) = ')));assert.ok(qs.filter(q=>q.family==='reciprocal').every(q=>q.x!==0));assert.ok(qs.filter(q=>q.family.startsWith('logarithmic')).every(q=>q.x>0));});

test('natural logarithm practice covers seven exact powers of e',()=>{const qs=Array.from({length:91},(_,i)=>practice(i)).filter(q=>q.family==='logarithmicE');assert.equal(qs.length,7);for(let i=0;i<7;i++){assert.ok(Math.abs(qs[i].answer-(i-3))<1e-12);assert.ok(qs[i].prompt.includes('e^('+(i-3)+')'));assert.ok(grade(qs[i],String(i-3)));}});

test('natural exponential accepts all seven correctly rounded answers',()=>{
 const qs=Array.from({length:91},(_,i)=>practice(i)).filter(q=>q.family==='exponentialE');
 assert.equal(qs.length,7);
 for(const q of qs){
  assert.ok(grade(q,q.answer.toFixed(10)),q.prompt);
  assert.equal(grade(q,0),false);
  assert.equal(grade(q,q.answer+1e-9),false);
 }
 assert.equal(grade({answer:0},'0.00000000001'),false);
});

test('reciprocal interval endpoints and minimum accept equivalent fractions',()=>{
 assert.deepEqual(reciprocalIntervalEndpoints(),[{x:1,y:1},{x:4,y:0.25}]);
 for(const a of ['1/4','2/8','0.25',0.25]) assert.equal(gradeReciprocalIntervalMinimum(a),true);
 for(const a of ['1','4','-1/4','1/0','',null]) assert.equal(gradeReciprocalIntervalMinimum(a),false);
});
