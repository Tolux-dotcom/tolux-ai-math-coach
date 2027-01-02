import {
  answersEquivalent,
  buildRecheckItems,
  calculateMastery,
  escapeHtml,
  explanationSatisfies,
  formatMathNotation,
  selectStageItems,
  validateLessonModule
} from "./lesson-core.mjs";
import {
  courseCatalogPath,
  findCourseModule,
  validateCourseCatalog
} from "./course-core.mjs";
import {
  buildDiagnosticProgressReport,
  persistDiagnosticProgress,
  summarizeDiagnosticReadiness
} from "./diagnostic-progress.mjs";
import { persistPracticeCompletion } from "./practice-progress.mjs";
import { graphSamples, gradeReciprocalIntervalMinimum, reciprocalInterval, reciprocalIntervalEndpoints } from "./algebra2-parent-functions.mjs";

const ALGEBRA2_GRAPH_CONFIGS = {
  squareRoot: { label: "Square root · √x", min: 0, max: 9, yMin: -1, yMax: 3 },
  reciprocal: { label: "Reciprocal · 1/x", min: -4, max: 4, yMin: -4, yMax: 4 },
  cubic: { label: "Cubic · x³", min: -2, max: 2, yMin: -4, yMax: 4 },
  cubeRoot: { label: "Cube root · ∛x", min: -8, max: 8, yMin: -2, yMax: 2 },
  exponential: { label: "Exponential · 2ˣ", min: -4, max: 4, yMin: -1, yMax: 8 },
  exponential10: { label: "Exponential · 10ˣ", min: -2, max: 1, yMin: -1, yMax: 10 },
  exponentialE: { label: "Exponential · eˣ", min: -3, max: 3, yMin: -1, yMax: 8 },
  absolute: { label: "Absolute value · |x|", min: -4, max: 4, yMin: -1, yMax: 5 },
  logarithmic: { label: "Logarithm · log₂(x)", min: 0, max: 8, yMin: -3, yMax: 3 },
  logarithmic10: { label: "Logarithm · log₁₀(x)", min: 0, max: 10, yMin: -2, yMax: 2 },
  logarithmicE: { label: "Natural logarithm · ln(x)", min: 0, max: 8, yMin: -3, yMax: 3 }
};

function renderAlgebra2Graphs(familyIds = []) {
  const width = 240;
  const height = 170;
  const pad = 22;
  const graphs = familyIds.flatMap(family => {
    const config = ALGEBRA2_GRAPH_CONFIGS[family];
    if (!config) return [];

    const toX = x => pad + ((x - config.min) / (config.max - config.min)) * (width - 2 * pad);
    const toY = y => height - pad - ((y - config.yMin) / (config.yMax - config.yMin)) * (height - 2 * pad);
    const segments = [];
    let segment = [];
    const flush = () => {
      if (segment.length > 1) segments.push(segment.join(" "));
      segment = [];
    };

    for (const point of graphSamples(family, config.min, config.max, 100)) {
      if (point.y === null || point.y < config.yMin || point.y > config.yMax) {
        flush();
        continue;
      }
      segment.push(`${segment.length ? "L" : "M"}${toX(point.x).toFixed(1)},${toY(point.y).toFixed(1)}`);
    }
    flush();

    const xAxis = config.yMin <= 0 && config.yMax >= 0
      ? `<line class="algebra2-graph-axis" x1="${pad}" y1="${toY(0)}" x2="${width - pad}" y2="${toY(0)}" />`
      : "";
    const yAxis = config.min <= 0 && config.max >= 0
      ? `<line class="algebra2-graph-axis" x1="${toX(0)}" y1="${pad}" x2="${toX(0)}" y2="${height - pad}" />`
      : "";
    const verticalAsymptote = family === "reciprocal" || family.startsWith("logarithmic")
      ? `<line class="algebra2-graph-asymptote" x1="${toX(0)}" y1="${pad}" x2="${toX(0)}" y2="${height - pad}" />`
      : "";
    const horizontalAsymptote = family === "reciprocal" || family.startsWith("exponential")
      ? `<line class="algebra2-graph-asymptote" x1="${pad}" y1="${toY(0)}" x2="${width - pad}" y2="${toY(0)}" />`
      : "";
    const paths = segments.map(d => `<path class="algebra2-graph-curve" d="${d}" />`).join("");

    return [`<figure class="algebra2-graph-card"><figcaption>${escapeHtml(config.label)}</figcaption><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Sketch of ${escapeHtml(config.label)} with coordinate axes"><rect class="algebra2-graph-frame" x="${pad}" y="${pad}" width="${width - 2 * pad}" height="${height - 2 * pad}" />${xAxis}${yAxis}${verticalAsymptote}${horizontalAsymptote}${paths}<text x="${width - pad + 4}" y="${toY(0) + 4}">x</text><text x="${toX(0) + 4}" y="${pad - 5}">y</text></svg></figure>`];
  });

  if (!graphs.length) return "";
  return `<section class="algebra2-graph-section" aria-labelledby="parentGraphTitle"><h3 id="parentGraphTitle">Parent function graph sketches</h3><p>Use each sketch to connect the equation with its domain, range, intercepts, symmetry, and asymptotes. The reciprocal and logarithm sketches show their breaks or boundaries.</p><div class="algebra2-graph-grid">${graphs.join("")}</div></section>`;
}

function isReciprocalIntervalExercise(item) {
  return lessonModule?.module_id === "alg2-2a-parent-graphs-and-attributes"
    && item?.id === "A2A-P04"
    && item.parent_graph_exercise === "reciprocal_interval";
}

function renderReciprocalIntervalExercise() {
  const { family, start, end } = reciprocalInterval;
  const x = value => 156 + 24 * value;
  const y = value => 94 - 20 * value;
  const coordinate = point => `${x(point.x).toFixed(2)},${y(point.y).toFixed(2)}`;
  const full = [];
  let current = [];
  const flush = () => {
    if (current.length > 1) full.push(`M${current.join(" L")}`);
    current = [];
  };
  for (const point of graphSamples(family, -5, 5, 120)) {
    if (point.y === null || Math.abs(point.y) > 3.5) flush();
    else current.push(coordinate(point));
  }
  flush();
  const focus = graphSamples(family, start, end, 36).map(coordinate);
  const [a, b] = reciprocalIntervalEndpoints();
  return `<figure class="algebra2-graph-card algebra2-exercise-graph">
    <figcaption>Reciprocal graph: marked interval 1 ≤ x ≤ 4</figcaption>
    <svg viewBox="0 0 312 184" role="img" aria-label="Reciprocal graph with separate branches on either side of x equals zero. The marked interval starts at (1, 1) and ends at (4, one quarter).">
      <rect class="algebra2-graph-frame" x="24" y="18" width="264" height="152" />
      <path class="algebra2-graph-axis" d="M24,94 H288 M156,18 V170" />
      ${full.map(path => `<path class="algebra2-graph-curve algebra2-exercise-parent" d="${path}" />`).join("")}
      <path class="algebra2-graph-curve algebra2-exercise-interval" d="M${focus.join(" L")}" />
      <circle class="algebra2-exercise-dot" cx="${x(a.x)}" cy="${y(a.y)}" r="3.5" />
      <circle class="algebra2-exercise-dot" cx="${x(b.x)}" cy="${y(b.y)}" r="3.5" />
      <text x="${x(a.x) - 12}" y="${y(a.y) - 9}">(1, 1)</text>
      <text x="${x(b.x) - 20}" y="${y(b.y) + 18}">(4, ¼)</text>
      <text x="291" y="98">x</text><text x="160" y="15">y</text>
    </svg>
  </figure>`;
}

