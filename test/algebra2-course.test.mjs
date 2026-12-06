import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  flattenCourseModules,
  validateCourseCatalog
} from "../public/course-core.mjs";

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
