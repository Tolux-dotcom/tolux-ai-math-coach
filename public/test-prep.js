import {
  assembleQuestions,
  createSession,
  recordResponse,
  scoreSession
} from './test-prep-core.mjs';

const SUPABASE_URL = window.TOLUX_PUBLIC_CONFIG.url;
const SUPABASE_PUBLISHABLE_KEY = window.TOLUX_PUBLIC_CONFIG.publishableKey;

const modeWrap = document.querySelector('#testPrepModes');
const modeMessage = document.querySelector('#testPrepModeMessage');
const categoryWrap = document.querySelector('#blueprintCategories');
const runner = document.querySelector('#testRunner');
const results = document.querySelector('#testResults');
const resultTitle = document.querySelector('#testResultTitle');
const progressLabel = document.querySelector('#testProgressLabel');
const progressBar = document.querySelector('#testProgressBar');
const questionMeta = document.querySelector('#questionMeta');
const questionPrompt = document.querySelector('#questionPrompt');
const questionChoices = document.querySelector('#questionChoices');
const questionMessage = document.querySelector('#questionMessage');
const nextButton = document.querySelector('#nextTestQuestion');
const submitButton = document.querySelector('#submitTest');
const scoreSummary = document.querySelector('#scoreSummary');
const saveStatus = document.querySelector('#testPrepSaveStatus');
const retrySaveButton = document.querySelector('[data-test-prep-retry-save]');
const categoryResults = document.querySelector('#categoryResults');
const missedReview = document.querySelector('#missedReview');
const retakeButton = document.querySelector('#retakeQuickCheck');

let blueprint;
let banks;
let session = null;
let accessCheckPending = false;
let lastSaveInput = null;
let saveInFlight = false;
let resultNeedsProtection = false;

function promptMarkup(question) {
  return question.prompt_html || question.prompt || '';
}

function getSupabaseClient() {
  if (!window.supabase?.createClient) return null;
  return window.__toluxTestPrepSupabase || (window.__toluxTestPrepSupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  ));
}

async function isSignedIn() {
  let timer;
  try {
    const client = getSupabaseClient();
    if (!client) throw new Error('Half Test account check is unavailable.');
    const { data, error } = await Promise.race([
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Half Test account check timed out.')), 15000);
      }),
      Promise.resolve().then(() => client.auth.getSession())
    ]);
    if (error) throw error;
    return Boolean(data?.session?.user);
  } finally {
    clearTimeout(timer);
  }
}

async function verifyFullSimulationAccess() {
  const verifier = window.toluxTestPrepAccess?.verifyFullSimulationAccess;
  if (!verifier) return { status: 503, data: { allowed: false } };
  return verifier({ client: getSupabaseClient(), fetchImpl: fetch });
}

function selectedAnswers() {
  return [...questionChoices.querySelectorAll('input:checked')].map(input => Number(input.value));
}

function saveCurrentResponse() {
  if (!session) return false;
  const question = session.questions[session.currentIndex];
  if (!question) return false;
  const selected = selectedAnswers();
  if (!selected.length) {
    questionMessage.textContent = question.type === 'multi_select'
      ? `Select ${question.answer.length} answers before continuing.`
      : 'Choose an answer before continuing.';
    return false;
  }
  if (question.type === 'multi_select' && selected.length !== question.answer.length) {
    questionMessage.textContent = `Select exactly ${question.answer.length} answers before continuing.`;
    return false;
  }
  recordResponse(session, selected);
  questionMessage.textContent = '';
  return true;
}

