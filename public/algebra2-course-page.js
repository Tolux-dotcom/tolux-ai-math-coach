import { findCourseModule } from "./course-core.mjs";

const status = document.querySelector("#courseStatus");
const unitsContainer = document.querySelector("#courseUnits");

function renderModule(module) {
  const card = document.createElement("article");
  card.className = "module-card";

  const title = document.createElement("h3");
  title.textContent = `${module.teks.join(", ")} · ${module.title}`;
  card.append(title);

  const summary = document.createElement("p");
  summary.textContent = module.summary || module.title;
  card.append(summary);

  const available = module.available_modes?.includes("lesson");
  const state = document.createElement("p");
  state.className = "module-state";
  state.textContent = available ? "Lesson ready · Open to start" : "Coming soon";
  card.append(state);

  if (available) {
    const link = document.createElement("a");
    const params = new URLSearchParams({
      course: "algebra-2",
      module: module.module_id,
      start: "lesson"
    });
    link.href = `/lesson.html?${params.toString()}`;
    link.textContent = "Open lesson";
    card.append(link);
  }
  return card;
}

try {
  const response = await fetch("/algebra2-course.json");
  if (!response.ok) throw new Error(`Course map could not be loaded (${response.status}).`);
  const catalog = await response.json();
  const modules = catalog.units.flatMap(unit => unit.modules || []);
  const readyCount = modules.filter(module => findCourseModule(catalog, module.module_id)?.available_modes?.includes("lesson")).length;
  status.textContent = `${catalog.units.length} units · ${catalog.content_standard_count} content expectations · ${catalog.embedded_process_standards.length} process standards · ${readyCount} lessons ready`;

  for (const unit of catalog.units) {
    const section = document.createElement("section");
    const heading = document.createElement("h2");
    heading.textContent = `${unit.sequence}. ${unit.title}`;
    section.append(heading);

    const list = document.createElement("div");
    list.className = "module-list";
    for (const rawModule of unit.modules || []) {
      list.append(renderModule(findCourseModule(catalog, rawModule.module_id)));
    }
    section.append(list);
    unitsContainer.append(section);
  }
} catch (error) {
  status.textContent = error.message || "The Algebra 2 course map is temporarily unavailable.";
}