function renderInverseGraphs(graphs = []) {
  const rendered = graphs.flatMap(graph => {
    const bounds = [graph.x_min, graph.x_max, graph.y_min, graph.y_max];
    if (!bounds.every(Number.isFinite) || graph.x_min >= graph.x_max || graph.y_min >= graph.y_max) return [];
    const width = 360;
    const height = 320;
    const pad = 36;
    const toX = x => pad + ((x - graph.x_min) / (graph.x_max - graph.x_min)) * (width - 2 * pad);
    const toY = y => height - pad - ((y - graph.y_min) / (graph.y_max - graph.y_min)) * (height - 2 * pad);
    const makePath = points => {
      if (!Array.isArray(points) || points.length < 2 || !points.every(point => Number.isFinite(point.x) && Number.isFinite(point.y))) return "";
      return points.map((point, index) => `${index ? "L" : "M"}${toX(point.x).toFixed(1)},${toY(point.y).toFixed(1)}`).join(" ");
    };
    const first = Math.max(graph.x_min, graph.y_min);
    const last = Math.min(graph.x_max, graph.y_max);
    const mirror = last > first
      ? `<path class="inverse-graph-mirror" d="M${toX(first).toFixed(1)},${toY(first).toFixed(1)} L${toX(last).toFixed(1)},${toY(last).toFixed(1)}" />`
      : "";
    const axes = `${graph.y_min <= 0 && graph.y_max >= 0 ? `<line class="algebra2-graph-axis" x1="${pad}" y1="${toY(0)}" x2="${width - pad}" y2="${toY(0)}" />` : ""}${graph.x_min <= 0 && graph.x_max >= 0 ? `<line class="algebra2-graph-axis" x1="${toX(0)}" y1="${pad}" x2="${toX(0)}" y2="${height - pad}" />` : ""}`;
    const functionPath = makePath(graph.function_points);
    const inversePath = makePath(graph.inverse_points);
    if (!functionPath || !inversePath) return [];
    return [`<figure class="inverse-graph-card"><figcaption>${escapeHtml(graph.title || "Function and inverse graph")}</figcaption><p><span class="inverse-graph-key inverse-graph-key-function">${escapeHtml(graph.function_label || "f(x)")}</span><span class="inverse-graph-key inverse-graph-key-inverse">${escapeHtml(graph.inverse_label || "f⁻¹(x)")}</span><span class="inverse-graph-key inverse-graph-key-mirror">mirror y=x</span></p><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(graph.function_label || "Function")} and ${escapeHtml(graph.inverse_label || "its inverse")} reflect across y equals x"><rect class="algebra2-graph-frame" x="${pad}" y="${pad}" width="${width - 2 * pad}" height="${height - 2 * pad}" />${axes}${mirror}<path class="inverse-graph-function" d="${functionPath}" /><path class="inverse-graph-inverse" d="${inversePath}" /><text x="${width - pad + 5}" y="${toY(0) + 4}">x</text><text x="${toX(0) + 4}" y="${pad - 6}">y</text></svg></figure>`];
  });
  return rendered.length
    ? `<section class="inverse-graph-section" aria-labelledby="inverseGraphTitle"><h3 id="inverseGraphTitle">Function and inverse: a reflection across y=x</h3><div class="inverse-graph-grid">${rendered.join("")}</div></section>`
    : "";
}

function displayText(value) {
  return escapeHtml(formatMathNotation(value));
}

const SUPABASE_URL = window.TOLUX_PUBLIC_CONFIG.url;
const SUPABASE_PUBLISHABLE_KEY =
  window.TOLUX_PUBLIC_CONFIG.publishableKey;

const supabaseClient = window.supabase?.createClient
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
  : null;

const lessonTitle = document.querySelector("#lessonTitle");
const lessonTeks = document.querySelector("#lessonTeks");
const backDashboardLink = document.querySelector(".back-dashboard");
const lessonStage = document.querySelector("#lessonStage");
const lessonContent = document.querySelector("#lessonContent");
const lessonAnswerArea = document.querySelector("#lessonAnswerArea");
const lessonAnswer = document.querySelector("#lessonAnswer");
const submitLessonAnswer = document.querySelector("#submitLessonAnswer");
const lessonFeedback = document.querySelector("#lessonFeedback");
const nextLessonStep = document.querySelector("#nextLessonStep");
const lessonHelp = document.querySelector("#lessonHelp");
const lessonStuckBtn = document.querySelector("#lessonStuckBtn");
const lessonExplainBtn = document.querySelector("#lessonExplainBtn");
const lessonSimilarBtn = document.querySelector("#lessonSimilarBtn");
const lessonProgressBar = document.querySelector("#lessonProgressBar");
const lessonPath = document.querySelector("#lessonPath");
const lessonGoal = document.querySelector("#lessonGoal");

let lessonModule = null;
let stageIndex = 0;
let currentStageType = null;
let stageItems = [];
let currentItemIndex = 0;
let lessonQuestionRevision = 0;
let workedExampleIndex = 0;
let hintLevel = 0;
let activeSimilarItem = null;
let activeSimilarUsageKey = null;
let masteryResults = [];
let masterySummary = null;
let missedMasteryItems = [];
let recheckItems = [];
let recheckResults = [];
let recheckUsageKeys = new Map();
let lessonLocked = false;
let isSubscriber = false;
let isAdministrator = false;
let includeDiagnostic = false;
let completionReport = null;
let diagnosticReport = null;
let lessonOwnerId = null;
let completionSavePromise = null;
let diagnosticSavePromise = null;
let trialHeartbeatTimer = null;

const countedLessonInteractions = new Set();
const itemRecords = new Map();
const lessonStartedAt = Date.now();

function getItemRecord(item) {
  if (!itemRecords.has(item.id)) {
    itemRecords.set(item.id, {
      item_id: item.id,
      attempt_count: 0,
      first_attempt_correct: null,
      hint_count: 0,
      first_error_tag: null
    });
  }

  return itemRecords.get(item.id);
}

function recordAttempt(item, correct) {
  const record = getItemRecord(item);
  record.attempt_count += 1;

  if (record.first_attempt_correct === null) {
    record.first_attempt_correct = correct;
  }

  if (!correct && !record.first_error_tag) {
    record.first_error_tag = item.diagnostic_tag || "unknown";
  }
}

function currentFlowStage() {
  return lessonModule?.lesson_flow?.[stageIndex] || null;
}

function findStageIndex(type) {
  return lessonModule.lesson_flow.findIndex(stage => stage.type === type);
}

function updateLessonPath() {
  if (!lessonPath || !lessonModule) return;

  const visibleFlow = lessonModule.lesson_flow
    .map((stage, index) => ({ stage, index }))
    .filter(({ stage }) => includeDiagnostic || stage.type !== "prerequisite_diagnostic");

  lessonPath.innerHTML = visibleFlow
    .map(({ stage, index }, visibleIndex) => {
      const state = index < stageIndex
        ? "complete"
        : index === stageIndex
          ? "current"
          : "upcoming";
      const current = index === stageIndex ? ' aria-current="step"' : "";

      return `
        <li class="lesson-path-${state}"${current}>
          <span>${index < stageIndex ? "✓" : visibleIndex + 1}</span>
          ${displayText(stage.label)}
        </li>
      `;
    })
    .join("");
}

function updateProgress() {
  if (!lessonModule) return;

  const stageCount = lessonModule.lesson_flow.length - (includeDiagnostic ? 0 : 1);
  const effectiveStageIndex = stageIndex - (includeDiagnostic ? 0 : 1);
  let withinStage = 0;

  if (stageItems.length > 0) {
    withinStage = currentItemIndex / stageItems.length;
  } else if (currentStageType === "worked_examples") {
    const worked = lessonModule.items.filter(item => item.type === "worked_example");
    withinStage = worked.length ? workedExampleIndex / worked.length : 0;
  }

  const percent = Math.max(
    2,
    Math.min(100, Math.round(((effectiveStageIndex + withinStage) / stageCount) * 100))
  );

  lessonProgressBar.style.width = `${percent}%`;
  lessonProgressBar.setAttribute("aria-valuenow", String(percent));
  updateLessonPath();
}

