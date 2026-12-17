import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { transformationPractice } from "../public/algebra2-square-root-transformations.mjs";

class Element {
  constructor(tag){this.tag=tag;this.children=[];this.listeners={};this.attributes={};this.textContent="";this.value="";}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  setAttribute(key,value){this.attributes[key]=String(value);}
  addEventListener(name,fn){this.listeners[name]=fn;}
  focus(){}
  fire(name){this.listeners[name]({preventDefault(){}});}
  all(tag){return [ ...(this.tag===tag?[this]:[]), ...this.children.flatMap(child=>child.all(tag)) ];}
}

test("course page renders and cycles transformation questions, graph and both grading forms",async()=>{
  const catalog=JSON.parse(await readFile(new URL("../public/algebra2-course.json",import.meta.url),"utf8"));
  const status=new Element("p");
  const units=new Element("main");
  const oldDocument=globalThis.document;
  const oldFetch=globalThis.fetch;
  globalThis.document={querySelector:selector=>selector==="#courseStatus"?status:units,createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag)};
  globalThis.fetch=async url=>{
    assert.equal(url,"/algebra2-course.json");
    return {ok:true,json:async()=>catalog};
  };
  try {
    await import("../public/algebra2-course-page.js");
    assert.match(status.textContent,/48 content expectations/);
    const card=units.all("article").find(e=>e.all("h4").some(h=>h.textContent.includes("Square-root transformations")));
    assert.ok(card);
    const [graph]=card.all("svg");
    const [valueForm,effectForm]=card.all("form");
    const [input]=valueForm.all("input");
    const [select]=effectForm.all("select");
    const next=valueForm.all("button").find(b=>b.textContent==="Next transformation");
    const feedback=card.all("p").filter(p=>p.attributes.role==="status");
    assert.equal(feedback.length,2);
    for(let i=0;i<10;i++){
      const q=transformationPractice(i);
      assert.ok(graph.attributes["aria-label"].includes("x = "+q.x));
      assert.equal(select.children.length,5);
      input.value=String(q.answer+1);
      valueForm.fire("submit");
      assert.match(feedback[0].textContent,/Try again/);
      input.value=(q.answer*2)+"/2";
      valueForm.fire("submit");
      assert.equal(feedback[0].textContent,"Correct!");
      select.value=q.choices.find(c=>c!==q.effect);
      effectForm.fire("submit");
      assert.match(feedback[1].textContent,/Try again/);
      select.value=q.effect;
      effectForm.fire("submit");
      assert.match(feedback[1].textContent,/^Correct!/);
      next.fire("click");
      assert.equal(feedback[0].textContent,"");
      assert.equal(feedback[1].textContent,"");
      assert.equal(select.value,"");
      assert.equal(input.value,"");
    }
    assert.ok(graph.attributes["aria-label"].includes("x = 4"));
  } finally {
    if(oldDocument===undefined) delete globalThis.document; else globalThis.document=oldDocument;
    globalThis.fetch=oldFetch;
  }
});