function renderQuestion() {
  if (!session) return;
  const question = session.questions[session.currentIndex];
  if (!question) return;
  const pct = Math.round((session.currentIndex / session.questions.length) * 100);
  progressLabel.textContent = `Question ${session.currentIndex + 1} of ${session.questions.length}`;
  progressBar.style.width = `${pct}%`;
  progressBar.setAttribute('aria-valuenow', String(pct));
  questionMeta.textContent = `Reporting Category ${question.reporting_category} • ${question.teks} • ${question.points} point${question.points === 1 ? '' : 's'}`;
  questionPrompt.innerHTML = promptMarkup(question);
  questionChoices.replaceChildren();

  const inputType = question.type === 'multi_select' ? 'checkbox' : 'radio';
  const saved = session.responses.get(question.id) || [];
  question.choices.forEach((choice, index) => {
    const label = document.createElement('label');
    label.className = 'pricing-card';
    const input = document.createElement('input');
    input.type = inputType;
    input.name = `question-${question.id}`;
    input.value = String(index);
    input.checked = saved.includes(index);
    const text = document.createElement('span');
    text.textContent = choice;
    label.append(input, text);
    questionChoices.append(label);
  });

  questionMessage.textContent = question.type === 'multi_select'
    ? `Select ${question.answer.length} answers.`
    : 'Select one answer.';
  nextButton.hidden = session.currentIndex === session.questions.length - 1;
  submitButton.hidden = session.currentIndex !== session.questions.length - 1;
}

function testPrepSaveMessage(outcome) {
  if (outcome?.status === 'session-unavailable') {
    if (outcome.localSaved === undefined) {
      return 'We could not check your account. Your existing result has not been changed. Keep this page open and retry when connected.';
    }
    return outcome.localSaved
      ? 'We could not check your account. This result is saved only on this device. Keep this page open and retry when connected.'
      : 'We could not check your account. This result is not saved on this device. Keep this page open and retry when connected.';
  }
  if (outcome?.status === 'original-account-required') {
    return 'Sign back into the original account to retry this Test Prep result.';
  }
  if (outcome?.status === 'synced') {
    return 'Saved to your Tolux progress dashboard.';
  }
  if (outcome?.status === 'queued') {
    return 'Saved on this device for this account. Retry now or open the dashboard while signed in.';
  }
  if (outcome?.status === 'local-only' && outcome.accountAvailable) {
    return 'Saved only on this device, but automatic account retry could not be queued. Keep this page open and retry.';
  }
  if (outcome?.status === 'local-only') {
    return 'Saved only on this device. Sign in before starting a future session to sync that result across devices.';
  }
  return 'Progress could not be saved to your account or this device. Keep this page open and try again.';
}

async function saveLastResult({ retrying = false } = {}) {
  if (
    !saveStatus ||
    !lastSaveInput ||
    saveInFlight
  ) return;
  const input = lastSaveInput;
  let superseded = false;
  saveInFlight = true;
  if (retrySaveButton) retrySaveButton.disabled = true;
  saveStatus.textContent = retrying
    ? 'Retrying this Test Prep result…'
    : 'Saving this Test Prep result…';
  try {
    // A missing/blocked helper is a save failure too, not a reason to hide status.
    if (typeof window.toluxTestPrepProgress?.save !== 'function') {
      throw new Error('Test Prep saving is unavailable.');
    }
    const outcome = await window.toluxTestPrepProgress.save(input);
    if (input !== lastSaveInput) { superseded = true; return; }
    resultNeedsProtection = outcome.status !== 'synced';
    lastSaveInput = {
      ...input,
      completionId: outcome.report.completion_id,
      completedAt: outcome.report.completed_at,
      originalOwnerId: outcome.originalOwnerId
    };
    saveStatus.textContent = testPrepSaveMessage(outcome);
    if (retrySaveButton) {
      retrySaveButton.hidden = outcome.status === 'synced' ||
        (outcome.status === 'local-only' && !outcome.accountAvailable);
    }
  } catch (error) {
    if (input !== lastSaveInput) { superseded = true; return; }
    console.error('Test Prep progress save failed:', error);
    saveStatus.textContent = testPrepSaveMessage({ status: 'unsaved' });
    if (retrySaveButton) retrySaveButton.hidden = false;
  } finally {
    saveInFlight = false;
    if (retrySaveButton) retrySaveButton.disabled = false;
    // persistResult may have supplied a newer completion while this one waited.
    // Let its own save outcome drive the UI, after the previous request settles.
    if (superseded && lastSaveInput) await saveLastResult();
  }
}

function persistResult(percent, itemRecords) {
  if (!session) return;
  resultNeedsProtection = true;
  lastSaveInput = {
    modeId: session.modeId,
    percent,
    itemRecords,
    startedAt: session.startedAt
  };
  if (retrySaveButton) retrySaveButton.hidden = true;
  void saveLastResult();
}

