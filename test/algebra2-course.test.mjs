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

const nextAlgebra2Batch = [
  {
    "module_id": "alg2-3b-solve-three-variable-linear-systems",
    "teks": "A.3B",
    "filename": "algebra2-3b-solve-three-variable-linear-systems.json"
  },
  {
    "module_id": "alg2-3c-solve-linear-quadratic-systems",
    "teks": "A.3C",
    "filename": "algebra2-3c-solve-linear-quadratic-systems.json"
  },
  {
    "module_id": "alg2-3d-evaluate-nonlinear-system-solutions",
    "teks": "A.3D",
    "filename": "algebra2-3d-evaluate-nonlinear-system-solutions.json"
  },
  {
    "module_id": "alg2-3e-model-linear-inequality-systems",
    "teks": "A.3E",
    "filename": "algebra2-3e-model-linear-inequality-systems.json"
  },
  {
    "module_id": "alg2-3f-solve-linear-inequality-systems",
    "teks": "A.3F",
    "filename": "algebra2-3f-solve-linear-inequality-systems.json"
  },
  {
    "module_id": "alg2-3g-interpret-feasible-solutions",
    "teks": "A.3G",
    "filename": "algebra2-3g-interpret-feasible-solutions.json"
  },
  {
    "module_id": "alg2-4a-quadratics-from-three-points",
    "teks": "A.4A",
    "filename": "algebra2-4a-quadratics-from-three-points.json"
  },
  {
    "module_id": "alg2-4b-parabolas-from-geometric-attributes",
    "teks": "A.4B",
    "filename": "algebra2-4b-parabolas-from-geometric-attributes.json"
  },
  {
    "module_id": "alg2-4c-square-root-transformations",
    "teks": "A.4C",
    "filename": "algebra2-4c-square-root-transformations.json"
  },
  {
    "module_id": "alg2-4d-convert-to-vertex-form",
    "teks": "A.4D",
    "filename": "algebra2-4d-convert-to-vertex-form.json"
  }
];

const thirdAlgebra2Batch = [
  {
    "module_id": "alg2-4e-fit-quadratic-and-square-root-models",
    "teks": "A.4E",
    "filename": "algebra2-4e-fit-quadratic-and-square-root-models.json"
  },
  {
    "module_id": "alg2-4f-solve-quadratic-and-square-root-equations",
    "teks": "A.4F",
    "filename": "algebra2-4f-solve-quadratic-and-square-root-equations.json"
  },
  {
    "module_id": "alg2-4g-check-extraneous-radical-solutions",
    "teks": "A.4G",
    "filename": "algebra2-4g-check-extraneous-radical-solutions.json"
  },
  {
    "module_id": "alg2-4h-solve-quadratic-inequalities",
    "teks": "A.4H",
    "filename": "algebra2-4h-solve-quadratic-inequalities.json"
  },
  {
    "module_id": "alg2-5a-transform-exponential-and-logarithmic-graphs",
    "teks": "A.5A",
    "filename": "algebra2-5a-transform-exponential-and-logarithmic-graphs.json"
  },
  {
    "module_id": "alg2-5b-model-exponential-and-logarithmic-relationships",
    "teks": "A.5B",
    "filename": "algebra2-5b-model-exponential-and-logarithmic-relationships.json"
  },
  {
    "module_id": "alg2-5c-convert-exponential-and-logarithmic-forms",
    "teks": "A.5C",
    "filename": "algebra2-5c-convert-exponential-and-logarithmic-forms.json"
  },
  {
    "module_id": "alg2-5d-solve-exponential-and-logarithmic-equations",
    "teks": "A.5D",
    "filename": "algebra2-5d-solve-exponential-and-logarithmic-equations.json"
  },
  {
    "module_id": "alg2-5e-check-logarithmic-solutions",
    "teks": "A.5E",
    "filename": "algebra2-5e-check-logarithmic-solutions.json"
  },
  {
    "module_id": "alg2-6a-cubic-and-cube-root-transformations",
    "teks": "A.6A",
    "filename": "algebra2-6a-cubic-and-cube-root-transformations.json"
  }
];

