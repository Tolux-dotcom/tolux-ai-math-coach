import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  courseCatalogPath,
  findCourseModule,
  flattenCourseModules,
  validateCourseCatalog
} from "../public/course-core.mjs";
import { answersEquivalent, validateLessonModule } from "../public/lesson-core.mjs";
import { graphSamples } from "../public/algebra2-parent-functions.mjs";

const catalog = JSON.parse(
  await readFile(new URL("../public/algebra2-course.json", import.meta.url), "utf8")
);

test("Algebra 2 catalog validates all 48 content expectations", () => {
  const modules = flattenCourseModules(catalog);
  const standards = modules.map(module => module.teks[0]);

  assert.equal(catalog.course_id, "algebra-2");
  assert.equal(catalog.standards_framework, "TEKS §111.40");
  assert.equal(catalog.content_standard_count, 48);
  assert.equal(modules.length, 48);
  assert.equal(new Set(standards).size, 48);
  assert.ok(standards.every(code => /^A\.(?:[2-8]|1[12])[A-Z]$/.test(code)));
  assert.deepEqual(validateCourseCatalog(catalog), []);
});

test("Algebra 2 embeds the seven official process-standard codes", () => {
  assert.deepEqual(
    catalog.embedded_process_standards.map(standard => standard.teks),
    ["A.1A", "A.1B", "A.1C", "A.1D", "A.1E", "A.1F", "A.1G"]
  );
});

test("the first Algebra 2 module is available while unfinished modules stay planned", () => {
  const modules = flattenCourseModules(catalog);
  const firstModule = findCourseModule(catalog, "alg2-2a-parent-graphs-and-attributes");
  const secondModule = findCourseModule(catalog, "alg2-2b-write-and-graph-inverses");
  const remaining = modules.filter(module => ![firstModule.module_id, secondModule.module_id].includes(module.module_id));

  assert.equal(firstModule.teks[0], "A.2A");
  assert.equal(firstModule.status, "available");
  assert.equal(firstModule.lesson_path, "/algebra2-2a-parent-graphs-and-attributes.json");
  assert.deepEqual(firstModule.available_modes, ["lesson"]);
  assert.equal(secondModule.teks[0], "A.2B");
  assert.equal(secondModule.status, "available");
  assert.equal(secondModule.lesson_path, "/algebra2-2b-write-and-graph-inverses.json");
  assert.deepEqual(secondModule.available_modes, ["lesson"]);
  assert.ok(remaining.every(module => module.status === "planned"));
  assert.ok(remaining.every(module => module.available_modes.length === 0));
});

test("A.2B lesson validates inverse notation, reflection, and mastery", async () => {
  const lesson = JSON.parse(
    await readFile(new URL("../public/algebra2-2b-write-and-graph-inverses.json", import.meta.url), "utf8")
  );

  assert.deepEqual(validateLessonModule(lesson), []);
  assert.equal(lesson.items.length, 20);
  assert.ok(lesson.items.every(item => answersEquivalent(item.answer_key, item)));
  assert.equal(lesson.items.filter(item => item.type === "mastery_check").length, 5);
  assert.equal(lesson.inverse_graphs.length, 1);
  const visual = lesson.inverse_graphs[0];
  assert.deepEqual(visual.function_points.map(({x,y}) => [x,y]), visual.inverse_points.map(({x,y}) => [y,x]));
  assert.ok(visual.function_points.every(point => point.x >= visual.x_min && point.x <= visual.x_max && point.y >= visual.y_min && point.y <= visual.y_max));
});

test("A.2A lesson validates and includes every required lesson stage", async () => {
  const lesson = JSON.parse(
    await readFile(new URL("../public/algebra2-2a-parent-graphs-and-attributes.json", import.meta.url), "utf8")
  );

  assert.deepEqual(validateLessonModule(lesson), []);
  assert.equal(lesson.items.length, 20);
  assert.ok(lesson.items.every(item => answersEquivalent(item.answer_key, item)));
  assert.deepEqual(lesson.graph_families, [
    "squareRoot", "reciprocal", "cubic", "cubeRoot", "exponential",
    "exponential10", "exponentialE", "absolute", "logarithmic",
    "logarithmic10", "logarithmicE"
  ]);
  for (const family of lesson.graph_families) {
    assert.ok(graphSamples(family, -2, 2, 20).length >= 21);
  }
  assert.deepEqual(
    lesson.lesson_flow.map(stage => stage.type),
    ["prerequisite_diagnostic", "concept", "worked_examples", "guided_practice", "independent_practice", "mastery_check", "remediation_or_complete"]
  );
  assert.equal(courseCatalogPath(), "/algebra1-course.json");
  assert.equal(courseCatalogPath("algebra-2"), "/algebra2-course.json");
  assert.equal(courseCatalogPath("algebra-3"), null);
});

test("Algebra 2 preview page links the live module through the course-aware lesson route", async () => {
  const page = await readFile(new URL("../public/algebra2.html", import.meta.url), "utf8");
  const pageScript = await readFile(new URL("../public/algebra2-course-page.js", import.meta.url), "utf8");
  const lessonScript = await readFile(new URL("../public/lesson.js", import.meta.url), "utf8");

  assert.match(page, /public-auth-config\.js/);
  assert.match(page, /algebra2-course-page\.js/);
  assert.match(pageScript, /course: "algebra-2"/);
  assert.match(pageScript, /module: module\.module_id/);
  assert.match(lessonScript, /courseCatalogPath\(requestedCourse\)/);
  assert.match(lessonScript, /renderInverseGraphs\(lessonModule\.inverse_graphs\)/);
});