function scoreTest() {
  if (!saveCurrentResponse() || !session) return;
  const outcome = scoreSession(session);
  const mode = blueprint.tolux_modes.find(candidate => candidate.id === session.modeId);
  resultTitle.textContent = `${mode.label} Results`;
  scoreSummary.innerHTML = `<p><strong>${outcome.earned} / ${outcome.possible} points • ${outcome.percent}%</strong></p><p>This is a Tolux practice result, not an official STAAR scale score.</p>`;

  categoryResults.replaceChildren(...blueprint.reporting_categories.map(category => {
    const total = outcome.categoryTotals.get(category.id) || { earned: 0, possible: 0 };
    const card = document.createElement('article');
    card.className = 'pricing-card';
    const pct = total.possible ? Math.round((total.earned / total.possible) * 100) : 0;
    card.innerHTML = `<small>Reporting Category ${category.id}</small><h3>${category.name}</h3><p><strong>${total.earned}/${total.possible} points • ${pct}%</strong></p>`;
    return card;
  }));

  missedReview.replaceChildren();
  const heading = document.createElement('h3');
  heading.textContent = outcome.misses.length
    ? 'Missed-question review'
    : 'Excellent work — no missed questions.';
  missedReview.append(heading);
  for (const miss of outcome.misses) {
    const card = document.createElement('article');
    card.className = 'panel';
    const correctText = miss.question.answer.map(index => miss.question.choices[index]).join(' and ');
    const selectedText = miss.selected.length
      ? miss.selected.map(index => miss.question.choices[index]).join(' and ')
      : 'No answer';
    card.innerHTML = `<strong>${miss.question.teks}</strong><p>${promptMarkup(miss.question)}</p><p><strong>Your answer:</strong> ${selectedText}</p><p><strong>Correct answer:</strong> ${correctText}</p><p>${miss.question.rationale}</p><p><a href="/practice.html?skill=${encodeURIComponent(miss.question.teks)}&difficulty=grade-level&count=5">Practice this skill</a> • <a href="/lesson.html?module=${encodeURIComponent(miss.question.module_id)}&start=lesson">Review in Tutor Mode</a></p>`;
    missedReview.append(card);
  }

  retakeButton.textContent = `Retake ${mode.label}`;
  runner.hidden = true;
  results.hidden = false;
  progressBar.style.width = '100%';
  progressBar.setAttribute('aria-valuenow', '100');
  results.scrollIntoView({ behavior: 'smooth' });
  void persistResult(outcome.percent, outcome.itemRecords);
}

function startMode(modeId) {
  if (resultNeedsProtection && !window.confirm(
    'This result is not confirmed saved to your account. Starting another test removes its same-page Retry option. Cancel to keep this result open, or OK to continue. Existing saved results will not be deleted.'
  )) return;
  session = createSession(modeId, assembleQuestions(modeId, banks));
  resultNeedsProtection = false;
  lastSaveInput = null;
  if (saveStatus) saveStatus.textContent = '';
  if (retrySaveButton) retrySaveButton.hidden = true;
  modeMessage.textContent = '';
  results.hidden = true;
  runner.hidden = false;
  renderQuestion();
  runner.scrollIntoView({ behavior: 'smooth' });
}

function setModeButtonPending(modeId, pending) {
  const button = modeWrap?.querySelector(`[data-test-prep-mode="${modeId}"]`);
  if (!button) return;
  button.disabled = pending;
  button.textContent = pending
    ? 'Checking access…'
    : modeId === 'quick'
      ? 'Start Quick Check'
      : modeId === 'half'
        ? 'Start Half Test'
        : 'Start Full Simulation';
}