function showInterface({ answer = false, help = false, next = false } = {}) {
  lessonAnswerArea.style.display = answer ? "block" : "none";
  lessonHelp.style.display = help ? "flex" : "none";
  nextLessonStep.style.display = next ? "inline-block" : "none";
}

function setFeedback(html = "") {
  lessonFeedback.innerHTML = html;
}

function showFatalLessonError(message) {
  lessonStage.textContent = "Lesson unavailable";
  lessonContent.innerHTML = `
    <div class="lesson-state lesson-state-error">
      <h2>We could not open this lesson</h2>
      <p>${escapeHtml(message)}</p>
      <a class="lesson-link-button" href="/">Return to Dashboard</a>
    </div>
  `;
  showInterface();
}

async function getLessonSession() {
  if (!supabaseClient) return null;

  const { data, error } = await boundedLessonSession(() => supabaseClient.auth.getSession());
  const session = error ? null : data?.session;
  const ownerId = session?.user?.id;
  if (!session?.access_token || !ownerId) return null;
  if (!lessonOwnerId) lessonOwnerId = ownerId;
  return ownerId === lessonOwnerId ? session : null;
}

async function refreshLessonSession() {
  if (!supabaseClient || !lessonOwnerId) return null;
  const { data, error } = await boundedLessonSession(() => supabaseClient.auth.refreshSession());
  const session = error ? null : data?.session;
  return session?.access_token && session?.user?.id === lessonOwnerId ? session : null;
}

