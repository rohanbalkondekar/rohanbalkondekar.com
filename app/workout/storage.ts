import type { PlanId, TrainingMode } from "./catalog";
import type { ExerciseLog, Session, SetLog } from "../../workout/stats.mjs";

export type Draft = {
  id: "active"; planId: PlanId; mode: TrainingMode; startedAt: string; lastSetAt?: string;
  logs: ExerciseLog[]; updatedAt: string; deleted?: boolean;
};
export type SyncState = "local" | "syncing" | "synced" | "offline";

// Same database and stores as the first version of this page, so records already on a device carry over.
const DATABASE = "rohan-gym-guide", SESSIONS = "workouts", DRAFTS = "active-workout";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 2);
    request.onupgradeneeded = () => {
      for (const name of [SESSIONS, DRAFTS]) if (!request.result.objectStoreNames.contains(name)) request.result.createObjectStore(name, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function run<T>(store: string, mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  const database = await open();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(store, mode);
    const request = action(transaction.objectStore(store));
    transaction.oncomplete = () => { database.close(); resolve(request ? request.result : undefined as T); };
    transaction.onabort = transaction.onerror = () => { database.close(); reject(transaction.error); };
  });
}

const allSessions = () => run<Session[]>(SESSIONS, "readonly", store => store.getAll());
export const readSessions = async () => (await allSessions()).filter(session => !session.deleted);
/** Saves an edit, a new session or a deletion on this device, stamped so the newest edit wins everywhere. */
export async function saveSession(session: Session) {
  await run(SESSIONS, "readwrite", store => { store.put({ ...session, updatedAt: new Date().toISOString(), synced: false }); });
  void navigator.storage?.persist?.();
}

type OldDraft = { draft?: Record<string, SetLog[]>; startedAt?: string; elapsedSeconds?: number };
async function storedDraft(): Promise<Draft | null> {
  const record = await run<(Draft & OldDraft) | undefined>(DRAFTS, "readonly", store => store.get("active"));
  if (!record) return null;
  if (record.logs) return record;
  // Drafts from the first version kept sets in an object keyed by exercise.
  const { id, planId, mode, updatedAt, deleted, startedAt, draft = {} } = record;
  return { id, planId, mode, updatedAt, deleted, startedAt: startedAt || updatedAt, logs: Object.entries(draft).map(([exerciseId, sets]) => ({ exerciseId, sets })) };
}
export async function readDraft() {
  const draft = await storedDraft();
  return draft && !draft.deleted && draft.logs.length ? draft : null;
}
export const saveDraft = (draft: Draft) => run(DRAFTS, "readwrite", store => { store.put({ ...draft, updatedAt: new Date().toISOString() }); });

const stamp = (session: Session) => new Date(session.updatedAt ?? session.endedAt).toISOString();
let running: Promise<{ state: SyncState; rejected: number }> | null = null;
let again = false;
/** Sends what changed here and stores what changed elsewhere. Overlapping calls share one run, plus one more after it. */
export function sync(): Promise<{ state: SyncState; rejected: number }> {
  if (running) { again = true; return running; }
  running = (async () => {
    let result;
    do { again = false; result = await exchange(); } while (again && result.state === "synced");
    return result;
  })().finally(() => { running = null; });
  return running;
}
async function exchange(): Promise<{ state: SyncState; rejected: number }> {
  const [local, draft] = await Promise.all([allSessions(), storedDraft()]);
  const sessions = local.filter(session => !session.synced).map(({ synced: _synced, ...session }) => session);
  let response: Response;
  try {
    response = await fetch("/workout/api/workouts", {
      method: "POST", headers: { "content-type": "application/json" }, cache: "no-store",
      signal: AbortSignal.timeout(20_000), body: JSON.stringify({ sessions, draft }),
    });
  } catch { return { state: "offline", rejected: 0 }; }
  if (response.status === 401) return { state: "local", rejected: 0 };
  if (!response.ok) return { state: "offline", rejected: 0 };
  const remote: { sessions: Session[]; draft: Draft | null; rejected: string[] } = await response.json();
  // Read again: something may have been saved here while the request was in flight, and it must win.
  const [current, currentDraft] = await Promise.all([allSessions(), storedDraft()]);
  const known = new Map(current.map(session => [session.id, session]));
  const incoming = remote.sessions.filter(session => {
    const mine = known.get(session.id);
    return !mine || stamp(session) > stamp(mine) || (!mine.synced && stamp(session) === stamp(mine));
  });
  if (incoming.length) await run(SESSIONS, "readwrite", store => { for (const session of incoming) store.put({ ...session, synced: true }); });
  if (remote.draft && (!currentDraft || remote.draft.updatedAt > currentDraft.updatedAt)) {
    const next = remote.draft;
    await run(DRAFTS, "readwrite", store => { store.put(next); });
  }
  return { state: "synced", rejected: remote.rejected.length };
}
