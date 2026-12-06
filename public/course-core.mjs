const TEKS_PATTERN = /^A\.(?:[1-9]|1[0-2])[A-Z]$/;
const COURSE_CATALOG_PATHS = Object.freeze({
  "algebra-1": "/algebra1-course.json",
  "algebra-2": "/algebra2-course.json"
});

export function courseCatalogPath(courseId = "algebra-1") {
  return COURSE_CATALOG_PATHS[courseId] || null;
}

const STRUCTURED_LESSON_OVERRIDES = {
  "alg1-a5a-linear-equations": { lesson_path: "/a5a-linear-equations.json", available_modes: ["lesson", "practice"] },
  "alg1-a5b-linear-inequalities": { lesson_path: "/a5b-linear-inequalities.json", available_modes: ["lesson", "practice"] },
  "alg1-a5c-linear-systems": { lesson_path: "/a5c-linear-systems.json" },
  "alg1-a6a-quadratic-domain-range": { lesson_path: "/a6a-quadratic-domain-range.json" },
  "alg1-a6b-write-quadratics-from-vertex": { lesson_path: "/a6b-write-quadratics-from-vertex.json" },
  "alg1-a6c-write-quadratics-from-solutions": { lesson_path: "/a6c-write-quadratics-from-solutions.json" },
  "alg1-a7a-quadratic-key-features": { lesson_path: "/a7a-quadratic-key-features.json" },
  "alg1-a7b-factors-and-zeros": { lesson_path: "/a7b-factors-and-zeros.json" },
  "alg1-a7c-quadratic-transformations": { lesson_path: "/a7c-quadratic-transformations.json" },
  "alg1-a8a-solve-quadratic-equations": { lesson_path: "/a8a-solve-quadratic-equations.json" },
  "alg1-a8b-quadratic-regression": { lesson_path: "/a8b-quadratic-regression.json" },
  "alg1-a9a-exponential-domain-range": { lesson_path: "/a9a-exponential-domain-range.json" },
  "alg1-a9b-interpret-exponential-parameters": { lesson_path: "/a9b-interpret-exponential-parameters.json" },
  "alg1-a9c-write-exponential-models": { lesson_path: "/a9c-write-exponential-models.json" },
  "alg1-a9d-graph-exponential-functions": { lesson_path: "/a9d-graph-exponential-functions.json" },
  "alg1-a9e-exponential-regression": { lesson_path: "/a9e-exponential-regression.json" },
  "alg1-a10a-add-subtract-polynomials": { lesson_path: "/a10a-add-subtract-polynomials.json" },
  "alg1-a10b-multiply-polynomials": { lesson_path: "/a10b-multiply-polynomials.json" },
  "alg1-a10c-divide-polynomials": { lesson_path: "/a10c-divide-polynomials.json" },
  "alg1-a10d-equivalent-polynomial-forms": { lesson_path: "/a10d-equivalent-polynomial-forms.json" },
  "alg1-a10e-factor-trinomials": { lesson_path: "/a10e-factor-trinomials.json" },
  "alg1-a10f-difference-of-squares": { lesson_path: "/a10f-difference-of-squares.json", available_modes: ["lesson", "practice"] },
  "alg1-a11a-radical-expressions": { lesson_path: "/a11a-radical-expressions.json", available_modes: ["lesson", "practice"] },
  "alg1-a11b-laws-of-exponents": { lesson_path: "/a11b-laws-of-exponents.json", available_modes: ["lesson", "practice"] },
  "alg1-a12a-identify-functions": { lesson_path: "/a12a-identify-functions.json", available_modes: ["lesson", "practice"] },
  "alg1-a12b-evaluate-functions": { lesson_path: "/a12b-evaluate-functions.json", available_modes: ["lesson", "practice"] },
  "alg1-a12c-sequence-terms": { lesson_path: "/a12c-sequence-terms.json", available_modes: ["lesson", "practice"] },
  "alg1-a12d-sequence-formulas": { lesson_path: "/a12d-sequence-formulas.json", available_modes: ["lesson", "practice"] },
  "alg1-a12e-literal-equations": { lesson_path: "/a12e-literal-equations.json", available_modes: ["lesson", "practice"] },
  "alg1-a2a-linear-domain-range": { lesson_path: "/a2a-linear-domain-range.json", available_modes: ["lesson", "practice"] },
  "alg1-a2b-equations-from-points": { lesson_path: "/a2b-equations-from-points.json", available_modes: ["lesson", "practice"] },
  "alg1-a2c-equations-from-representations": { lesson_path: "/a2c-lines-from-representations.json", available_modes: ["lesson", "practice"] },
  "alg1-a2d-direct-variation": { lesson_path: "/a2d-direct-variation.json", available_modes: ["lesson", "practice"] },
  "alg1-a2e-parallel-lines": { lesson_path: "/a2e-parallel-lines.json", available_modes: ["lesson", "practice"] },
  "alg1-a2f-perpendicular-lines": { lesson_path: "/a2f-perpendicular-lines.json", available_modes: ["lesson", "practice"] },
  "alg1-a2g-horizontal-vertical-lines": { lesson_path: "/a2g-horizontal-vertical-lines.json", available_modes: ["lesson", "practice"] },
  "alg1-a2h-write-linear-inequalities": { lesson_path: "/a2h-write-linear-inequalities.json", available_modes: ["lesson", "practice"] },
  "alg1-a2i-write-linear-systems": { lesson_path: "/a2i-write-linear-systems.json", available_modes: ["lesson", "practice"] },
  "alg1-a3a-determine-slope": { lesson_path: "/a3a-determine-slope.json", available_modes: ["lesson", "practice"] },
  "alg1-a3b-rate-of-change": { lesson_path: "/a3b-rate-of-change.json", available_modes: ["lesson", "practice"] },
  "alg1-a3c-graph-linear-functions": { lesson_path: "/a3c-graph-linear-functions.json", available_modes: ["lesson", "practice"] },
  "alg1-a3d-graph-linear-inequalities": { lesson_path: "/a3d-graph-linear-inequalities.json", available_modes: ["lesson", "practice"] },
  "alg1-a3e-linear-transformations": { lesson_path: "/a3e-linear-transformations.json", available_modes: ["lesson", "practice"] },
  "alg1-a3f-graph-linear-systems": { lesson_path: "/a3f-graph-linear-systems.json", available_modes: ["lesson", "practice"] },
  "alg1-a3g-estimate-system-solutions": { lesson_path: "/a3g-estimate-system-solutions.json", available_modes: ["lesson", "practice"] },
  "alg1-a3h-graph-systems-of-inequalities": { lesson_path: "/a3h-graph-systems-of-inequalities.json", available_modes: ["lesson", "practice"] },
  "alg1-a4a-correlation-coefficient": { lesson_path: "/a4a-correlation-coefficient.json", available_modes: ["lesson", "practice"] },
  "alg1-a4b-association-causation": { lesson_path: "/a4b-association-causation.json", available_modes: ["lesson", "practice"] },
  "alg1-a4c-linear-regression": { lesson_path: "/a4c-linear-regression.json", available_modes: ["lesson", "practice"] },
  "alg2-2a-parent-graphs-and-attributes": { lesson_path: "/algebra2-2a-parent-graphs-and-attributes.json", available_modes: ["lesson"] },
  "alg2-2b-write-and-graph-inverses": { lesson_path: "/algebra2-2b-write-and-graph-inverses.json", available_modes: ["lesson"] },
  "alg2-2c-inverse-relationships-and-restricted-domains": { lesson_path: "/algebra2-2c-inverse-relationships-and-restricted-domains.json", available_modes: ["lesson"] },
  "alg2-2d-verify-inverses-by-composition": { lesson_path: "/algebra2-2d-verify-inverses-by-composition.json", available_modes: ["lesson"] },
  "alg2-3a-model-three-variable-and-nonlinear-systems": { lesson_path: "/algebra2-3a-model-three-variable-and-nonlinear-systems.json", available_modes: ["lesson"] },
  "alg2-3b-solve-three-variable-linear-systems": { lesson_path: "/algebra2-3b-solve-three-variable-linear-systems.json", available_modes: ["lesson"] },
  "alg2-3c-solve-linear-quadratic-systems": { lesson_path: "/algebra2-3c-solve-linear-quadratic-systems.json", available_modes: ["lesson"] },
  "alg2-3d-evaluate-nonlinear-system-solutions": { lesson_path: "/algebra2-3d-evaluate-nonlinear-system-solutions.json", available_modes: ["lesson"] },
  "alg2-3e-model-linear-inequality-systems": { lesson_path: "/algebra2-3e-model-linear-inequality-systems.json", available_modes: ["lesson"] },
  "alg2-3f-solve-linear-inequality-systems": { lesson_path: "/algebra2-3f-solve-linear-inequality-systems.json", available_modes: ["lesson"] },
  "alg2-3g-interpret-feasible-solutions": { lesson_path: "/algebra2-3g-interpret-feasible-solutions.json", available_modes: ["lesson"] },
  "alg2-4a-quadratics-from-three-points": { lesson_path: "/algebra2-4a-quadratics-from-three-points.json", available_modes: ["lesson"] },
  "alg2-4b-parabolas-from-geometric-attributes": { lesson_path: "/algebra2-4b-parabolas-from-geometric-attributes.json", available_modes: ["lesson"] },
  "alg2-4c-square-root-transformations": { lesson_path: "/algebra2-4c-square-root-transformations.json", available_modes: ["lesson"] },
  "alg2-4d-convert-to-vertex-form": { lesson_path: "/algebra2-4d-convert-to-vertex-form.json", available_modes: ["lesson"] },
  "alg2-4e-fit-quadratic-and-square-root-models": { lesson_path: "/algebra2-4e-fit-quadratic-and-square-root-models.json", available_modes: ["lesson"] },
  "alg2-4f-solve-quadratic-and-square-root-equations": { lesson_path: "/algebra2-4f-solve-quadratic-and-square-root-equations.json", available_modes: ["lesson"] },
  "alg2-4g-check-extraneous-radical-solutions": { lesson_path: "/algebra2-4g-check-extraneous-radical-solutions.json", available_modes: ["lesson"] },
  "alg2-4h-solve-quadratic-inequalities": { lesson_path: "/algebra2-4h-solve-quadratic-inequalities.json", available_modes: ["lesson"] },
  "alg2-5a-transform-exponential-and-logarithmic-graphs": { lesson_path: "/algebra2-5a-transform-exponential-and-logarithmic-graphs.json", available_modes: ["lesson"] },
  "alg2-5b-model-exponential-and-logarithmic-relationships": { lesson_path: "/algebra2-5b-model-exponential-and-logarithmic-relationships.json", available_modes: ["lesson"] },
  "alg2-5c-convert-exponential-and-logarithmic-forms": { lesson_path: "/algebra2-5c-convert-exponential-and-logarithmic-forms.json", available_modes: ["lesson"] },
  "alg2-5d-solve-exponential-and-logarithmic-equations": { lesson_path: "/algebra2-5d-solve-exponential-and-logarithmic-equations.json", available_modes: ["lesson"] },
  "alg2-5e-check-logarithmic-solutions": { lesson_path: "/algebra2-5e-check-logarithmic-solutions.json", available_modes: ["lesson"] },
  "alg2-6a-cubic-and-cube-root-transformations": { lesson_path: "/algebra2-6a-cubic-and-cube-root-transformations.json", available_modes: ["lesson"] },
  "alg2-6b-solve-cube-root-equations": { lesson_path: "/algebra2-6b-solve-cube-root-equations.json", available_modes: ["lesson"] },
  "alg2-6c-absolute-value-transformations": { lesson_path: "/algebra2-6c-absolute-value-transformations.json", available_modes: ["lesson"] },
  "alg2-6d-model-absolute-value-equations": { lesson_path: "/algebra2-6d-model-absolute-value-equations.json", available_modes: ["lesson"] },
  "alg2-6e-solve-absolute-value-equations": { lesson_path: "/algebra2-6e-solve-absolute-value-equations.json", available_modes: ["lesson"] },
  "alg2-6f-solve-absolute-value-inequalities": { lesson_path: "/algebra2-6f-solve-absolute-value-inequalities.json", available_modes: ["lesson"] },
  "alg2-6g-reciprocal-graph-transformations": { lesson_path: "/algebra2-6g-reciprocal-graph-transformations.json", available_modes: ["lesson"] },
  "alg2-6h-model-rational-equations": { lesson_path: "/algebra2-6h-model-rational-equations.json", available_modes: ["lesson"] },
  "alg2-6i-solve-rational-equations": { lesson_path: "/algebra2-6i-solve-rational-equations.json", available_modes: ["lesson"] },
  "alg2-6j-check-rational-solutions": { lesson_path: "/algebra2-6j-check-rational-solutions.json", available_modes: ["lesson"] },
  "alg2-6k-rational-asymptotes-and-restrictions": { lesson_path: "/algebra2-6k-rational-asymptotes-and-restrictions.json", available_modes: ["lesson"] },
  "alg2-6l-inverse-variation": { lesson_path: "/algebra2-6l-inverse-variation.json", available_modes: ["lesson"] },
  "alg2-7a-complex-arithmetic": { lesson_path: "/algebra2-7a-complex-arithmetic.json", available_modes: ["lesson"] },
  "alg2-7b-polynomial-arithmetic": { lesson_path: "/algebra2-7b-polynomial-arithmetic.json", available_modes: ["lesson"] },
  "alg2-7c-polynomial-division": { lesson_path: "/algebra2-7c-polynomial-division.json", available_modes: ["lesson"] },
  "alg2-7d-linear-factors-of-cubic-and-quartic-functions": { lesson_path: "/algebra2-7d-linear-factors-of-cubic-and-quartic-functions.json", available_modes: ["lesson"] },
  "alg2-7e-advanced-polynomial-factoring": { lesson_path: "/algebra2-7e-advanced-polynomial-factoring.json", available_modes: ["lesson"] },
  "alg2-7f-rational-expression-operations": { lesson_path: "/algebra2-7f-rational-expression-operations.json", available_modes: ["lesson"] },
  "alg2-7g-equivalent-variable-radicals": { lesson_path: "/algebra2-7g-equivalent-variable-radicals.json", available_modes: ["lesson"] },
  "alg2-7h-rational-exponent-equations": { lesson_path: "/algebra2-7h-rational-exponent-equations.json", available_modes: ["lesson"] },
  "alg2-7i-domain-and-range-notation": { lesson_path: "/algebra2-7i-domain-and-range-notation.json", available_modes: ["lesson"] },
  "alg2-8a-choose-a-model": { lesson_path: "/algebra2-8a-choose-a-model.json", available_modes: ["lesson"] },
  "alg2-8b-linear-quadratic-and-exponential-regression": { lesson_path: "/algebra2-8b-linear-quadratic-and-exponential-regression.json", available_modes: ["lesson"] },
  "alg2-8c-predict-and-evaluate-with-models": { lesson_path: "/algebra2-8c-predict-and-evaluate-with-models.json", available_modes: ["lesson"] }
};