async function boundedLessonSession(operation) {
  let timer;
  try {
    // Bound the await, not SDK execution. Late replies must not resume this
    // lesson's owner binding or access/save work after the deadline expires.
    return await Promise.race([
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Lesson session check timed out. Please try again.")), 15000);
      }),
      Promise.resolve().then(operation)
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLessonAccessResponse(url, options = {}) {
  const controller = new AbortController();
  let timer;
  try {
    // Bound both headers and JSON. Abort is best-effort; a late reply cannot
    // resume the caller or grant access after this await has expired.
    return await Promise.race([
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error("Lesson access check timed out. Please try again."));
          controller.abort();
        }, 15000);
      }),
      Promise.resolve().then(async () => {
        const response = await fetch(url, { ...options, signal: controller.signal });
        // Do not let a stalled unauthorized body prevent the one token refresh.
        const data = response.status === 401 ? {} : await response.json();
        return { status: response.status, ok: response.ok, json: async () => data };
      })
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function fetchWithLessonSession(url, options = {}, requestImpl = fetch) {
  let session = await getLessonSession();
  if (!session) return { response: null, session: null };

  const request = activeSession => requestImpl(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${activeSession.access_token}`
    }
  });

  let response = await request(session);

  if (response.status === 401) {
    if (!(await getLessonSession())) return { response: null, session: null };
    const refreshedSession = await refreshLessonSession();

    if (refreshedSession && await getLessonSession()) {
      session = refreshedSession;
      response = await request(session);
    }
  }

  return await getLessonSession() ? { response, session } : { response: null, session: null };
}

function showLessonUpgrade(message) {
  lessonLocked = true;
  setFeedback(`
    <div class="lesson-state lesson-state-warning">
      <strong>Upgrade to continue</strong>
      <p>${escapeHtml(message)}</p>
      <a class="lesson-link-button" href="/#pricingSection">View Tolux Plans</a>
    </div>
  `);

  lessonAnswer.disabled = true;
  submitLessonAnswer.disabled = true;
  lessonStuckBtn.disabled = true;
  lessonExplainBtn.disabled = true;
  lessonSimilarBtn.disabled = true;
  nextLessonStep.style.display = "none";
}

async function ensureLessonAccess(item, interactionKey = item?.id) {
  if (!item || lessonLocked) return false;
  const revision = lessonQuestionRevision, stage = currentStageType;
  const index = currentItemIndex, activeItem = getCurrentItem();
  const isCurrent = () => !lessonLocked && revision === lessonQuestionRevision &&
    stage === currentStageType && index === currentItemIndex && activeItem === getCurrentItem();

  const key = interactionKey || item.id || item.prompt;

  try {
    const authenticatedSession = await getLessonSession();
    if (!isCurrent()) return false;
    // The two public readiness items do not create an authenticated lesson owner.
    // Only the server's explicit free-diagnostic response can grant this access.
    if (!authenticatedSession && !lessonOwnerId && currentStageType === "diagnostic" &&
        lessonModule?.module_id === "alg1-a5a-linear-equations" &&
        ["A5A-D01", "A5A-D02"].includes(item.id)) {
      const response = await fetchLessonAccessResponse("/api/lesson-usage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id })
      });
      const data = await response.json();
      // An anonymous grant belongs to the identity snapshot that requested it.
      // If sign-in occurred while waiting, retry through authenticated access
      // instead of grading this response under a newly identified student.
      const currentSession = await getLessonSession();
      if (!isCurrent()) return false;
      if (currentSession || lessonOwnerId) {
        setFeedback('<strong>Account changed.</strong><p>Check your answer again to continue using the signed-in account.</p>');
        return false;
      }
      return Boolean(response.ok && data.allowed && data.isFreeDiagnostic);
    }
    if (!authenticatedSession) {
      setFeedback('<strong>Sign in required.</strong><p>Sign in to the account that started this lesson.</p>');
      return false;
    }
    if (countedLessonInteractions.has(key)) return true;
    const { response, session } = await fetchWithLessonSession(
      "/api/lesson-usage",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: item.id
        })
      }, fetchLessonAccessResponse
    );

    if (!isCurrent()) return false;
    if (!session || !response) {
      setFeedback(`
        <div class="lesson-state lesson-state-warning">
          <strong>Sign in required</strong>
          <p>Please return to the dashboard and sign in before checking this answer.</p>
          <a class="lesson-link-button" href="/">Go to Sign In</a>
        </div>
      `);
      return false;
    }

    const data = await response.json();
    if (!(await getLessonSession())) return false;
    if (!isCurrent()) return false;

    if (response.ok && data.allowed) {
      countedLessonInteractions.add(key);
      isSubscriber = Boolean(data.isSubscriber);
      isAdministrator = Boolean(data.isAdministrator);
      return true;
    }

    if (data.limitReached) {
      showLessonUpgrade(
        data.error || "You've completed your 10-minute free learning trial."
      );
      return false;
    }

    setFeedback(`
      <div class="lesson-state lesson-state-error">
        <strong>Unable to continue</strong>
        <p>${escapeHtml(data.error || "Please try again.")}</p>
      </div>
    `);
  } catch (error) {
    if (!isCurrent()) return false;
    console.error("Lesson access check failed:", error);
    setFeedback(`
      <div class="lesson-state lesson-state-error">
        <strong>Connection problem</strong>
        <p>Please check your connection and try again.</p>
      </div>
    `);
  }

  return false;
}

function isPublicReadinessQuestion() {
  return currentStageType === "diagnostic" &&
    lessonModule?.module_id === "alg1-a5a-linear-equations" &&
    ["A5A-D01", "A5A-D02"].includes(getCurrentItem()?.id);
}

async function sendTrialHeartbeat() {
  if (
    lessonLocked ||
    isSubscriber || isAdministrator ||
    document.visibilityState !== "visible" ||
    currentStageType === "prerequisite_diagnostic" || isPublicReadinessQuestion()
  ) {
    return;
  }

  try {
    const { response } = await fetchWithLessonSession(
      "/api/trial-heartbeat",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activeSeconds: 15 })
      }
    );
    if (!response) return;
    const data = await response.json();
    if (!(await getLessonSession())) return;
    // A free-trial request may finish after a newer lesson-access response
    // confirmed paid/admin access. Its old limit must not lock that lesson.
    if (isSubscriber || isAdministrator || isPublicReadinessQuestion()) return;
    if (data.limitReached) {
      showLessonUpgrade(
        data.error || "You've completed your 10-minute free learning trial."
      );
    }
  } catch (error) {
    console.error("Lesson trial heartbeat failed:", error);
  }
}

if (typeof window.setInterval === "function") {
  trialHeartbeatTimer = window.setInterval(sendTrialHeartbeat, 15000);
  window.addEventListener("pagehide", () => {
    if (trialHeartbeatTimer) window.clearInterval(trialHeartbeatTimer);
  });
}

function renderSolutionSteps(item, heading = "Step-by-step solution") {
  if (!Array.isArray(item.solution_steps) || item.solution_steps.length === 0) {
    return "";
  }

  const steps = item.solution_steps
    .map((step, index) => `
      <li>
        <span class="solution-step-number">${index + 1}</span>
        <div>
          <div class="math-line">${displayText(step.equation)}</div>
          <p>${displayText(step.explanation)}</p>
        </div>
      </li>
    `)
    .join("");

  return `
    <div class="solution-panel">
      <h3>${escapeHtml(heading)}</h3>
      <ol class="solution-steps">${steps}</ol>
    </div>
  `;
}

function stageHeading(type) {
  const labels = {
    diagnostic: "Quick Readiness Check",
    guided_practice: "Solve with Tolux",
    independent_practice: "Your Turn",
    mastery_check: "Mastery Check",
    recheck: "Remediation Recheck"
  };

  return labels[type] || "Lesson Question";
}

function getCurrentItem() {
  return activeSimilarItem || stageItems[currentItemIndex] || null;
}

function currentUsageKey(item) {
  if (activeSimilarItem) return activeSimilarUsageKey || item.id;
  if (currentStageType === "recheck") {
    return recheckUsageKeys.get(item.id) || item.id;
  }
  return item.id;
}

function renderCurrentQuestion() {
  lessonQuestionRevision += 1;
  const item = getCurrentItem();

  if (!item) {
    advanceAfterQuestionStage();
    return;
  }

  hintLevel = 0;
  const isSimilar = Boolean(activeSimilarItem);
  const isMastery = currentStageType === "mastery_check" && !isSimilar;
  const heading = isSimilar ? "Similar Problem" : stageHeading(currentStageType);
  const counter = isSimilar
    ? "Practice the same skill"
    : `${currentItemIndex + 1} of ${stageItems.length}`;

  lessonStage.textContent = `${heading} • ${counter}`;
  lessonContent.innerHTML = `
    <div class="question-header">
      <span class="difficulty-badge">${escapeHtml(item.difficulty || "Practice")}</span>
      <span>${escapeHtml(item.id || "")}</span>
    </div>
    <h2>${escapeHtml(heading)}</h2>
    <div class="math-prompt">${displayText(item.prompt)}</div>
    ${isReciprocalIntervalExercise(item) ? renderReciprocalIntervalExercise() : ""}
    ${item.explanation_prompt ? `
      <div class="explanation-field">
        <label for="lessonExplanation">
          <strong>${displayText(item.explanation_prompt)}</strong>
        </label>
        ${item.explanation_guidance ? `
          <p class="explanation-guidance">
            ${displayText(item.explanation_guidance)}
          </p>
        ` : ""}
        <textarea
          id="lessonExplanation"
          rows="4"
          placeholder="Explain your reasoning in your own words"
        ></textarea>
      </div>
    ` : ""}
    ${isMastery ? `
      <p class="mastery-note">
        Work independently. Tolux will review all five responses together.
      </p>
    ` : ""}
  `;

  lessonAnswer.value = "";
  lessonAnswer.placeholder = item.answer_placeholder || "Type your answer here";
  showInterface({ answer: true, help: !isMastery, next: false });
  lessonAnswer.disabled = false;
  submitLessonAnswer.disabled = false;
  lessonStuckBtn.disabled = false;
  lessonExplainBtn.disabled = false;
  lessonSimilarBtn.disabled = false;
  setFeedback(
    isSimilar
      ? "<strong>Practice the same skill.</strong> Solve this problem, then Tolux will return you to the original question."
      : ""
  );
  updateProgress();
  lessonAnswer.focus();
}

function startQuestionStage(type, items) {
  currentStageType = type;
  stageItems = items || selectStageItems(lessonModule, type);
  currentItemIndex = 0;
  activeSimilarItem = null;
  activeSimilarUsageKey = null;

  if (stageItems.length === 0) {
    advanceStage();
    return;
  }

  renderCurrentQuestion();
}

function renderConceptStage() {
  currentStageType = "concept";
  stageItems = [];
  const cards = lessonModule.concept_cards
    .map(card => `
      <article class="concept-card">
        <span>${escapeHtml(card.id)}</span>
        <h3>${escapeHtml(card.title)}</h3>
        <p>${displayText(card.content)}</p>
      </article>
    `)
    .join("");

  lessonStage.textContent = `${includeDiagnostic ? 2 : 1}. Learn the Concept`;
  lessonContent.innerHTML = `
    <h2>Learn the ideas before using the steps</h2>
    <p class="lesson-intro">
      Read each card carefully. The equations are shown directly so you can
      connect every explanation to the mathematics.
    </p>
    <div class="concept-grid">${cards}</div>
    ${renderAlgebra2Graphs(lessonModule.graph_families)}
    ${renderInverseGraphs(lessonModule.inverse_graphs)}
    <button id="continueLessonBtn" class="lesson-primary-button" type="button">
      Continue to Worked Examples →
    </button>
  `;
  showInterface();
  setFeedback();
  updateProgress();
  document.querySelector("#continueLessonBtn")
    .addEventListener("click", advanceStage);
}

function buildDiagnosticCompletionReport() {
  if (diagnosticReport) return diagnosticReport;

  diagnosticReport = buildDiagnosticProgressReport({
    moduleId: lessonModule.module_id,
    items: selectStageItems(lessonModule, "diagnostic"),
    itemRecords: [...itemRecords.values()],
    ownerId: lessonOwnerId,
    completionId: generateCompletionId(),
    timeOnSkillSeconds: (Date.now() - lessonStartedAt) / 1000
  });
  return diagnosticReport;
}

async function saveDiagnosticCompletion() {
  const report = buildDiagnosticCompletionReport();
  return persistDiagnosticProgress({
    report,
    persistOwned: () => persistPracticeCompletion({
      report,
      getSession: getLessonSession,
      refreshSession: refreshLessonSession
    })
  });
}

function renderDiagnosticOutcome() {
  currentStageType = "diagnostic_outcome";
  stageItems = [];
  const items = selectStageItems(lessonModule, "diagnostic");
  const summary = summarizeDiagnosticReadiness(items, [...itemRecords.values()]);
  const reviewMarkup = summary.missedItems.length
    ? summary.missedItems.map(item => `
        <article class="remediation-card">
          <span>${escapeHtml(item.id)}</span>
          <h3>${escapeHtml(
            lessonModule.misconception_routes?.[item.diagnostic_tag]?.teacher_signal ||
            "Prerequisite review"
          )}</h3>
          <p>${displayText(item.tutor_behavior)}</p>
        </article>
      `).join("")
    : `<p>You showed the prerequisite skills needed to begin this lesson.</p>`;

  lessonStage.textContent = "Readiness Result";
  lessonContent.innerHTML = `
    <div class="lesson-complete diagnostic-result">
      <h2>${escapeHtml(summary.readinessLabel)}</h2>
      <p class="mastery-score">${summary.scorePercent}%</p>
      <p>You answered ${summary.correctCount} of ${summary.total} readiness questions correctly on the first attempt.</p>
      ${summary.missedItems.length ? `
        <h3>Review these prerequisite skills</h3>
        <div class="remediation-grid">${reviewMarkup}</div>
      ` : reviewMarkup}
      <p id="diagnosticSaveStatus" class="completion-save-status" role="status">
        Saving your readiness result…
      </p>
      <button id="retryDiagnosticSaveBtn" class="lesson-link-button" type="button" hidden>
        Retry result save
      </button>
      <button id="continueAfterDiagnosticBtn" class="lesson-primary-button" type="button">
        Continue to Lesson →
      </button>
      <a class="lesson-link-button" href="/">Return to Dashboard</a>
    </div>
  `;
  showInterface();
  setFeedback();
  updateProgress();

  const saveStatus = document.querySelector("#diagnosticSaveStatus");
  const retryButton = document.querySelector("#retryDiagnosticSaveBtn");
  const retrySave = () => {
    retryButton.disabled = true;
    saveStatus.textContent = "Saving your readiness result…";
    diagnosticSavePromise = saveDiagnosticCompletion()
      .then(result => {
        saveStatus.textContent = result.synced
          ? "Readiness result saved to your Tolux account."
          : result.deviceOnly
            ? "Readiness result saved on this device only. Sign in before a future diagnostic to sync it across devices."
            : result.pendingSaved
              ? "Saved on this device for the account that started this diagnostic. Open the dashboard while signed in to retry."
              : "This result is visible now but could not be stored. Keep this page open and try again.";
        retryButton.hidden = Boolean(result.synced || result.deviceOnly);
      })
      .catch(error => {
        console.warn("Diagnostic result save failed:", error);
        saveStatus.textContent = "Unable to confirm a result save. Keep this page open and try again.";
        retryButton.hidden = false;
      })
      .finally(() => {
        retryButton.disabled = false;
      });
    return diagnosticSavePromise;
  };

  retryButton.addEventListener("click", retrySave);
  document.querySelector("#continueAfterDiagnosticBtn")
    .addEventListener("click", advanceStage);
  retrySave();
}

function renderWorkedExample() {
  const workedItems = lessonModule.items.filter(
    item => item.type === "worked_example"
  );
  const item = workedItems[workedExampleIndex];

  if (!item) {
    advanceStage();
    return;
  }

  currentStageType = "worked_examples";
  stageItems = [];
  const isLast = workedExampleIndex === workedItems.length - 1;

  lessonStage.textContent =
    `${includeDiagnostic ? 3 : 2}. Worked Examples • ${workedExampleIndex + 1} of ${workedItems.length}`;
  lessonContent.innerHTML = `
    <div class="question-header">
      <span class="difficulty-badge">${escapeHtml(item.difficulty)}</span>
      <span>${escapeHtml(item.id)}</span>
    </div>
    <h2>Watch Tolux solve one step at a time</h2>
    <div class="math-prompt">${displayText(item.prompt)}</div>
    ${renderSolutionSteps(item)}
    <button id="workedNextBtn" class="lesson-primary-button" type="button">
      ${isLast ? "Continue to Guided Practice →" : "Next Worked Example →"}
    </button>
  `;
  showInterface();
  setFeedback();
  updateProgress();

  document.querySelector("#workedNextBtn").addEventListener("click", () => {
    workedExampleIndex += 1;
    if (workedExampleIndex >= workedItems.length) advanceStage();
    else renderWorkedExample();
  });
}

function renderCompletion() {
  currentStageType = "complete";
  stageItems = [];
  lessonStage.textContent = "Lesson Complete";
  lessonProgressBar.style.width = "100%";
  lessonProgressBar.setAttribute("aria-valuenow", "100");
  stageIndex = lessonModule.lesson_flow.length;
  updateLessonPath();

  lessonContent.innerHTML = `
    <div class="lesson-complete">
      <div class="completion-mark" aria-hidden="true">✓</div>
      <h2>${escapeHtml(masterySummary.label)}</h2>
      <p class="mastery-score">${masterySummary.scorePercent}%</p>
      <p>
        You answered ${masterySummary.correctCount} of
        ${masterySummary.total} mastery questions correctly.
      </p>
      <p>
        You completed TEKS ${escapeHtml(lessonModule.teks.join(", "))}:
        ${escapeHtml(lessonModule.title)}.
      </p>
      <p id="completionSaveStatus" class="completion-save-status" role="status">
        Saving your mastery progress…
      </p>
      <button id="retryLessonSaveBtn" class="lesson-link-button" type="button" hidden>
        Retry progress save
      </button>
      <button
        id="returnDashboardBtn"
        class="lesson-link-button"
        type="button"
        disabled
      >
        Return to Dashboard
      </button>
    </div>
  `;
  showInterface();
  setFeedback();
  const returnDashboardBtn = document.querySelector("#returnDashboardBtn");
  const completionSaveStatus = document.querySelector("#completionSaveStatus");
  const retryLessonSaveBtn = document.querySelector("#retryLessonSaveBtn");

  const retrySave = () => {
    retryLessonSaveBtn.disabled = true;
    returnDashboardBtn.disabled = true;
    completionSaveStatus.textContent = "Saving your mastery progress…";
    completionSavePromise = saveLessonCompletion()
      .then(result => {
        completionSaveStatus.textContent = result.synced
          ? "Progress saved. Your dashboard and My Progress are up to date."
          : result.pendingSaved
            ? "Saved on this device for the account that started this lesson. Open the dashboard while signed in to retry."
            : "Progress could not be saved to your account or this device. Keep this page open and try again.";
        retryLessonSaveBtn.hidden = result.synced;
      })
      .catch(error => {
        console.warn("Lesson progress save failed:", error);
        completionSaveStatus.textContent = "Unable to confirm a progress save. Keep this page open and try again.";
        retryLessonSaveBtn.hidden = false;
      })
      .finally(() => {
        returnDashboardBtn.disabled = false;
        retryLessonSaveBtn.disabled = false;
      });
    return completionSavePromise;
  };
  retryLessonSaveBtn.addEventListener("click", retrySave);
  retrySave();

  returnDashboardBtn.addEventListener("click", async () => {
    await completionSavePromise;
    window.location.href = "/";
  });
}

function generateCompletionId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();

  const bytes = new Uint8Array(16);
  if (window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }

  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map(value => value.toString(16).padStart(2, "0"));
  return [
    hex.slice(0, 4).join(""),
    hex.slice(4, 6).join(""),
    hex.slice(6, 8).join(""),
    hex.slice(8, 10).join(""),
    hex.slice(10).join("")
  ].join("-");
}

function buildLessonCompletionReport() {
  if (completionReport) return completionReport;

  completionReport = {
    completion_id: generateCompletionId(),
    owner_user_id: lessonOwnerId,
    module_id: lessonModule.module_id,
    completed_at: new Date().toISOString(),
    mastery_label: masterySummary.label,
    mastery_score: masterySummary.scorePercent,
    is_subscriber: isSubscriber,
    time_on_skill_seconds: Math.round((Date.now() - lessonStartedAt) / 1000),
    item_records: [...itemRecords.values()]
  };

  return completionReport;
}

async function saveLessonCompletion() {
  // Tutor and Practice share the same server report and owner-safe recovery contract.
  return persistPracticeCompletion({
    report: buildLessonCompletionReport(),
    getSession: getLessonSession,
    refreshSession: refreshLessonSession
  });
}

function remediationReviewMarkup() {
  return missedMasteryItems
    .map(item => {
      const route = lessonModule.misconception_routes[item.diagnostic_tag];

      return `
        <article class="remediation-card">
          <span>${escapeHtml(route?.error_code || item.diagnostic_tag)}</span>
          <h3>${escapeHtml(route?.teacher_signal || "Targeted review")}</h3>
          <p><strong>Question:</strong> ${displayText(item.prompt)}</p>
          <p><strong>Correct answer:</strong> ${displayText(item.answer_key)}</p>
          <p>${displayText(item.tutor_behavior)}</p>
        </article>
      `;
    })
    .join("");
}

function prepareRecheckItems() {
  const count = lessonModule.mastery_policy.recheck_after_remediation_items || 2;
  recheckItems = buildRecheckItems(lessonModule, missedMasteryItems, count);
  recheckUsageKeys = new Map();

  recheckItems.forEach((item, index) => {
    const missed = missedMasteryItems[index % missedMasteryItems.length];
    recheckUsageKeys.set(item.id, missed.id);
  });
}

function renderRemediationStage() {
  currentStageType = "remediation";
  stageItems = [];
  prepareRecheckItems();
  lessonStage.textContent = "7. Next Best Step • Targeted Remediation";
  lessonContent.innerHTML = `
    <h2>Let’s repair the exact skills that caused difficulty</h2>
    <p class="lesson-intro">
      Your mastery score was ${masterySummary.scorePercent}%. Review the items
      below, then complete a ${recheckItems.length}-question recheck before
      trying mastery again.
    </p>
    <div class="remediation-grid">${remediationReviewMarkup()}</div>
    <button id="startRecheckBtn" class="lesson-primary-button" type="button">
      Start Targeted Recheck →
    </button>
  `;
  showInterface();
  setFeedback();
  updateProgress();
  document.querySelector("#startRecheckBtn").addEventListener("click", () => {
    recheckResults = [];
    startQuestionStage("recheck", recheckItems);
  });
}

function renderRemediationOutcome() {
  const allCorrect =
    recheckResults.length === recheckItems.length &&
    recheckResults.every(result => result.correct);

  currentStageType = "remediation_outcome";
  stageItems = [];
  lessonStage.textContent = "7. Next Best Step • Recheck Complete";

  if (allCorrect) {
    lessonContent.innerHTML = `
      <div class="lesson-state lesson-state-success">
        <h2>Targeted remediation complete</h2>
        <p>You corrected the prerequisite skills. Now retake the five-question mastery check.</p>
        <button id="retakeMasteryBtn" class="lesson-primary-button" type="button">
          Retake Mastery Check →
        </button>
      </div>
    `;
    document.querySelector("#retakeMasteryBtn").addEventListener("click", () => {
      masteryResults = [];
      masterySummary = null;
      missedMasteryItems = [];
      stageIndex = findStageIndex("mastery_check");
      renderStage();
    });
  } else {
    lessonContent.innerHTML = `
      <div class="lesson-state lesson-state-warning">
        <h2>More focused practice is needed</h2>
        <p>Review the targeted explanation once more, then try the recheck again.</p>
        <button id="retryRemediationBtn" class="lesson-primary-button" type="button">
          Review and Try Again →
        </button>
      </div>
    `;
    document.querySelector("#retryRemediationBtn")
      .addEventListener("click", renderRemediationStage);
  }

  showInterface();
  setFeedback();
  updateProgress();
}

function renderFinalStage() {
  if (masterySummary?.mastered) renderCompletion();
  else renderRemediationStage();
}

function renderStage() {
  const stage = currentFlowStage();

  if (!stage) {
    showFatalLessonError("The lesson path is incomplete.");
    return;
  }

  activeSimilarItem = null;
  activeSimilarUsageKey = null;
  hintLevel = 0;
  workedExampleIndex = 0;

  switch (stage.type) {
    case "prerequisite_diagnostic":
      startQuestionStage("diagnostic", selectStageItems(lessonModule, "diagnostic"));
      break;
    case "concept":
      renderConceptStage();
      break;
    case "worked_examples":
      renderWorkedExample();
      break;
    case "guided_practice":
      startQuestionStage(
        "guided_practice",
        selectStageItems(lessonModule, "guided_practice")
      );
      break;
    case "independent_practice":
      startQuestionStage(
        "independent_practice",
        selectStageItems(lessonModule, "independent_practice")
      );
      break;
    case "mastery_check":
      masteryResults = [];
      startQuestionStage(
        "mastery_check",
        selectStageItems(lessonModule, "mastery_check")
      );
      break;
    case "remediation_or_complete":
      renderFinalStage();
      break;
    default:
      showFatalLessonError(`Unsupported lesson stage: ${stage.type}.`);
  }
}

function advanceStage() {
  stageIndex += 1;
  renderStage();
}

function advanceAfterQuestionStage() {
  if (currentStageType === "diagnostic") {
    renderDiagnosticOutcome();
    return;
  }

  if (currentStageType === "mastery_check") {
    finalizeMastery();
    return;
  }

  if (currentStageType === "recheck") {
    renderRemediationOutcome();
    return;
  }

  advanceStage();
}

function advanceQuestion() {
  currentItemIndex += 1;

  if (currentItemIndex >= stageItems.length) {
    advanceAfterQuestionStage();
  } else {
    renderCurrentQuestion();
  }
}

function finalizeMastery() {
  masterySummary = calculateMastery(
    masteryResults,
    lessonModule.mastery_policy
  );
  missedMasteryItems = masteryResults
    .filter(result => !result.correct)
    .map(result => result.item);
  stageIndex = findStageIndex("remediation_or_complete");
  renderStage();
}

let lessonAnswerCheckPending = false;
async function checkCurrentAnswer() {
  // Click and Enter share one in-flight check. Do not add duplicate assessed
  // responses while access is pending or after the controls are completed.
  if (lessonAnswerCheckPending || submitLessonAnswer.disabled) return;
  lessonAnswerCheckPending = true;
  try {
    await gradeCurrentLessonAnswer();
  } finally {
    lessonAnswerCheckPending = false;
  }
}

async function gradeCurrentLessonAnswer() {
  const item = getCurrentItem();
  if (!item || lessonLocked) return;
  const revision = lessonQuestionRevision;
  const stage = currentStageType;
  const questionIndex = currentItemIndex;

  const studentAnswer = lessonAnswer.value.trim();
  const explanation = document.querySelector("#lessonExplanation")?.value.trim() || "";

  if (!studentAnswer) {
    setFeedback("Enter an answer before checking your work.");
    return;
  }

  if (item.explanation_prompt && !explanation) {
    setFeedback("Add your explanation before checking this mastery response.");
    return;
  }

  const allowed = await ensureLessonAccess(item, currentUsageKey(item));
  if (!allowed) return;
  // Access may settle after navigation or a similar-problem render. Never
  // apply the earlier response to the newer question or its assessed results.
  if (lessonLocked || revision !== lessonQuestionRevision || stage !== currentStageType ||
      questionIndex !== currentItemIndex || item !== getCurrentItem()) return;

  const answerCorrect = isReciprocalIntervalExercise(item)
    ? gradeReciprocalIntervalMinimum(studentAnswer)
    : answersEquivalent(studentAnswer, item);
  const explanationCorrect = explanationSatisfies(explanation, item);
  const correct = answerCorrect && explanationCorrect;
  recordAttempt(item, correct);

  if (activeSimilarItem) {
    if (!correct) {
      setFeedback(`
        <strong>Not quite yet.</strong>
        <p>${displayText(item.tutor_behavior)}</p>
        <p>Try the similar problem again.</p>
      `);
      return;
    }

    activeSimilarItem = null;
    activeSimilarUsageKey = null;
    renderCurrentQuestion();
    setFeedback(`
      <strong>Correct.</strong>
      <p>You solved the similar problem. Now return to the original lesson question.</p>
    `);
    return;
  }

  if (currentStageType === "mastery_check") {
    masteryResults.push({
      item,
      correct,
      answerCorrect,
      explanationCorrect,
      studentAnswer,
      explanation
    });
    lessonAnswer.disabled = true;
    submitLessonAnswer.disabled = true;
    const explanationField = document.querySelector("#lessonExplanation");
    if (explanationField) explanationField.disabled = true;
    nextLessonStep.textContent =
      currentItemIndex === stageItems.length - 1
        ? "Review Mastery Results"
        : "Next Mastery Question";
    showInterface({ answer: true, help: false, next: true });
    setFeedback(`
      <strong>Response recorded.</strong>
      <p>Tolux will score all five questions together at the end.</p>
    `);
    return;
  }

  if (currentStageType === "recheck") {
    recheckResults.push({
      item,
      correct,
      answerCorrect,
      explanationCorrect,
      studentAnswer,
      explanation
    });
    lessonAnswer.disabled = true;
    submitLessonAnswer.disabled = true;
    const explanationField = document.querySelector("#lessonExplanation");
    if (explanationField) explanationField.disabled = true;
    nextLessonStep.textContent =
      currentItemIndex === stageItems.length - 1
        ? "View Recheck Result"
        : "Next Recheck Question";
    showInterface({ answer: true, help: true, next: true });
    if (correct) {
      setFeedback(
        `<strong>Correct.</strong>${renderSolutionSteps(item, "Why it works")}`
      );
    } else if (answerCorrect && !explanationCorrect) {
      setFeedback(`
        <strong>Your solution-set answer is correct.</strong>
        <p>Your explanation needs one more mathematical step.</p>
        <p>${displayText(
          item.explanation_guidance ||
          "Explain why the equation has that solution set."
        )}</p>
        ${renderSolutionSteps(item, "Review the reasoning")}
      `);
    } else if (!answerCorrect && explanationCorrect) {
      setFeedback(`
        <strong>Your explanation shows the right idea.</strong>
        <p>Revise the solution-set answer. The expected result is <span class="inline-math">${displayText(item.answer_key)}</span>.</p>
        ${renderSolutionSteps(item, "Review the answer")}
      `);
    } else {
      setFeedback(`
        <strong>The answer and explanation both need revision.</strong>
        <p>The expected solution-set answer is <span class="inline-math">${displayText(item.answer_key)}</span>.</p>
        ${item.explanation_guidance ? `<p>${displayText(item.explanation_guidance)}</p>` : ""}
        ${renderSolutionSteps(item, "Review the steps")}
      `);
    }
    return;
  }

  if (correct) {
    lessonAnswer.disabled = true;
    submitLessonAnswer.disabled = true;
    nextLessonStep.textContent =
      currentItemIndex === stageItems.length - 1 ? "Continue" : "Next Question";
    showInterface({ answer: true, help: true, next: true });
    setFeedback(`
      <strong>Correct.</strong>
      ${renderSolutionSteps(item, "See the complete reasoning")}
    `);
  } else {
    setFeedback(`
      <strong>Not quite yet.</strong>
      <p>${displayText(item.tutor_behavior)}</p>
      <p>Try the problem again, or use one of the help buttons.</p>
    `);
  }
}

function canonicalHintTag(item) {
  const aliases = {
    distribution_or_division: "distribution",
    distribution_variables_both_sides: "distribution",
    distribution_combine_terms: "distribution",
    sign_distribution: "signed_numbers",
    fraction_coefficient: "fraction_equation",
    mixed_multi_step: "multi_step"
  };

  return aliases[item.diagnostic_tag] || item.diagnostic_tag || "";
}

function distributionDetails(prompt) {
  const match = prompt.match(
    /(-?\d+)\s*\(\s*(-?\d*)x\s*([+-])\s*(\d+)\s*\)/i
  );
  if (!match) return null;

  const outside = Number(match[1]);
  const coefficientText = match[2];
  const coefficient = coefficientText === ""
    ? 1
    : coefficientText === "-"
      ? -1
      : Number(coefficientText);
  const signedConstant = match[3] === "+"
    ? Number(match[4])
    : -Number(match[4]);

  return { outside, coefficient, signedConstant };
}

function getProgressiveHint(item, level) {
  if (Array.isArray(item.hint_steps) && item.hint_steps.length > 0) {
    return item.hint_steps[Math.min(level, item.hint_steps.length - 1)];
  }

  const tag = canonicalHintTag(item);
  const details = distributionDetails(item.prompt || "");
  const distributionHints = details
    ? [
        `${details.outside} outside the parentheses must multiply every term inside.`,
        `Multiply ${details.outside} by the x-term, then by ${details.signedConstant}.`,
        "Write both products before combining or isolating the variable."
      ]
    : [
        "The factor outside the parentheses must multiply every term inside.",
        "Write the two products separately.",
        "Combine the distributed terms before solving."
      ];
  const hints = {
    distribution: distributionHints,
    combine_like_terms: [
      "Look for terms with exactly the same variable part.",
      "Group x-terms together and constants together.",
      "Combine the coefficients of the like terms."
    ],
    inverse_operations: [
      "Identify the operation closest to the variable.",
      "Undo operations in reverse order on both sides.",
      "Keep both sides balanced until the variable is isolated."
    ],
    signed_numbers: [
      "Slow down at every negative sign.",
      "Distribute a negative factor to every term.",
      "Check each signed-number operation before continuing."
    ],
    variables_both_sides: [
      "Collect the variable terms on one side first.",
      "Use the same operation on both sides to move a variable term.",
      "Then collect constants and isolate the variable."
    ],
    special_case_identity: [
      "Simplify both sides completely.",
      "Notice what remains after the variable terms cancel.",
      "A true statement means every value of x works."
    ],
    special_case_contradiction: [
      "Simplify both sides completely.",
      "Notice what remains after the variable terms cancel.",
      "A false statement means no value of x works."
    ],
    fraction_equation: [
      "Find the least common denominator.",
      "Multiply every term by it to clear the fractions.",
      "Solve the resulting linear equation and verify."
    ],
    multi_step: [
      "Simplify each side before moving terms.",
      "Distribute, then combine like terms.",
      "Collect variable terms, collect constants, then divide."
    ],
    application_modeling: [
      "Define a variable for the unknown quantity.",
      "Write fixed cost + rate × quantity = total.",
      "Solve the equation and include the correct unit."
    ]
  };
  const options = hints[tag] || [
    "Identify the first mathematical step you can justify.",
    item.tutor_behavior || "Work one step at a time.",
    "Write only the next valid step instead of jumping to the answer."
  ];

  return options[Math.min(level, options.length - 1)];
}

function alternateExplanation(item) {
  if (
    Array.isArray(item.alternate_solution_steps) &&
    item.alternate_solution_steps.length > 0
  ) {
    return renderSolutionSteps(
      { solution_steps: item.alternate_solution_steps },
      "Another way to think about it"
    );
  }

  const tag = canonicalHintTag(item);
  const details = distributionDetails(item.prompt || "");

  if (tag === "distribution" && details) {
    const xProduct = details.outside * details.coefficient;
    const constantProduct = details.outside * details.signedConstant;
    const constantText = constantProduct >= 0
      ? `+ ${constantProduct}`
      : `- ${Math.abs(constantProduct)}`;

    return `
      <strong>Another way: separate the products.</strong>
      <div class="math-line">
        (${details.outside} × ${details.coefficient}x) +
        (${details.outside} × ${details.signedConstant})
      </div>
      <div class="math-line">${xProduct}x ${constantText}</div>
      <p>The outside factor is applied to each term separately.</p>
    `;
  }

  const explanations = {
    combine_like_terms: `
      <strong>Another way: sort terms into families.</strong>
      <p>Only terms with the same variable part belong to the same family.</p>
    `,
    inverse_operations: `
      <strong>Another way: picture a balance scale.</strong>
      <p>Every move must preserve equality, so do the same operation to both sides.</p>
    `,
    variables_both_sides: `
      <strong>Another way: organize before isolating.</strong>
      <p>Move variable terms to one side and constants to the other, then simplify.</p>
    `,
    fraction_equation: `
      <strong>Another way: remove the fractions first.</strong>
      <p>Multiply every term by the least common denominator, then solve normally.</p>
    `,
    special_case_identity: `
      <strong>Another way: test the structure.</strong>
      <p>If both sides simplify to the same expression, the equation is true for every x.</p>
    `,
    special_case_contradiction: `
      <strong>Another way: test the structure.</strong>
      <p>If the variables cancel and leave a false statement, no x can satisfy the equation.</p>
    `
  };

  return explanations[tag] || `
    <strong>Another way to think about it</strong>
    <p>${displayText(item.tutor_behavior)}</p>
    <p>Focus on why the next mathematical step preserves equality.</p>
  `;
}

function generateDistributionProblem() {
  const outside = Math.floor(Math.random() * 8) + 2;
  const coefficient = Math.floor(Math.random() * 6) + 1;
  const constant = Math.floor(Math.random() * 9) + 1;
  const sign = Math.random() < 0.5 ? 1 : -1;
  const answerCoefficient = outside * coefficient;
  const answerConstant = outside * constant * sign;
  const constantPrompt = sign > 0 ? `+ ${constant}` : `- ${constant}`;
  const answer = answerConstant >= 0
    ? `${answerCoefficient}x + ${answerConstant}`
    : `${answerCoefficient}x - ${Math.abs(answerConstant)}`;

  return {
    id: `generated-distribution-${Date.now()}`,
    type: "generated",
    diagnostic_tag: "distribution",
    difficulty: "Foundational",
    prompt: `Simplify ${outside}(${coefficient}x ${constantPrompt}).`,
    answer_key: answer,
    tutor_behavior: "Distribute the outside factor to every term."
  };
}

function generateCombineLikeTermsProblem() {
  const firstCoefficient = Math.floor(Math.random() * 8) + 2;
  const secondCoefficient = Math.floor(Math.random() * 8) + 2;
  const firstConstant = Math.floor(Math.random() * 9) + 1;
  const secondConstant = Math.floor(Math.random() * 9) + 1;
  const answerCoefficient = firstCoefficient + secondCoefficient;
  const answerConstant = firstConstant - secondConstant;
  const answer = answerConstant >= 0
    ? `${answerCoefficient}x + ${answerConstant}`
    : `${answerCoefficient}x - ${Math.abs(answerConstant)}`;

  return {
    id: `generated-like-terms-${Date.now()}`,
    type: "generated",
    diagnostic_tag: "combine_like_terms",
    difficulty: "Foundational",
    prompt:
      `Simplify ${firstCoefficient}x + ${firstConstant} + ` +
      `${secondCoefficient}x - ${secondConstant}.`,
    answer_key: answer,
    tutor_behavior: "Combine the x-terms, then combine the constants."
  };
}

function taskType(item) {
  const prompt = (item.prompt || "").toLowerCase();
  if (item.diagnostic_tag?.startsWith("special_case")) return "special-case";
  if (prompt.startsWith("simplify")) return "simplify";
  if (prompt.startsWith("solve")) return "solve";
  if (prompt.startsWith("write") || prompt.startsWith("create")) return "model";
  return "other";
}

function findSimilarProblem(item) {
  const tag = canonicalHintTag(item);
  if (tag === "distribution" && taskType(item) === "simplify") {
    return generateDistributionProblem();
  }
  if (tag === "combine_like_terms" && taskType(item) === "simplify") {
    return generateCombineLikeTermsProblem();
  }

  const type = taskType(item);
  let candidates = lessonModule.items.filter(candidate =>
    candidate.id !== item.id &&
    canonicalHintTag(candidate) === tag &&
    taskType(candidate) === type &&
    candidate.difficulty === item.difficulty
  );

  if (candidates.length === 0) {
    candidates = lessonModule.items.filter(candidate =>
      candidate.id !== item.id &&
      canonicalHintTag(candidate) === tag &&
      taskType(candidate) === type
    );
  }

  return candidates.length
    ? candidates[Math.floor(Math.random() * candidates.length)]
    : null;
}

async function loadLesson() {
  try {
    const lessonParams = new URLSearchParams(window.location.search);
    const requestedModule =
      lessonParams.get("module") ||
      "alg1-a5a-linear-equations";
    const requestedStart = lessonParams.get("start") || "lesson";
    const requestedCourse = lessonParams.get("course") || "algebra-1";
    const requestedCatalogPath = courseCatalogPath(requestedCourse);
    if (!requestedCatalogPath) {
      throw new Error("That course is not available yet.");
    }
    const catalogResponse = await fetch(requestedCatalogPath);
    if (!catalogResponse.ok) {
      throw new Error(
        `Course catalog could not be loaded (${catalogResponse.status}).`
      );
    }
    const catalog = await catalogResponse.json();
    const catalogErrors = validateCourseCatalog(catalog);
    if (catalogErrors.length > 0) throw new Error(catalogErrors[0]);

    const moduleEntry = findCourseModule(catalog, requestedModule);
    const modulePath = moduleEntry?.lesson_path;

    if (!modulePath || !moduleEntry.available_modes?.includes("lesson")) {
      throw new Error("That lesson module is not available yet.");
    }

    const response = await fetch(modulePath);
    if (!response.ok) {
      throw new Error(`Lesson data could not be loaded (${response.status}).`);
    }

    const module = await response.json();
    const validationErrors = validateLessonModule(module);
    if (validationErrors.length > 0) {
      throw new Error(validationErrors[0]);
    }

    lessonModule = module;
    if (requestedCourse === "algebra-2") {
      // Keep Continue close to the response controls, above long feedback on small screens.
      lessonFeedback.before(nextLessonStep);
    }
    document.title = `Tolux AI Math Coach | ${lessonModule.course} Lesson`;
    if (backDashboardLink && requestedCourse === "algebra-2") {
      backDashboardLink.href = "/algebra2.html";
      backDashboardLink.textContent = "← Back to Algebra 2 course";
    }
    lessonTitle.textContent = lessonModule.title;
    lessonTeks.textContent =
      `${lessonModule.course} • TEKS ${lessonModule.teks.join(", ")}`;
    lessonGoal.textContent = `Master TEKS ${lessonModule.teks.join(", ")}`;
    const lessonStartIndex = findStageIndex("concept");
    includeDiagnostic = requestedStart === "diagnostic";
    stageIndex = includeDiagnostic
      ? 0
      : Math.max(0, lessonStartIndex);
    renderStage();
  } catch (error) {
    console.error("Lesson failed to load:", error);
    showFatalLessonError(error.message || "Please return to the dashboard and try again.");
  }
}

function captureLessonHelpContext(item) {
  const revision = lessonQuestionRevision, stage = currentStageType;
  const index = currentItemIndex;
  // Concurrent allows can pass the access guard before either caller resumes.
  // Recheck at the help mutation boundary, after another caller may render.
  return () => !lessonLocked && revision === lessonQuestionRevision &&
    stage === currentStageType && index === currentItemIndex && item === getCurrentItem();
}

submitLessonAnswer.addEventListener("click", checkCurrentAnswer);

lessonAnswer.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    event.preventDefault();
    checkCurrentAnswer();
  }
});

nextLessonStep.addEventListener("click", advanceQuestion);

lessonStuckBtn.addEventListener("click", async () => {
  const item = getCurrentItem();
  if (!item) return;

  const isCurrent = captureLessonHelpContext(item);
  const allowed = await ensureLessonAccess(item, currentUsageKey(item));
  if (!allowed || !isCurrent()) return;

  const record = getItemRecord(item);
  record.hint_count += 1;
  const hint = getProgressiveHint(item, hintLevel);
  setFeedback(`
    <strong>Hint ${Math.min(hintLevel + 1, 3)}</strong>
    <p>${displayText(hint)}</p>
  `);
  hintLevel += 1;
});

lessonExplainBtn.addEventListener("click", async () => {
  const item = getCurrentItem();
  if (!item) return;

  const isCurrent = captureLessonHelpContext(item);
  const allowed = await ensureLessonAccess(item, currentUsageKey(item));
  if (!allowed || !isCurrent()) return;
  setFeedback(alternateExplanation(item));
});

lessonSimilarBtn.addEventListener("click", async () => {
  const item = getCurrentItem();
  if (!item || activeSimilarItem) return;

  const similar = findSimilarProblem(item);
  if (!similar) {
    setFeedback(`
      <strong>Similar Problem</strong>
      <p>Tolux does not yet have another stored problem for this exact skill.</p>
    `);
    return;
  }

  const usageKey = currentUsageKey(item);
  const isCurrent = captureLessonHelpContext(item);
  const allowed = await ensureLessonAccess(item, usageKey);
  if (!allowed || !isCurrent()) return;

  activeSimilarUsageKey = usageKey;
  activeSimilarItem = similar;
  renderCurrentQuestion();
});

loadLesson();
