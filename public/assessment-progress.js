(() => {
  const SUPABASE_URL = window.TOLUX_PUBLIC_CONFIG.url;
  const SUPABASE_PUBLISHABLE_KEY = window.TOLUX_PUBLIC_CONFIG.publishableKey;
  const PENDING_KEY_PREFIX = 'toluxTestPrepPendingProgress:v2:';
  const LOCAL_PREFIX = 'toluxTestPrepProgress:';
  const MODE_MODULES = {
    quick: 'test-prep-quick-check',
    half: 'test-prep-half-test',
    full: 'test-prep-full-simulation'
  };

  function masteryLabel(percent) {
    if (percent >= 80) return 'Mastered';
    if (percent >= 60) return 'Developing';
    return 'Intervention Needed';
  }

  function safeStorage() {
    try {
      return window.localStorage || null;
    } catch {
      return null;
    }
  }

  function pendingKey(ownerId) {
    const normalized = String(ownerId || '').trim();
    return normalized ? `${PENDING_KEY_PREFIX}${encodeURIComponent(normalized)}` : null;
  }

  function readPendingForWrite(ownerId, storage = safeStorage()) {
    if (!storage) return null;
    const key = pendingKey(ownerId);
    if (!key) return null;
    try {
      const raw = storage.getItem(key);
      const parsed = raw === null ? [] : JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  function readPending(ownerId, storage = safeStorage()) {
    return readPendingForWrite(ownerId, storage) ?? [];
  }

  function writePending(ownerId, reports, storage = safeStorage()) {
    if (!storage) return false;
    const key = pendingKey(ownerId);
    if (!key) return false;
    try {
      storage.setItem(key, JSON.stringify(reports));
      return true;
    } catch {
      return false;
    }
  }

  function queuePending(ownerId, report, storage = safeStorage()) {
    const existing = readPendingForWrite(ownerId, storage);
    // An unreadable record is not an empty queue. Leave its bytes recoverable.
    if (!existing) return false;
    // Never evict unsynchronized work to make room for a newer completion.
    // The local result and same-attempt Retry remain available when full.
    if (existing.length >= 20 && !existing.some(item => item?.completion_id === report.completion_id)) {
      return false;
    }
    const pending = existing.filter(
      item => item?.completion_id !== report.completion_id
    );
    pending.push(report);
    return writePending(ownerId, pending, storage);
  }

  function removePending(ownerId, report, storage = safeStorage()) {
    const existing = readPendingForWrite(ownerId, storage);
    if (!existing) return;
    writePending(
      ownerId,
      // A matching ID alone cannot acknowledge a report changed during POST.
      existing.filter(item => item?.completion_id !== report.completion_id ||
        JSON.stringify(item) !== JSON.stringify(report)),
      storage
    );
  }

  function getClient() {
    try {
      if (!window.supabase?.createClient) return null;
      return window.__toluxTestPrepSupabase || (window.__toluxTestPrepSupabase = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
      ));
    } catch {
      return null;
    }
  }

  function buildReport({
    modeId,
    percent,
    itemRecords,
    startedAt,
    completedAt = new Date(),
    completionId = window.crypto?.randomUUID?.()
  }) {
    const moduleId = MODE_MODULES[modeId];
    if (!moduleId) throw new Error('Unknown Test Prep mode.');
    if (!completionId) throw new Error('A secure completion ID is required.');
    if (!Number.isInteger(percent) || percent < 0 || percent > 100) {
      throw new Error('Test Prep percent is invalid.');
    }
    if (!Array.isArray(itemRecords) || !itemRecords.length || itemRecords.length > 100) {
      throw new Error('Test Prep item records are invalid.');
    }

    const completedTime = new Date(completedAt);
    if (Number.isNaN(completedTime.getTime())) {
      throw new Error('Test Prep completion time is invalid.');
    }

    const startTime = Number(startedAt);
    const elapsedSeconds = Number.isFinite(startTime)
      ? Math.max(0, Math.min(7 * 24 * 60 * 60, Math.round((completedTime.getTime() - startTime) / 1000)))
      : 0;

    return {
      completion_id: completionId,
      module_id: moduleId,
      completed_at: completedTime.toISOString(),
      mastery_label: masteryLabel(percent),
      mastery_score: percent,
      time_on_skill_seconds: elapsedSeconds,
      item_records: itemRecords.map(record => ({
        item_id: String(record.item_id || '').trim(),
        attempt_count: 1,
        first_attempt_correct: Boolean(record.first_attempt_correct),
        hint_count: 0,
        first_error_tag: record.first_attempt_correct
          ? null
          : String(record.first_error_tag || 'test-prep-missed').trim().slice(0, 80)
      }))
    };
  }

  async function boundedAuth(operation) {
    let timer;
    try {
      return await Promise.race([
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('Test Prep session check timed out. Retry when connected.')), 15000);
        }),
        Promise.resolve().then(operation)
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  async function sessionForSave(client, throwOnError = false) {
    try {
      if (!client) throw new Error('Test Prep account check is unavailable.');
      const { data, error } = await boundedAuth(() => client.auth.getSession());
      if (error) throw error;
      return data?.session || null;
    } catch (error) {
      if (throwOnError) throw error;
      return null;
    }
  }

  function confirmsReport(payload, report) {
    const activity = payload?.activity;
    if (!activity || activity.client_completion_id !== report.completion_id ||
        activity.module_id !== report.module_id ||
        new Date(activity.completed_at).getTime() !== new Date(report.completed_at).getTime() ||
        activity.mastery_label !== report.mastery_label ||
        activity.mastery_score !== report.mastery_score ||
        activity.time_on_skill_seconds !== report.time_on_skill_seconds ||
        !Array.isArray(activity.item_records) || activity.item_records.length !== report.item_records.length) return false;
    const fields = ['item_id', 'attempt_count', 'first_attempt_correct', 'hint_count', 'first_error_tag'];
    return activity.item_records.every((item, index) => item &&
      fields.every(field => item[field] === report.item_records[index][field]));
  }

  async function sendReport(report, session, fetchImpl) {
    const controller = new AbortController();
    let timer;
    try {
      return await Promise.race([
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            reject(new Error('Test Prep progress save timed out. Retry when connected.'));
            controller.abort();
          }, 15000);
        }),
        (async () => {
          const response = await fetchImpl('/api/lesson-progress', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${session.access_token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(report),
            signal: controller.signal
          });
          if (response.ok && (response.status !== 200 ||
              !confirmsReport(await response.json(), report))) {
            throw new Error('Test Prep progress save was not confirmed. Retry when connected.');
          }
          return response;
        })()
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  async function postReport(report, client, fetchImpl, expectedOwnerId) {
    const matchesOwner = session => session?.access_token && expectedOwnerId &&
      String(session.user?.id || '').trim() === expectedOwnerId;
    const requireActiveOwner = async () => {
      const active = await sessionForSave(client);
      if (!matchesOwner(active)) throw new Error('Test Prep save requires the original account.');
      return active;
    };

    // A replay batch can outlive the session it started with. Check the live
    // owner for each item and before a response can be acknowledged or retried.
    let response = await sendReport(report, await requireActiveOwner(), fetchImpl);
    await requireActiveOwner();
    if (response.status === 401 && client?.auth?.refreshSession) {
      const { data, error } = await boundedAuth(() => client.auth.refreshSession());
      if (!error && matchesOwner(data?.session)) {
        response = await sendReport(report, await requireActiveOwner(), fetchImpl);
        await requireActiveOwner();
      }
    }

    return response;
  }

  async function save(input, dependencies = {}) {
    const storage = dependencies.storage ?? safeStorage();
    const client = dependencies.client ?? getClient();
    const fetchImpl = dependencies.fetchImpl ?? window.fetch.bind(window);
    const report = buildReport(input);
    // The runner retains the first save's owner even if storage is blocked.
    // Do not rewrite a device record or queue this result under a new account.
    const originalOwnerId = String(input.originalOwnerId || '').trim();
    let retrySession = null;
    if (originalOwnerId) {
      try {
        retrySession = await sessionForSave(client, true);
      } catch (error) {
        // Do not infer sign-out or touch stored work when the check failed.
        return { status: 'session-unavailable', report, originalOwnerId, error };
      }
    }
    if (originalOwnerId && (!retrySession?.access_token ||
        String(retrySession.user?.id || '').trim() !== originalOwnerId)) {
      return { status: 'original-account-required', report, originalOwnerId };
    }

    let localSaved = false;
    try {
      storage?.setItem(`${LOCAL_PREFIX}${report.completion_id}`, JSON.stringify(report));
      localSaved = Boolean(storage);
    } catch {}

    let session;
    try {
      session = retrySession || await sessionForSave(client, true);
    } catch (error) {
      // Failure to read a session does not prove that the learner is signed out.
      // Keep same-page Retry available without attributing this result yet.
      return { status: 'session-unavailable', report, localSaved,
        pendingSaved: false, accountAvailable: false, error };
    }
    const ownerId = String(session?.user?.id || '').trim();
    if (!session?.access_token || !ownerId) {
      return {
        status: localSaved ? 'local-only' : 'unsaved',
        report,
        localSaved,
        pendingSaved: false,
        accountAvailable: false
      };
    }

    // Persist ownership and the retry record before starting the request.
    // A page close/reload may prevent the request's failure handler from running.
    const pendingSaved = queuePending(ownerId, report, storage);
    try {
      const response = await postReport(report, client, fetchImpl, ownerId);
      if (!response.ok) throw new Error(`Progress save failed with ${response.status}.`);
      removePending(ownerId, report, storage);
      return {
        status: 'synced',
        report,
        originalOwnerId: ownerId,
        localSaved,
        pendingSaved: false,
        accountAvailable: true
      };
    } catch (error) {
      return {
        status: pendingSaved ? 'queued' : localSaved ? 'local-only' : 'unsaved',
        report,
        originalOwnerId: ownerId,
        error,
        localSaved,
        pendingSaved,
        accountAvailable: true
      };
    }
  }

  async function flushPending(dependencies = {}) {
    const storage = dependencies.storage ?? safeStorage();
    const client = dependencies.client ?? getClient();
    const fetchImpl = dependencies.fetchImpl ?? window.fetch.bind(window);
    const session = await sessionForSave(client);
    const ownerId = String(session?.user?.id || '').trim();
    if (!session?.access_token || !ownerId) {
      return { status: 'signed-out', synced: 0 };
    }

    const pending = readPending(ownerId, storage);
    if (!pending.length) return { status: 'empty', synced: 0 };

    let synced = 0;
    for (const report of pending) {
      try {
        // Earlier requests await network and identity checks. Do not upload a
        // later batch snapshot that was replaced or removed in the meantime.
        // An unreadable current queue is not permission to use stale evidence.
        const current = readPendingForWrite(ownerId, storage);
        if (!current?.some(item => item?.completion_id === report?.completion_id &&
            JSON.stringify(item) === JSON.stringify(report))) continue;
        const response = await postReport(report, client, fetchImpl, ownerId);
        // A server-rejected report must not starve later valid completions.
        // Retain it for recovery; only confirmed successes are removed below.
        if (response.status === 400) continue;
        if (!response.ok) break;
        removePending(ownerId, report, storage);
        synced += 1;
      } catch {
        break;
      }
    }
    const remaining = readPendingForWrite(ownerId, storage);
    return { status: synced === pending.length && remaining?.length === 0 ? 'synced' : 'partial', synced };
  }

  window.toluxTestPrepProgress = {
    buildReport,
    flushPending,
    readPending,
    save
  };

  if (document.currentScript?.dataset.deferReplay !== 'true') {
    flushPending().catch(() => {});
  }
})();
