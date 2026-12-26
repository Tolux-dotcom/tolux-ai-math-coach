const LESSON_PROGRESS_PREFIX = "toluxLessonProgress:";
const PENDING_PROGRESS_PREFIX = "toluxPendingLessonProgress:";

function fallbackUuid(cryptoProvider, random = Math.random) {
  const bytes = new Uint8Array(16);
  if (cryptoProvider?.getRandomValues) {
    cryptoProvider.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(random() * 256);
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

export function createPracticeCompletionId(
  cryptoProvider = globalThis.crypto,
  random = Math.random
) {
  return cryptoProvider?.randomUUID?.() || fallbackUuid(cryptoProvider, random);
}

async function responseData(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

function sessionOwner(session) {
  return String(session?.user?.id || "").trim();
}

function confirmsProgressReport(activity, report) {
  if (!activity || typeof activity !== "object" || Array.isArray(activity) ||
      !report.completion_id || activity.client_completion_id !== report.completion_id) return false;
  const fields = ["module_id", "mastery_label", "mastery_score", "time_on_skill_seconds"];
  if (fields.some(field => activity[field] !== report[field])) return false;
  if (report.completed_at !== undefined) {
    const expectedTime = new Date(report.completed_at).getTime();
    if (!Number.isFinite(expectedTime) || new Date(activity.completed_at).getTime() !== expectedTime) return false;
  } else if (activity.completed_at !== undefined) return false;
  if (!Array.isArray(report.item_records)) return activity.item_records === report.item_records;
  if (!Array.isArray(activity.item_records) || activity.item_records.length !== report.item_records.length) return false;
  const itemFields = ["item_id", "attempt_count", "first_attempt_correct", "hint_count", "first_error_tag"];
  return activity.item_records.every((item, index) => item &&
    itemFields.every(field => item[field] === report.item_records[index]?.[field]));
}

async function sendProgressRequest(fetchImpl, session, report, timeoutMs) {
  const controller = new AbortController();
  let timer;
  try {
    // Bound both fetch and body parsing. A stalled response must not strand the
    // result screen; the owned, same-completion queue remains available to retry.
    return await Promise.race([
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error("Progress save timed out. Retry this result when connected."));
          controller.abort();
        }, timeoutMs);
      }),
      (async () => {
        const response = await fetchImpl("/api/lesson-progress", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(report),
          signal: controller.signal
        });
        // The status alone triggers the single owner-checked refresh. A stalled
        // unauthorized body must not consume the deadline before that retry.
        return { response, data: response.status === 401 ? {} : await responseData(response) };
      })()
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export async function persistPracticeCompletion({
  report,
  getSession,
  refreshSession,
  fetchImpl = globalThis.fetch,
  requestTimeoutMs = 15000,
  storage
}) {
  let serializedReport;
  try {
    // Own the JSON evidence before any storage or asynchronous session work.
    // The caller may reuse/mutate its report while this save or retry awaits.
    serializedReport = JSON.stringify(report);
    report = JSON.parse(serializedReport);
  } catch {
    return { synced: false, pendingSaved: false, reason: "Progress report could not be prepared for saving." };
  }
  const ownerId = String(report?.owner_user_id || "").trim();
  const moduleKey = `${LESSON_PROGRESS_PREFIX}${report?.module_id || ""}`;
  const pendingKey = `${PENDING_PROGRESS_PREFIX}${report?.completion_id || ""}`;
  let pendingSaved = false;
  let deviceStorage;

  try {
    // Privacy settings may throw when reading localStorage itself. Do not let
    // that prevent an authenticated save, or claim a queue that was not written.
    deviceStorage = storage === undefined ? globalThis.localStorage : storage;
    if (typeof deviceStorage?.setItem !== "function") {
      throw new Error("Device storage is unavailable.");
    }
    deviceStorage.setItem(moduleKey, serializedReport);
    deviceStorage.setItem(pendingKey, serializedReport);
    pendingSaved = true;
  } catch (error) {
    console.warn("Practice progress could not be saved on this device:", error);
  }

  const timeoutMs = Number.isFinite(requestTimeoutMs) && requestTimeoutMs > 0
    ? requestTimeoutMs : 15000;
  const ownedSession = async reader => {
    let timer;
    try {
      // Bound the await, not the SDK operation. Late resolution must not resume
      // this save or reconcile its queue without a fresh original-owner check.
      const session = await Promise.race([
        Promise.resolve().then(() => reader?.()),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error(
            "Progress session check timed out. Retry this result when connected."
          )), timeoutMs);
        })
      ]);
      return session?.access_token && ownerId && sessionOwner(session) === ownerId
        ? session
        : null;
    } finally {
      clearTimeout(timer);
    }
  };
  const send = session => sendProgressRequest(fetchImpl, session, report, timeoutMs);

  try {
    let session = await ownedSession(getSession);
    if (!session) {
      return { synced: false, pendingSaved, reason: "original-account-required" };
    }

    let { response, data } = await send(session);
    if (!(await ownedSession(getSession))) {
      return { synced: false, pendingSaved, reason: "account-changed" };
    }

    if (response.status === 401 && refreshSession) {
      session = await ownedSession(refreshSession);
      if (!session) {
        return { synced: false, pendingSaved, reason: "account-changed" };
      }
      ({ response, data } = await send(session));
      if (!(await ownedSession(getSession))) {
        return { synced: false, pendingSaved, reason: "account-changed" };
      }
    }

    if (
      !response.ok ||
      response.status !== 200 ||
      !confirmsProgressReport(data.activity, report) ||
      !(await ownedSession(getSession))
    ) {
      return {
        synced: false,
        pendingSaved,
        reason: data.error || "Unable to confirm this completion was saved. Retry this result."
      };
    }

    try {
      // A newer completion or another tab may have replaced either key while
      // this request awaited. Reconcile each key only if it still holds our
      // exact snapshot. These synchronous checks are not cross-tab atomic CAS.
      if (serializedReport !== undefined && deviceStorage?.getItem?.(moduleKey) === serializedReport) {
        deviceStorage.setItem(
          moduleKey,
          JSON.stringify({ ...data.activity, owner_user_id: ownerId })
        );
      }
      if (serializedReport !== undefined && deviceStorage?.getItem?.(pendingKey) === serializedReport) {
        deviceStorage.removeItem(pendingKey);
      }
    } catch (error) {
      console.warn("Synced practice progress could not be reconciled locally:", error);
    }

    return { synced: true, pendingSaved: false, activity: data.activity };
  } catch (error) {
    console.warn("Practice progress will be retried from the dashboard:", error);
    return {
      synced: false,
      pendingSaved,
      reason: error?.message || "Progress sync failed."
    };
  }
}
