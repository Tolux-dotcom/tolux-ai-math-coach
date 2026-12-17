import { practice, grade, reciprocalInterval, gradeReciprocalIntervalMinimum } from "./algebra2-parent-functions.mjs";
import { transformationCount, transformationPractice, transformationGraph, gradeTransformationValue, gradeTransformationEffect, effects } from "./algebra2-square-root-transformations.mjs";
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
  state.textContent = available ? "Lesson available · Validation pending" : "Coming soon";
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
    if (module.module_id === "alg2-2a-parent-graphs-and-attributes") {
      const practiceBox = document.createElement("section");
      const heading = document.createElement("h4");
      heading.textContent = "Parent function evaluation practice";
      const prompt = document.createElement("p");
      const form = document.createElement("form");
      const label = document.createElement("label");
      label.textContent = "Your answer (decimal or fraction) ";
      const input = document.createElement("input");
      input.type = "text";
      input.required = true;
      label.append(input);
      const check = document.createElement("button");
      check.type = "submit";
      check.textContent = "Check answer";
      const next = document.createElement("button");
      next.type = "button";
      next.textContent = "Next question";
      const feedback = document.createElement("p");
      feedback.setAttribute("role", "status");
      let seed = 0;
      let question = practice(seed);
      prompt.textContent = question.prompt;
      form.append(label, check, next);
      form.addEventListener("submit", event => {
        event.preventDefault();
        feedback.textContent = grade(question, input.value)
          ? "Correct!"
          : "Not quite. Substitute the given value into the function and try again.";
      });
      next.addEventListener("click", () => {
        question = practice(++seed % 91);
        prompt.textContent = question.prompt;
        input.value = "";
        feedback.textContent = "";
        input.focus();
      });
      practiceBox.append(heading, prompt, form, feedback);
      card.append(practiceBox);
      const intervalBox = document.createElement("section");
      const intervalHeading = document.createElement("h4");
      intervalHeading.textContent = "Reciprocal function: minimum on an interval";
      const intervalPrompt = document.createElement("p");
      intervalPrompt.textContent = `Find the minimum value of f(x) = 1/x on [${reciprocalInterval.start}, ${reciprocalInterval.end}].`;
      const intervalForm = document.createElement("form");
      const intervalLabel = document.createElement("label");
      intervalLabel.textContent = "Minimum value (decimal or fraction) ";
      const intervalInput = document.createElement("input");
      intervalInput.type = "text";
      intervalInput.required = true;
      intervalLabel.append(intervalInput);
      const intervalCheck = document.createElement("button");
      intervalCheck.type = "submit";
      intervalCheck.textContent = "Check minimum";
      const intervalFeedback = document.createElement("p");
      intervalFeedback.setAttribute("role", "status");
      intervalForm.append(intervalLabel, intervalCheck);
      intervalForm.addEventListener("submit", event => {
        event.preventDefault();
        intervalFeedback.textContent = gradeReciprocalIntervalMinimum(intervalInput.value)
          ? "Correct! The reciprocal function decreases on this positive interval, so its minimum occurs at the right endpoint."
          : "Try again. Compare the function values at both endpoints; the function decreases for positive x.";
      });
      intervalBox.append(intervalHeading, intervalPrompt, intervalForm, intervalFeedback);
      card.append(intervalBox);
    }
  }
  if (module.module_id === "alg2-4c-square-root-transformations") {
    const box = document.createElement("section");
    const heading = document.createElement("h4");
    heading.textContent = "Square-root transformations: guided graph practice";
    const explanation = document.createElement("p");
    explanation.textContent = "Outside multiplication changes vertical scale; a negative factor reflects across the x-axis. Inside multiplication changes horizontal scale; a negative factor reflects across the y-axis. Outside addition shifts vertically; subtracting inside shifts right.";
    const prompt = document.createElement("p");
    prompt.setAttribute("aria-live","polite");
    const graph = document.createElementNS("http://www.w3.org/2000/svg","svg");
    graph.setAttribute("viewBox","0 0 320 220");
    graph.setAttribute("width","100%");
    graph.setAttribute("role","img");
    const points = document.createElement("p");
    const form = document.createElement("form");
    const label = document.createElement("label");
    label.textContent = "Function value (decimal or fraction) ";
    const input = document.createElement("input");
    input.required = true;
    label.append(input);
    const check = document.createElement("button");
    check.type = "submit";
    check.textContent = "Check answer";
    const next = document.createElement("button");
    next.type = "button";
    next.textContent = "Next transformation";
    const feedback = document.createElement("p");
    feedback.setAttribute("role","status");
    const effectForm = document.createElement("form");
    const effectLabel = document.createElement("label");
    effectLabel.textContent = "Which transformation is shown by the parameter as written (inside or outside the radical)? ";
    const effectSelect = document.createElement("select");
    effectSelect.required = true;
    effectLabel.append(effectSelect);
    const effectCheck = document.createElement("button");
    effectCheck.type = "submit";
    effectCheck.textContent = "Check transformation";
    const effectFeedback = document.createElement("p");
    effectFeedback.setAttribute("role","status");
    effectForm.append(effectLabel,effectCheck,effectFeedback);
    let seed = 0, question;
    function draw() {
      question = transformationPractice(seed);
      const {x,equation,description} = question;
      prompt.textContent = question.prompt;
      const {xLimit,yLimit,samples} = transformationGraph(question);
      effectSelect.replaceChildren();
      const placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "Choose a transformation";
      effectSelect.append(placeholder);
      for (const key of question.choices) {
        const option = document.createElement("option");
        option.value = key;
        option.textContent = effects[key];
        effectSelect.append(option);
      }
      effectSelect.value = "";
      effectFeedback.textContent = "";
      const ns="http://www.w3.org/2000/svg";
      const project=([x,y])=>[160+140*x/xLimit,110-98*y/yLimit];
      graph.replaceChildren();
      for(const ends of [[[0,110],[320,110]],[[160,0],[160,220]]]){
        const line=document.createElementNS(ns,"line");
        for(const [key,value] of Object.entries({x1:ends[0][0],y1:ends[0][1],x2:ends[1][0],y2:ends[1][1],stroke:"currentColor"}))line.setAttribute(key,value);
        graph.append(line);
      }
      const curve=document.createElementNS(ns,"polyline");
      curve.setAttribute("points",samples.map(p=>project(p).join(",")).join(" "));
      curve.setAttribute("fill","none");
      curve.setAttribute("stroke","#176b91");
      curve.setAttribute("stroke-width","3");
      graph.append(curve);
      // Label the coordinate scale without revealing the requested function value.
      for (const [x,y,label] of [[xLimit,0,String(xLimit)],[-xLimit,0,String(-xLimit)],[0,yLimit,String(yLimit)],[0,-yLimit,String(-yLimit)],[0,0,"0"]]) {
        const [px,py]=project([x,y]);
        const tick=document.createElementNS(ns,"text");
        tick.setAttribute("data-axis-label","true");
        tick.setAttribute("x",px+(x===0?5:0));
        tick.setAttribute("y",py+(y===-yLimit?-4:14));
        tick.setAttribute("text-anchor",x===0?"start":"middle");
        tick.setAttribute("font-size","11");
        tick.setAttribute("fill","currentColor");
        tick.textContent=label;
        graph.append(tick);
      }
      const [targetX]=project([x,0]);
      const guide=document.createElementNS(ns,"line");
      for(const [key,value] of Object.entries({x1:targetX,y1:12,x2:targetX,y2:208,stroke:"currentColor","stroke-dasharray":"4 4",opacity:"0.55"}))guide.setAttribute(key,value);
      graph.append(guide);
      const targetLabel=document.createElementNS(ns,"text");
      targetLabel.setAttribute("x",targetX);
      targetLabel.setAttribute("y","10");
      targetLabel.setAttribute("text-anchor","middle");
      targetLabel.setAttribute("font-size","11");
      targetLabel.setAttribute("fill","currentColor");
      targetLabel.textContent="x = "+x;
      graph.append(targetLabel);
      graph.setAttribute("aria-label","Graph of "+equation+". "+description+" Dashed guide at x = "+x+".");
      points.textContent=description;
      input.value="";
      feedback.textContent="";
    }
    form.append(label,check,next);
    form.addEventListener("submit",event=>{
      event.preventDefault();
      feedback.textContent=gradeTransformationValue(question,input.value)?"Correct!":"Try again: evaluate the expression inside the radical first, then apply the outside operations.";
    });
    effectForm.addEventListener("submit",event=>{
      event.preventDefault();
      effectFeedback.textContent = gradeTransformationEffect(question,effectSelect.value)
        ? "Correct! " + effects[question.effect] + "."
        : "Try again: an outside factor changes vertical scale; an inside factor changes horizontal scale. Check the sign and where the parameter appears.";
    });
    next.addEventListener("click",()=>{seed=(seed+1)%transformationCount;draw();input.focus();});
    box.append(heading,explanation,prompt,graph,points,form,feedback,effectForm);
    card.append(box);
    draw();
  }
  return card;
}

try {
  const response = await fetch("/algebra2-course.json");
  if (!response.ok) throw new Error(`Course map could not be loaded (${response.status}).`);
  const catalog = await response.json();
  const modules = catalog.units.flatMap(unit => unit.modules || []);
  const readyCount = modules.filter(module => findCourseModule(catalog, module.module_id)?.available_modes?.includes("lesson")).length;
  status.textContent = `${catalog.units.length} units · ${catalog.content_standard_count} content expectations · ${catalog.embedded_process_standards.length} process standards · ${readyCount} lessons available (validation pending)`;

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