async function handleModeStart(modeId) {
  if (accessCheckPending) return;
  if (modeId === 'quick') {
    startMode(modeId);
    return;
  }

  accessCheckPending = true;
  setModeButtonPending(modeId, true);
  try {
    if (modeId === 'half') {
      let signedIn;
      try {
        signedIn = await isSignedIn();
      } catch {
        modeMessage.innerHTML = '<strong>Half Test access could not be verified.</strong> Please try again when connected. Your account was not changed.';
        return;
      }
      if (signedIn) {
        startMode(modeId);
      } else {
        modeMessage.innerHTML = '<strong>Free account required for the Half Test.</strong> <a href="/#authPanel">Sign in or create a free account</a>, then return to Test Prep.';
      }
      return;
    }

    let access;
    try {
      access = await verifyFullSimulationAccess();
    } catch {
      access = { status: 503, data: { allowed: false } };
    }
    if (access.status === 200 && access.data?.allowed === true &&
        (access.data?.isSubscriber === true || access.data?.isAdministrator === true)) {
      startMode(modeId);
    } else if (access.status === 401) {
      modeMessage.innerHTML = '<strong>Sign in required for the Full Simulation.</strong> <a href="/#authPanel">Sign in to your subscriber account</a>, then return to Test Prep.';
    } else if (access.status === 403 && access.data?.upgradeRequired) {
      modeMessage.innerHTML = '<strong>An active Tolux subscription is required for the Full Simulation.</strong> <a href="/#pricingSection">View membership options</a>.';
    } else {
      modeMessage.innerHTML = '<strong>Full Simulation access could not be verified.</strong> Please try again later. Your account was not changed.';
    }
  } finally {
    accessCheckPending = false;
    setModeButtonPending(modeId, false);
  }
  modeMessage.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function renderModeCards() {
  modeWrap.replaceChildren(...blueprint.tolux_modes.map(mode => {
    const card = document.createElement('article');
    card.className = 'pricing-card';
    const points = mode.points ? ` • ${mode.points} points` : '';
    const buttonLabel = mode.id === 'quick'
      ? 'Start Quick Check'
      : mode.id === 'half'
        ? 'Start Half Test'
        : 'Start Full Simulation';
    card.innerHTML = `
      <h3>${mode.label}</h3>
      <h2>${mode.questions} <small>questions${points}</small></h2>
      <p>${mode.description}</p>
      <button type="button" data-test-prep-mode="${mode.id}">${buttonLabel}</button>
    `;
    return card;
  }));
}

function renderBlueprint() {
  categoryWrap.replaceChildren(...blueprint.reporting_categories.map(category => {
    const card = document.createElement('article');
    card.className = 'pricing-card';
    card.innerHTML = `
      <small>Reporting Category ${category.id}</small>
      <h3>${category.name}</h3>
      <p><strong>${category.question_range[0]}–${category.question_range[1]}</strong> questions</p>
      <p><strong>${category.point_range[0]}–${category.point_range[1]}</strong> points</p>
    `;
    return card;
  }));
}

modeWrap?.addEventListener('click', event => {
  const button = event.target.closest('[data-test-prep-mode]');
  if (!button || button.disabled) return;
  void handleModeStart(button.dataset.testPrepMode);
});
nextButton?.addEventListener('click', () => {
  if (!saveCurrentResponse() || !session) return;
  session.currentIndex += 1;
  renderQuestion();
});
submitButton?.addEventListener('click', scoreTest);
retakeButton?.addEventListener('click', () => session && startMode(session.modeId));
retrySaveButton?.addEventListener('click', () => void saveLastResult({ retrying: true }));

window.addEventListener('beforeunload', event => {
  if (!resultNeedsProtection) return;
  event.preventDefault();
  event.returnValue = true;
});

try {
  const [blueprintResponse, quickResponse, halfResponse, extensionResponse] = await Promise.all([
    fetch('/staar-algebra1-blueprint.json'),
    fetch('/staar-algebra1-quick-check.json'),
    fetch('/staar-algebra1-half-test.json'),
    fetch('/staar-algebra1-full-extension.json')
  ]);
  const responses = [blueprintResponse, quickResponse, halfResponse, extensionResponse];
  if (responses.some(response => !response.ok)) {
    throw new Error(`Test Prep bank load failed: ${responses.map(response => response.status).join(', ')}`);
  }
  const [quick, half, fullExtension] = await Promise.all([
    quickResponse.json(),
    halfResponse.json(),
    extensionResponse.json()
  ]);
  blueprint = await blueprintResponse.json();
  banks = { quick, half, fullExtension };
  renderModeCards();
  renderBlueprint();
} catch (error) {
  console.error(error);
  if (modeWrap) modeWrap.textContent = 'Test Prep could not be loaded.';
}