const fourthAlgebra2Batch = [
  {
    "module_id": "alg2-6b-solve-cube-root-equations",
    "teks": "A.6B",
    "filename": "algebra2-6b-solve-cube-root-equations.json"
  },
  {
    "module_id": "alg2-6c-absolute-value-transformations",
    "teks": "A.6C",
    "filename": "algebra2-6c-absolute-value-transformations.json"
  },
  {
    "module_id": "alg2-6d-model-absolute-value-equations",
    "teks": "A.6D",
    "filename": "algebra2-6d-model-absolute-value-equations.json"
  },
  {
    "module_id": "alg2-6e-solve-absolute-value-equations",
    "teks": "A.6E",
    "filename": "algebra2-6e-solve-absolute-value-equations.json"
  },
  {
    "module_id": "alg2-6f-solve-absolute-value-inequalities",
    "teks": "A.6F",
    "filename": "algebra2-6f-solve-absolute-value-inequalities.json"
  },
  {
    "module_id": "alg2-6g-reciprocal-graph-transformations",
    "teks": "A.6G",
    "filename": "algebra2-6g-reciprocal-graph-transformations.json"
  },
  {
    "module_id": "alg2-6h-model-rational-equations",
    "teks": "A.6H",
    "filename": "algebra2-6h-model-rational-equations.json"
  },
  {
    "module_id": "alg2-6i-solve-rational-equations",
    "teks": "A.6I",
    "filename": "algebra2-6i-solve-rational-equations.json"
  },
  {
    "module_id": "alg2-6j-check-rational-solutions",
    "teks": "A.6J",
    "filename": "algebra2-6j-check-rational-solutions.json"
  },
  {
    "module_id": "alg2-6k-rational-asymptotes-and-restrictions",
    "teks": "A.6K",
    "filename": "algebra2-6k-rational-asymptotes-and-restrictions.json"
  }
];

const fifthAlgebra2Batch = [
  {
    "module_id": "alg2-6l-inverse-variation",
    "teks": "A.6L",
    "filename": "algebra2-6l-inverse-variation.json"
  },
  {
    "module_id": "alg2-7a-complex-arithmetic",
    "teks": "A.7A",
    "filename": "algebra2-7a-complex-arithmetic.json"
  },
  {
    "module_id": "alg2-7b-polynomial-arithmetic",
    "teks": "A.7B",
    "filename": "algebra2-7b-polynomial-arithmetic.json"
  },
  {
    "module_id": "alg2-7c-polynomial-division",
    "teks": "A.7C",
    "filename": "algebra2-7c-polynomial-division.json"
  },
  {
    "module_id": "alg2-7d-linear-factors-of-cubic-and-quartic-functions",
    "teks": "A.7D",
    "filename": "algebra2-7d-linear-factors-of-cubic-and-quartic-functions.json"
  },
  {
    "module_id": "alg2-7e-advanced-polynomial-factoring",
    "teks": "A.7E",
    "filename": "algebra2-7e-advanced-polynomial-factoring.json"
  },
  {
    "module_id": "alg2-7f-rational-expression-operations",
    "teks": "A.7F",
    "filename": "algebra2-7f-rational-expression-operations.json"
  },
  {
    "module_id": "alg2-7g-equivalent-variable-radicals",
    "teks": "A.7G",
    "filename": "algebra2-7g-equivalent-variable-radicals.json"
  },
  {
    "module_id": "alg2-7h-rational-exponent-equations",
    "teks": "A.7H",
    "filename": "algebra2-7h-rational-exponent-equations.json"
  },
  {
    "module_id": "alg2-7i-domain-and-range-notation",
    "teks": "A.7I",
    "filename": "algebra2-7i-domain-and-range-notation.json"
  }
];

