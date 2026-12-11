import {readFile} from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";
import {graphSamples, gradeReciprocalIntervalMinimum, reciprocalIntervalEndpoints} from "../public/algebra2-parent-functions.mjs";
import {selectStageItems} from "../public/lesson-core.mjs";

test("A.2A graph exercise appears in independent practice with correctly evaluated endpoints", async () => {
  const lesson = JSON.parse(await readFile(new URL("../public/algebra2-2a-parent-graphs-and-attributes.json", import.meta.url)));
  const item = selectStageItems(lesson, "independent_practice").find(i => i.id === "A2A-P04");
  assert.equal(item.parent_graph_exercise, "reciprocal_interval");
  assert.deepEqual(reciprocalIntervalEndpoints(), [{x:1,y:1},{x:4,y:0.25}]);
  assert.ok(graphSamples("reciprocal", -5, 5, 119).some(p => p.x === 0 && p.y === null));
  for (const answer of [item.answer_key, ...item.accepted_answers, "2/8", " .25 "]) {
    assert.equal(gradeReciprocalIntervalMinimum(answer), true, answer);
  }
  for (const answer of ["1", "4", "0", "-1/4", "1/0", "0.24", "1/4 and 1"]) {
    assert.equal(gradeReciprocalIntervalMinimum(answer), false, answer);
  }
});