export function flattenCourseModules(catalog) {
  if (!Array.isArray(catalog?.units)) return [];
  return catalog.units.flatMap(unit => (unit.modules || []).map(module => ({ ...module, unit_id: unit.unit_id, unit_title: unit.title, unit_sequence: unit.sequence })));
}
function applyStructuredOverride(module) {
  if (!module) return null;
  const override = STRUCTURED_LESSON_OVERRIDES[module.module_id];
  if (!override) return module;
  const overrideModes = Array.isArray(override.available_modes) ? override.available_modes : ["lesson"];
  return { ...module, ...override, status: "available", available_modes: Array.from(new Set([...(module.available_modes || []), ...overrideModes])) };
}
export function findCourseModule(catalog, moduleId) {
  const module = flattenCourseModules(catalog).find(candidate => candidate.module_id === moduleId) || null;
  return applyStructuredOverride(module);
}
export function practiceModules(catalog) {
  return flattenCourseModules(catalog).map(applyStructuredOverride).filter(module => Array.isArray(module.available_modes) && module.available_modes.includes("practice"));
}
export function validateCourseCatalog(catalog) {
  const errors = [];
  if (!catalog || typeof catalog !== "object") return ["Course catalog must be an object."];
  for (const key of ["course_id", "course", "standards_framework"]) if (!catalog[key]) errors.push(`Missing required field: ${key}.`);
  if (!Array.isArray(catalog.embedded_process_standards)) errors.push("embedded_process_standards must be an array.");
  if (!Array.isArray(catalog.units) || catalog.units.length === 0) { errors.push("units must contain at least one unit."); return errors; }
  const modules = flattenCourseModules(catalog); const moduleIds = new Set(); const contentStandards = new Set();
  for (const module of modules) {
    if (!module.module_id) errors.push("Every course module needs a module_id."); else if (moduleIds.has(module.module_id)) errors.push(`Duplicate module_id: ${module.module_id}.`); else moduleIds.add(module.module_id);
    if (!module.title) errors.push(`Module ${module.module_id || "(unknown)"} needs a title.`);
    if (!Array.isArray(module.teks) || module.teks.length !== 1) { errors.push(`Module ${module.module_id || "(unknown)"} must map to one content standard.`); continue; }
    const [teks] = module.teks; if (!TEKS_PATTERN.test(teks) || /^A\.1[A-G]$/.test(teks)) errors.push(`Invalid content standard: ${teks}.`); if (contentStandards.has(teks)) errors.push(`Duplicate content standard: ${teks}.`); contentStandards.add(teks);
    if (!Array.isArray(module.available_modes)) errors.push(`Module ${module.module_id} needs available_modes.`);
    if (module.available_modes?.includes("lesson") && !module.lesson_path) errors.push(`Lesson module ${module.module_id} needs a lesson_path.`);
  }
  if (contentStandards.size !== catalog.content_standard_count) errors.push(`Catalog declares ${catalog.content_standard_count} content standards but contains ${contentStandards.size}.`);
  return errors;
}