const sixthAlgebra2Batch = [
  {
    "module_id": "alg2-8a-choose-a-model",
    "teks": "A.8A",
    "filename": "algebra2-8a-choose-a-model.json"
  },
  {
    "module_id": "alg2-8b-linear-quadratic-and-exponential-regression",
    "teks": "A.8B",
    "filename": "algebra2-8b-linear-quadratic-and-exponential-regression.json"
  },
  {
    "module_id": "alg2-8c-predict-and-evaluate-with-models",
    "teks": "A.8C",
    "filename": "algebra2-8c-predict-and-evaluate-with-models.json"
  }
];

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
  const thirdModule = findCourseModule(catalog, "alg2-2c-inverse-relationships-and-restricted-domains");
  const fourthModule = findCourseModule(catalog, "alg2-2d-verify-inverses-by-composition");
  const fifthModule = findCourseModule(catalog, "alg2-3a-model-three-variable-and-nonlinear-systems");
  const availableIds = [firstModule.module_id, secondModule.module_id, thirdModule.module_id, fourthModule.module_id, fifthModule.module_id, ...nextAlgebra2Batch.map(entry => entry.module_id), ...thirdAlgebra2Batch.map(entry => entry.module_id), ...fourthAlgebra2Batch.map(entry => entry.module_id), ...fifthAlgebra2Batch.map(entry => entry.module_id), ...sixthAlgebra2Batch.map(entry => entry.module_id)];
  const remaining = modules.filter(module => !availableIds.includes(module.module_id));

  assert.equal(firstModule.teks[0], "A.2A");
  assert.equal(firstModule.status, "available");
  assert.equal(firstModule.lesson_path, "/algebra2-2a-parent-graphs-and-attributes.json");
  assert.deepEqual(firstModule.available_modes, ["lesson"]);
  assert.equal(secondModule.teks[0], "A.2B");
  assert.equal(secondModule.status, "available");
  assert.equal(secondModule.lesson_path, "/algebra2-2b-write-and-graph-inverses.json");
  assert.deepEqual(secondModule.available_modes, ["lesson"]);
  assert.equal(thirdModule.teks[0], "A.2C");
  assert.equal(thirdModule.status, "available");
  assert.equal(thirdModule.lesson_path, "/algebra2-2c-inverse-relationships-and-restricted-domains.json");
  assert.deepEqual(thirdModule.available_modes, ["lesson"]);
  assert.equal(fourthModule.teks[0], "A.2D");
  assert.equal(fourthModule.status, "available");
  assert.equal(fourthModule.lesson_path, "/algebra2-2d-verify-inverses-by-composition.json");
  assert.deepEqual(fourthModule.available_modes, ["lesson"]);
  assert.equal(fifthModule.teks[0], "A.3A");
  assert.equal(fifthModule.status, "available");
  assert.equal(fifthModule.lesson_path, "/algebra2-3a-model-three-variable-and-nonlinear-systems.json");
  assert.deepEqual(fifthModule.available_modes, ["lesson"]);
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

test("A.2C lesson teaches the two required inverse pairs and domain restrictions", async () => {
  const lesson = JSON.parse(
    await readFile(new URL("../public/algebra2-2c-inverse-relationships-and-restricted-domains.json", import.meta.url), "utf8")
  );

  assert.deepEqual(validateLessonModule(lesson), []);
  assert.equal(lesson.items.length, 20);
  assert.equal(lesson.items.filter(item => item.type === "mastery_check").length, 5);
  assert.ok(lesson.items.every(item => answersEquivalent(item.answer_key, item)));
  assert.equal(lesson.inverse_graphs.length, 2);
  for (const graph of lesson.inverse_graphs) {
    assert.deepEqual(graph.function_points.map(({x,y}) => [x,y]), graph.inverse_points.map(({x,y}) => [y,x]));
  }
  assert.match(lesson.items.find(item => item.id === "A2C-L01").answer_key, /√x/);
  assert.match(lesson.items.find(item => item.id === "A2C-L03").answer_key, /log₂/);
});

test("A.2D lesson verifies inverse pairs by composing in both orders", async () => {
  const lesson = JSON.parse(
    await readFile(new URL("../public/algebra2-2d-verify-inverses-by-composition.json", import.meta.url), "utf8")
  );

  assert.deepEqual(validateLessonModule(lesson), []);
  assert.equal(lesson.items.length, 20);
  assert.equal(lesson.items.filter(item => item.type === "mastery_check").length, 5);
  assert.ok(lesson.items.every(item => answersEquivalent(item.answer_key, item)));
  assert.equal(lesson.lesson_settings.assessed_items_in_core_lesson, 20);
  assert.ok(lesson.items.some(item => item.solution_steps?.some(step => step.equation.includes("|x|"))));
  assert.ok(lesson.items.some(item => item.solution_steps?.some(step => step.equation.includes("g(f(x))"))));
});

