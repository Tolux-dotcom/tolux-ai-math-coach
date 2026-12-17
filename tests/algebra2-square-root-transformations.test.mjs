import test from "node:test";
import assert from "node:assert/strict";
import { transformationCount, transformationPractice, evaluateTransformation, transformationGraph, gradeTransformationValue, gradeTransformationEffect, effects } from "../public/algebra2-square-root-transformations.mjs";

test("all ten cases have the intended input, answer and deterministic graph effect",()=>{
  assert.equal(transformationCount,10);
  const expected = [
    [4,4,"vertical-stretch"],[4,-4,"vertical-reflection-stretch"],
    [4,5,"up"],[4,-1,"down"],[1,2,"horizontal-compression"],
    [-1,2,"horizontal-reflection-compression"],[6,2,"right"],[2,2,"left"],
    [4,1,"vertical-compression"],[16,2,"horizontal-stretch"]
  ];
  expected.forEach(([x,answer,effect],i)=>{
    const q=transformationPractice(i);
    assert.deepEqual([q.x,q.answer,q.effect],[x,answer,effect]);
    assert.deepEqual(q,transformationPractice(i+transformationCount));
    assert.equal(evaluateTransformation(q,x),answer);
    assert.equal(evaluateTransformation(q,q.c),q.d);
    assert.equal(evaluateTransformation(q,q.c-Math.sign(q.b)),null);
  });
});

test("all evaluation points and endpoints appear within the visible sampled graph",()=>{
  for(let i=0;i<transformationCount;i++){
    const q=transformationPractice(i);
    const {xLimit,yLimit,samples}=transformationGraph(q);
    assert.ok(xLimit>Math.abs(q.x));
    assert.ok(yLimit>Math.abs(q.answer));
    assert.ok(samples.some(([x,y])=>x===q.x&&y===q.answer),q.equation);
    assert.deepEqual(samples[0],[q.c,q.d]);
    for(const [x,y] of samples){
      assert.ok(Math.abs(x)<=xLimit&&Math.abs(y)<=yLimit);
      assert.ok(Math.abs(evaluateTransformation(q,x)-y)<1e-12);
    }
  }
});

test("numeric answer grading accepts equivalent fractions but rejects wrong and invalid answers",()=>{
  for(let i=0;i<transformationCount;i++){
    const q=transformationPractice(i);
    for(const response of [q.answer,String(q.answer),String(2*q.answer)+"/2"])
      assert.equal(gradeTransformationValue(q,response),true);
    for(const response of [q.answer+1,"","1/0",null,true])
      assert.equal(gradeTransformationValue(q,response),false);
  }
});

test("effect assessment offers unique valid choices and grades only the correct transformation",()=>{
  const positions=new Set();
  for(let i=0;i<transformationCount;i++){
    const q=transformationPractice(i);
    assert.equal(q.choices.length,4);
    assert.equal(new Set(q.choices).size,4);
    assert.ok(q.choices.every(choice=>Object.hasOwn(effects,choice)));
    positions.add(q.choices.indexOf(q.effect));
    for(const choice of q.choices) assert.equal(gradeTransformationEffect(q,choice),choice===q.effect);
    assert.equal(gradeTransformationEffect(q,""),false);
  }
  assert.equal(positions.size,4);
});

test("invalid inputs fail safely",()=>{
  for(const seed of [-1,1.5,Infinity,NaN]) assert.throws(()=>transformationPractice(seed),RangeError);
  assert.equal(evaluateTransformation({a:1,b:0,c:0,d:0},4),null);
  assert.equal(evaluateTransformation({a:1,b:1,c:0,d:0},Infinity),null);
});