test("A.3A lesson models three-variable and linear-quadratic situations", async () => {
  const lesson = JSON.parse(
    await readFile(new URL("../public/algebra2-3a-model-three-variable-and-nonlinear-systems.json", import.meta.url), "utf8")
  );

  assert.deepEqual(validateLessonModule(lesson), []);
  assert.equal(lesson.items.length, 20);
  assert.equal(lesson.items.filter(item => item.type === "mastery_check").length, 5);
  assert.ok(lesson.items.every(item => answersEquivalent(item.answer_key, item)));
  assert.ok(lesson.items.some(item => item.answer_key.includes("x+y+z")));
  assert.ok(lesson.items.some(item => item.answer_key.includes("xy=")));
  assert.equal(lesson.lesson_settings.assessed_items_in_core_lesson, 20);
});

test("A.2A lesson validates and includes every required lesson stage", async () => {
  const lesson = JSON.parse(
    await readFile(new URL("../public/algebra2-2a-parent-graphs-and-attributes.json", import.meta.url), "utf8")
  );

  assert.deepEqual(validateLessonModule(lesson), []);
  assert.equal(lesson.items.length, 20);
  assert.ok(lesson.items.every(item => answersEquivalent(item.answer_key, item)));
  const symmetryQuestion = lesson.items.find(item => item.id === "A2A-G02");
  assert.ok(answersEquivalent("y = |x|", symmetryQuestion));
  assert.ok(answersEquivalent("f(x) = |x|", symmetryQuestion));
  assert.ok(!answersEquivalent("y = x³", symmetryQuestion));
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

test("Algebra 2 is linked from the Math Coach dashboard and lessons use the course-aware route", async () => {
  const dashboard = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
  const page = await readFile(new URL("../public/algebra2.html", import.meta.url), "utf8");
  const pageScript = await readFile(new URL("../public/algebra2-course-page.js", import.meta.url), "utf8");
  const lessonScript = await readFile(new URL("../public/lesson.js", import.meta.url), "utf8");

  assert.match(dashboard, /id="algebra2CoachEntry"/);
  assert.match(dashboard, /href="\/algebra2\.html">Open Algebra 2/);
  assert.match(dashboard, /48 content expectations/);
  assert.match(page, /public-auth-config\.js/);
  assert.match(page, /Texas Algebra 2 Course/);
  assert.match(page, /48 mapped content expectations/);
  assert.match(page, /Full instructional coverage, generated practice and mastery tracking are still being developed and verified/);
  assert.match(page, /across seven course units/);
  assert.doesNotMatch(page, /Course preview|Preview status|noindex,nofollow/i);
  assert.match(page, /algebra2-course-page\.js/);
  assert.match(pageScript, /course: "algebra-2"/);
  assert.match(pageScript, /module: module\.module_id/);
  assert.match(pageScript, /lessons available \(validation pending\)/);
  assert.doesNotMatch(pageScript, /lessons ready/);
  assert.match(pageScript, /Lesson available · Validation pending/);
  assert.match(lessonScript, /courseCatalogPath\(requestedCourse\)/);
  assert.match(lessonScript, /renderInverseGraphs\(lessonModule\.inverse_graphs\)/);
});

test("the next ten Algebra 2 lessons validate and are available", async () => {
  for (const entry of nextAlgebra2Batch) {
    const module = findCourseModule(catalog, entry.module_id);
    assert.equal(module.teks[0], entry.teks);
    assert.equal(module.status, "available");
    assert.equal(module.lesson_path, `/${entry.filename}`);
    assert.deepEqual(module.available_modes, ["lesson"]);

    const lesson = JSON.parse(
      await readFile(new URL(`../public/${entry.filename}`, import.meta.url), "utf8")
    );
    assert.deepEqual(validateLessonModule(lesson), [], entry.teks);
    assert.equal(lesson.items.length, 20, entry.teks);
    assert.doesNotMatch(lesson.teacher_objective, /learners i can/i);
    assert.equal(lesson.items.filter(item => item.type === "mastery_check").length, 5, entry.teks);
    assert.ok(lesson.items.every(item => answersEquivalent(item.answer_key, item)), entry.teks);

    if (entry.teks === "A.3B") {
      assert.ok(lesson.concept_cards.some(card => /Gaussian elimination/.test(card.content)));
      assert.ok(lesson.items.some(item => /augmented matrix|RREF/.test(item.prompt)));
      assert.ok(lesson.items.some(item => /substitution/i.test(item.prompt)));
    } else if (entry.teks === "A.3C") {
      assert.ok(lesson.items.some(item => /no real solution/.test(item.answer_key)));
      assert.ok(lesson.items.some(item => /one, at/.test(item.answer_key)));
      assert.ok(lesson.items.some(item => /and/.test(item.answer_key) && item.answer_key.includes(")")));
    } else if (entry.teks === "A.4B") {
      assert.ok(lesson.concept_cards.some(card => /focus and directrix/i.test(card.title + card.content)));
      assert.ok(lesson.items.some(item => /directrix/.test(item.prompt)));
    } else if (entry.teks === "A.4C") {
      assert.ok(lesson.items.some(item => /horizontal stretch/.test(item.answer_key)));
      assert.ok(lesson.items.some(item => /reflection across the y-axis/.test(item.answer_key)));
    } else if (entry.teks === "A.4D") {
      assert.ok(lesson.items.filter(item => item.type === "worked_example").every(item => item.answer_key.includes("(x")));
    }
  }
});

test("the third ten Algebra 2 lessons validate and are available", async () => {
  for (const entry of thirdAlgebra2Batch) {
    const module = findCourseModule(catalog, entry.module_id);
    assert.equal(module.teks[0], entry.teks);
    assert.equal(module.status, "available");
    assert.equal(module.lesson_path, `/${entry.filename}`);
    assert.deepEqual(module.available_modes, ["lesson"]);
    const lesson = JSON.parse(await readFile(new URL(`../public/${entry.filename}`, import.meta.url), "utf8"));
    assert.deepEqual(validateLessonModule(lesson), [], entry.teks);
    assert.equal(lesson.items.length, 20, entry.teks);
    assert.equal(lesson.items.filter(item => item.type === "mastery_check").length, 5, entry.teks);
    assert.ok(lesson.items.every(item => answersEquivalent(item.answer_key, item)), entry.teks);
    assert.doesNotMatch(lesson.teacher_objective, /learners i can/i);

    if (entry.teks === "A.4E") assert.ok(lesson.items.some(item => /regression/.test(item.prompt)) && lesson.items.some(item => /square-root/.test(item.prompt)));
    if (entry.teks === "A.4F") assert.ok(lesson.items.some(item => /√2/.test(item.answer_key)));
    if (entry.teks === "A.4G") assert.ok(lesson.items.some(item => /extraneous/.test(item.answer_key)));
    if (entry.teks === "A.4H") assert.ok(lesson.items.some(item => /x≤2 or x≥3/.test(item.answer_key)));
    if (entry.teks === "A.5A") assert.ok(lesson.items.some(item => /eˣ/.test(item.prompt)) && lesson.items.some(item => /logₑ/.test(item.prompt)));
    if (entry.teks === "A.5B") assert.ok(lesson.items.some(item => /recursive/.test(item.prompt)) && lesson.items.some(item => /log₂/.test(item.answer_key)));
    if (entry.teks === "A.5C") assert.ok(lesson.items.some(item => item.answer_key.includes("ln(7)=x")));
    if (entry.teks === "A.5D") assert.ok(lesson.items.some(item => item.answer_key.includes("log₃(7)")));
    if (entry.teks === "A.5E") assert.ok(lesson.items.some(item => /domain/.test(item.prompt)));
    if (entry.teks === "A.6A") { assert.ok(lesson.items.some(item => /∛/.test(item.prompt))); assert.ok(lesson.items.some(item => /all real numbers/.test(item.answer_key))); }
  }
});

test("the fourth ten Algebra 2 lessons validate and are available", async () => {
  for (const entry of fourthAlgebra2Batch) {
    const module = findCourseModule(catalog, entry.module_id);
    assert.equal(module.teks[0], entry.teks);
    assert.equal(module.status, "available");
    assert.equal(module.lesson_path, `/${entry.filename}`);
    assert.deepEqual(module.available_modes, ["lesson"]);
    const lesson = JSON.parse(await readFile(new URL(`../public/${entry.filename}`, import.meta.url), "utf8"));
    assert.deepEqual(validateLessonModule(lesson), [], entry.teks);
    assert.equal(lesson.items.length, 20, entry.teks);
    assert.equal(lesson.items.filter(item => item.type === "mastery_check").length, 5, entry.teks);
    assert.ok(lesson.items.every(item => answersEquivalent(item.answer_key, item)), entry.teks);
    assert.doesNotMatch(lesson.teacher_objective, /learners i can/i);
    if (entry.teks === "A.6B") assert.ok(lesson.items.some(item => item.prompt.includes("∛")));
    if (entry.teks === "A.6C") assert.ok(lesson.items.some(item => item.prompt.includes("|x|")));
    if (entry.teks === "A.6D") assert.ok(lesson.items.some(item => item.answer_key.includes("|x−")));
    if (entry.teks === "A.6F") assert.ok(lesson.items.some(item => item.answer_key.includes("or")));
    if (entry.teks === "A.6G") assert.ok(lesson.items.some(item => item.answer_key.includes("x=") && item.answer_key.includes("y=")));
    if (entry.teks === "A.6H") assert.ok(lesson.items.some(item => /write a rate equation/i.test(item.prompt)));
    if (entry.teks === "A.6I") assert.ok(lesson.items.some(item => item.answer_key.includes("√5")));
    if (entry.teks === "A.6J") assert.ok(lesson.items.some(item => item.answer_key.includes("excluded")));
    if (entry.teks === "A.6K") assert.ok(lesson.items.some(item => item.answer_key.includes("interval")) || lesson.items.some(item => item.prompt.includes("interval notation")));
  }
});

test("the fifth ten Algebra 2 lessons validate and are available", async () => {
  for (const entry of fifthAlgebra2Batch) {
    const module = findCourseModule(catalog, entry.module_id);
    assert.equal(module.teks[0], entry.teks);
    assert.equal(module.status, "available");
    assert.equal(module.lesson_path, `/${entry.filename}`);
    assert.deepEqual(module.available_modes, ["lesson"]);
    const lesson = JSON.parse(await readFile(new URL(`../public/${entry.filename}`, import.meta.url), "utf8"));
    assert.deepEqual(validateLessonModule(lesson), [], entry.teks);
    assert.equal(lesson.items.length, 20, entry.teks);
    assert.equal(lesson.items.filter(item => item.type === "mastery_check").length, 5, entry.teks);
    assert.ok(lesson.items.every(item => answersEquivalent(item.answer_key, item)), entry.teks);
    assert.doesNotMatch(lesson.teacher_objective, /learners i can/i);
    if (entry.teks === "A.6L") assert.ok(lesson.items.some(item => item.answer_key.includes("/x")));
    if (entry.teks === "A.7A") assert.ok(lesson.items.some(item => item.prompt.includes("i²")));
    if (entry.teks === "A.7B") assert.ok(lesson.items.some(item => item.answer_key.includes("x³")));
    if (entry.teks === "A.7C") assert.ok(lesson.items.some(item => item.prompt.includes("Divide x⁴")));
    if (entry.teks === "A.7D") assert.ok(lesson.items.some(item => item.answer_key.includes("(x−")));
    if (entry.teks === "A.7E") assert.ok(lesson.items.some(item => item.prompt.includes("x³+8")));
    if (entry.teks === "A.7F") assert.ok(lesson.items.some(item => item.answer_key.includes("x≠")));
    if (entry.teks === "A.7G") assert.ok(lesson.items.some(item => item.answer_key.includes("|x|")));
    if (entry.teks === "A.7H") assert.ok(lesson.items.some(item => item.answer_key.includes("x=−8 or x=8")));
    if (entry.teks === "A.7I") assert.ok(lesson.items.some(item => item.prompt.includes("set notation")));
  }
});

test("the sixth set of Algebra 2 lessons validate and are available", async () => {
  for (const entry of sixthAlgebra2Batch) {
    const module = findCourseModule(catalog, entry.module_id);
    assert.equal(module.teks[0], entry.teks);
    assert.equal(module.status, "available");
    assert.equal(module.lesson_path, `/${entry.filename}`);
    assert.deepEqual(module.available_modes, ["lesson"]);
    const lesson = JSON.parse(await readFile(new URL(`../public/${entry.filename}`, import.meta.url), "utf8"));
    assert.deepEqual(validateLessonModule(lesson), [], entry.teks);
    assert.equal(lesson.items.length, 20, entry.teks);
    assert.equal(lesson.items.filter(item => item.type === "mastery_check").length, 5, entry.teks);
    assert.ok(lesson.items.every(item => answersEquivalent(item.answer_key, item)), entry.teks);
    assert.ok(lesson.concept_cards.length >= 3, entry.teks);
  }
});
