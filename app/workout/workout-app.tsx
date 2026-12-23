"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { exercises, plans, type Exercise, type PlanExercise, type PlanId, type TrainingMode } from "./catalog";
import { Logger } from "./logger";
import { dayText, ExerciseDetail, logText, minutes, Modal, Place, plural, warmup } from "./parts";
import { Equipment, Guide } from "./plan";
import { Progress } from "./progress";
import { SessionForm } from "./session-form";
import { readDraft, readSessions, saveDraft, saveSession, sync, type Draft, type SyncState } from "./storage";
import type { Session } from "../../workout/stats.mjs";
import { dayKey, doneSets, latestLogs, newestFirst, nextTargets, records, summary, switchPlace, WEEK_TARGET } from "../../workout/stats.mjs";

type Tab = "today" | "guide" | "equipment" | "progress";
const ORDER = "workout-order";
const strengthDays: PlanId[] = ["A", "B", "C"];
const nextPlan = (sessions: Session[]): PlanId => ({ A: "B", B: "C", C: "A" } as const)[newestFirst(sessions).find(session => session.planId !== "R")?.planId as "A" | "B" | "C"] ?? "A";
const readOrders = (): Record<string, string[]> => { try { return JSON.parse(localStorage.getItem(ORDER) ?? "{}"); } catch { return {}; } };

export function WorkoutApp() {
  const [tab, setTab] = useState<Tab>("today");
  const [ready, setReady] = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [training, setTraining] = useState(false);
  const [chosenPlan, setChosenPlan] = useState<PlanId | null>(null);
  const [mode, setMode] = useState<TrainingMode>("gym");
  const [orders, setOrders] = useState<Record<string, string[]>>({});
  const [reordering, setReordering] = useState(false);
  const [detail, setDetail] = useState<Exercise | null>(null);
  const [form, setForm] = useState<{ session?: Session; day?: string } | null>(null);
  const [saved, setSaved] = useState<Session | null>(null);
  const [account, setAccount] = useState(false);
  const [status, setStatus] = useState<{ state: SyncState; rejected: number }>({ state: "syncing", rejected: 0 });
  const [storageFailed, setStorageFailed] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const trainingRef = useRef(false);
  const saving = useRef<Promise<unknown>>(Promise.resolve());

  const reload = useCallback(async () => {
    setSessions(await readSessions());
    // While training, this screen is the newest copy of the workout.
    if (!trainingRef.current) setDraft(await readDraft());
  }, []);
  const syncNow = useCallback(async () => {
    setStatus(previous => ({ ...previous, state: "syncing" }));
    const result = await sync().catch(() => ({ state: "offline" as const, rejected: 0 }));
    await reload().catch(() => setStorageFailed(true));
    setStatus(result);
  }, [reload]);

  useEffect(() => {
    setOrders(readOrders());
    if (localStorage.getItem("workout-mode") === "home") setMode("home");
    // Show what is on the device first; the network can take its time.
    reload().then(() => setReady(true)).then(syncNow).catch(() => { setStorageFailed(true); setReady(true); setStatus({ state: "offline", rejected: 0 }); });
    if (process.env.NODE_ENV === "production") navigator.serviceWorker?.register("/workout/sw.js", { scope: "/workout" }).catch(() => {});
    const wake = () => { if (document.visibilityState === "visible") { setNow(new Date()); void syncNow(); } };
    const clock = window.setInterval(() => setNow(new Date()), 60_000);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    return () => { window.clearInterval(clock); document.removeEventListener("visibilitychange", wake); window.removeEventListener("online", wake); };
  }, [reload, syncNow]);

  const today = dayKey(now);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the day, not the minute, decides the numbers
  const stats = useMemo(() => summary(sessions, now), [sessions, today]);
  const latest = useMemo(() => latestLogs(sessions), [sessions]);
  const plan = chosenPlan ?? nextPlan(sessions);
  const orderKey = `${plan}:${mode}`;
  const itemsFor = useCallback((planId: PlanId, place: TrainingMode) => {
    const base = plans[planId][place === "gym" ? "gymExercises" : "homeExercises"], order = orders[`${planId}:${place}`] ?? [];
    const rank = (item: PlanExercise) => { const at = order.indexOf(item.exerciseId); return at < 0 ? order.length : at; };
    return [...base].sort((a, b) => rank(a) - rank(b));
  }, [orders]);
  const items = useMemo(() => itemsFor(plan, mode), [itemsFor, plan, mode]);
  const targets = (list: PlanExercise[]) => list.map(item => ({ exerciseId: item.exerciseId, sets: nextTargets(latest[item.exerciseId], item, exercises[item.exerciseId]) }));

  function change(next: Draft) {
    setDraft(next);
    // Writes are queued so the last change is always the last one stored.
    saving.current = saving.current.catch(() => {}).then(() => saveDraft(next));
    saving.current.catch(() => setStorageFailed(true));
    if (next.lastSetAt !== draft?.lastSetAt) void saving.current.then(syncNow, () => {});
  }
  function train(on: boolean) { trainingRef.current = on; setTraining(on); window.scrollTo(0, 0); if (!on) void saving.current.then(syncNow, () => {}); }
  function start() {
    change({ id: "active", planId: plan, mode, startedAt: new Date().toISOString(), updatedAt: "", logs: targets(items) });
    setSaved(null); train(true);
  }
  async function endDraft() {
    if (!draft) return;
    await saving.current.catch(() => {});
    await saveDraft({ ...draft, logs: [], deleted: true });
    trainingRef.current = false; setTraining(false); setDraft(null); setChosenPlan(null); window.scrollTo(0, 0);
  }
  async function finish(length: number) {
    if (!draft) return;
    const session: Session = {
      id: draft.startedAt, planId: draft.planId, mode: draft.mode, startedAt: draft.startedAt,
      endedAt: new Date(Date.parse(draft.startedAt) + length * 60_000).toISOString(), durationSeconds: length * 60,
      logs: draft.logs.map(log => ({ ...log, sets: doneSets(log) })).filter(log => log.sets.length),
    };
    await saveSession(session);
    await endDraft();
    await reload();
    setSaved(session); setTab("today"); void syncNow();
  }
  async function saveForm(session: Session) {
    await saveSession(session);
    setForm(null); await reload(); void syncNow();
  }
  function move(index: number, by: number) {
    const ids = items.map(item => item.exerciseId as string);
    [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
    const next = { ...orders, [orderKey]: ids };
    setOrders(next); try { localStorage.setItem(ORDER, JSON.stringify(next)); } catch { /* keeps working for this visit */ }
  }
  function choosePlace(next: TrainingMode) {
    setMode(next); try { localStorage.setItem("workout-mode", next); } catch { /* keeps working for this visit */ }
    if (!draft || draft.mode === next) return;
    change({ ...draft, mode: next, logs: switchPlace(draft.logs, targets(itemsFor(draft.planId, next))) });
    void saving.current.then(syncNow, () => {});
  }

  const waiting = sessions.filter(session => !session.synced).length;
  const statusText = status.rejected ? `${plural(status.rejected, "session")} not backed up` : { local: "Saved on this device only", syncing: "Syncing…", synced: "Synced to your account", offline: "Saved here, waiting to sync" }[status.state];
  const header = (
    <header className="topbar">
      <a className="brand" href="/"><span className="brand-mark" aria-hidden="true">RG</span><strong>Rohan’s Gym Guide</strong></a>
      <Place value={draft?.mode ?? mode} onChange={choosePlace} />
    </header>
  );
  const warning = storageFailed && <p role="alert" className="problem">This browser isn’t letting the page save. Leave private browsing or free up some space before you train.</p>;

  if (training && draft) return <main className="training">{warning}<Logger key={draft.mode} draft={draft} latest={latest} onChange={change} onPlace={choosePlace} onLeave={() => train(false)} onFinish={finish} onDiscard={() => void endDraft().then(syncNow)} /></main>;

  const newRecords = saved ? records(saved, sessions) : [];
  const year = stats.today.slice(0, 4);
  return (
    <>
      {header}
      <nav className="tabs" aria-label="Sections">{(["today", "guide", "equipment", "progress"] as const).map(name => <button type="button" key={name} aria-current={tab === name ? "page" : undefined} onClick={() => { setTab(name); window.scrollTo(0, 0); }}>{{ today: "Workout", guide: "Guide", equipment: "Equipment", progress: "Progress" }[name]}</button>)}</nav>
      <main>
      {warning}
      <button type="button" className={`backup ${status.rejected ? "offline" : status.state}`} onClick={() => setAccount(true)}><i /><span>{statusText}</span><strong>{status.state === "local" ? "Sign in to sync" : "Details"}</strong></button>

      {(tab === "today" || tab === "progress") && <section className="overview" aria-busy={!ready}>
        <p className="eyebrow">This week</p>
        <h1>{!ready ? "Loading your training…" : stats.daysSince === 0 ? "You trained today." : stats.streak && !stats.activeThisWeek ? "Train by Sunday to keep your streak." : stats.daysSince === null ? "Your week in training." : stats.daysSince === 1 ? "You trained yesterday." : `Last trained ${stats.daysSince} days ago.`}</h1>
        <div className="stats">
          <article className="card dark streak">
            <div><span>Streak</span><p className="big">{ready ? stats.streak : 0}<small>{stats.streak === 1 ? "week" : "weeks"} in a row</small></p><span>Train once a week to keep it</span></div>
            <ol className="week" aria-label="This week">{stats.week.map(day => {
              const entry = ready ? stats.days.get(day) : undefined;
              return <li key={day} className={`${entry?.strength ? "strength" : entry ? "other" : ""}${ready && day === stats.today ? " today" : ""}`}><span aria-hidden="true">{dayText(day, { weekday: "narrow" })}</span><i /><span className="sr">{dayText(day, { weekday: "long" })}: {entry ? "trained" : day > stats.today ? "to come" : "nothing logged"}</span></li>;
            })}</ol>
          </article>
          <article className="card"><span>Strength this week</span><p className="big">{ready ? stats.weekStrength : 0}<small>of {WEEK_TARGET}</small></p><div className="bars" aria-hidden="true">{Array.from({ length: WEEK_TARGET }, (_, i) => <i key={i} className={ready && stats.weekStrength > i ? "done" : ""} />)}</div></article>
          <article className="card"><span>Days trained</span><p className="big">{ready ? stats.yearDays : 0}<small>in {year}</small></p><span>Best streak: {plural(ready ? stats.best : 0, "week")}</span></article>
        </div>
      </section>}

      {tab === "today" && <>
        {saved && <section className="card saved" role="status"><p className="eyebrow">Workout saved</p><h2>{plans[saved.planId].label}: {plural(saved.logs.reduce((total, log) => total + log.sets.length, 0), "set")} in {minutes(saved.durationSeconds)}</h2>{newRecords.length > 0 && <p>New best: {newRecords.map(record => exercises[record.exerciseId as Exercise["id"]].name).join(", ")}.</p>}</section>}
        {draft ? (
          <section className="card dark resume">
            <div><p className="eyebrow">Workout paused</p><h2>{plans[draft.planId].label} · {draft.mode === "gym" ? "Gym" : "Home"}</h2><p>{plural(draft.logs.flatMap(log => log.sets).filter(set => set.done).length, "set")} done</p></div>
            <button type="button" className="primary" onClick={() => train(true)}>Resume</button>
          </section>
        ) : (
          <section>
            <div className="days" role="group" aria-label="Workout day">{strengthDays.map(id => <button type="button" key={id} aria-pressed={plan === id} onClick={() => setChosenPlan(id)}>{plans[id].label}</button>)}</div>
            <article className="card plan">
              <div><p className="eyebrow">{plans[plan].label} · {mode === "gym" ? "Gym" : "Home"}{plan === nextPlan(sessions) ? " · Up next" : ""}</p><h2>{plans[plan].title}</h2><p className="chips"><span>{plans[plan].duration}</span><span>{items.length} exercises</span><span>Keep 2 reps left</span></p></div>
              <button type="button" className="primary" disabled={!ready} onClick={start}>Start {plans[plan].label}</button>
            </article>
            <details className="warmup"><summary><span className="eyebrow">Warm up</span><strong>{mode === "gym" ? "5 min + 2 light sets" : "3 min + 3 easy movements"}</strong></summary><p>{warmup[mode]}</p></details>
            <div className="list-head"><h3>Exercises</h3><button type="button" className="quiet" aria-pressed={reordering} onClick={() => setReordering(!reordering)}>{reordering ? "Done" : "Change order"}</button></div>
            <ol className="exercises">{items.map((item, index) => {
              const exercise = exercises[item.exerciseId], last = latest[item.exerciseId];
              return (
                <li className="card" key={item.exerciseId}>
                  <button type="button" className="photo" onClick={() => setDetail(exercise)} aria-label={`How to do ${exercise.name}`}><img src={`/workout${exercise.image}`} alt="" loading="lazy" /><span>{String(index + 1).padStart(2, "0")}</span></button>
                  <div className="exercise-text">
                    <h3>{exercise.name}</h3>
                    <p><strong>{item.sets} sets × {item.min}–{item.max} {exercise.timed ? "min" : "reps"}</strong></p>
                    {last ? <dl><div><dt>Last</dt><dd>{logText(last)}</dd></div><div><dt>Today</dt><dd>{logText({ exerciseId: item.exerciseId, sets: nextTargets(last, item, exercise).map(set => ({ ...set, done: true })) })}</dd></div></dl> : <p>{exercise.muscle}</p>}
                  </div>
                  {reordering && <div className="order"><button type="button" disabled={index === 0} aria-label={`Move ${exercise.name} earlier`} onClick={() => move(index, -1)}>↑ Earlier</button><button type="button" disabled={index === items.length - 1} aria-label={`Move ${exercise.name} later`} onClick={() => move(index, 1)}>↓ Later</button></div>}
                </li>
              );
            })}</ol>
          </section>
        )}
        <button type="button" className="other-link" onClick={() => setForm({})}><span>Did something else? Log a walk, run or sport</span><span aria-hidden="true">→</span></button>
      </>}
      {tab === "progress" && <Progress stats={stats} sessions={sessions} onEdit={session => setForm({ session })} onLog={day => setForm({ day })} />}
      {tab === "guide" && <Guide />}
      {tab === "equipment" && <Equipment onOpen={setDetail} />}

      {detail && <ExerciseDetail exercise={detail} onClose={() => setDetail(null)} />}
      {form && <SessionForm {...form} onSave={saveForm} onClose={() => setForm(null)} />}
      {account && <Account state={status.state} waiting={waiting} onClose={() => setAccount(false)} onSync={syncNow} />}
      </main>
      <footer className="safety"><p>Stop if you feel sharp pain. Get medical help for chest pain, fainting or unusual breathing trouble.</p></footer>
    </>
  );
}

function Account({ state, waiting, onClose, onSync }: { state: SyncState; waiting: number; onClose: () => void; onSync: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true); setNotice("");
    try {
      const response = await fetch("/live-log/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: data.get("email"), password: data.get("password") }) });
      if (response.ok) { await onSync(); onClose(); }
      else setNotice(response.status === 429 ? "Too many attempts. Try again in 15 minutes." : response.status === 401 ? "Email or password is incorrect." : "Could not sign in. Try again.");
    } catch { setNotice("Could not connect. Try again."); }
    setBusy(false);
  }
  if (state === "local") return (
    <Modal title="Sign in to sync" onClose={onClose}>
      <p>Use the same sign-in as the live log. Everything already saved on this device is uploaded, and your other devices get it too.</p>
      <form className="form" onSubmit={signIn}>
        <label>Email<input name="email" type="email" autoComplete="username" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        {notice && <p role="alert" className="problem">{notice}</p>}
        <button className="primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </Modal>
  );
  return (
    <Modal title="Sync" onClose={onClose}>
      <p role="status">{state === "synced" ? waiting ? `${plural(waiting, "session")} could not be backed up. They are still on this device.` : "Everything on this device is backed up." : state === "syncing" ? "Syncing…" : `Can’t reach the server. ${waiting ? `${plural(waiting, "session")} will upload` : "Changes will upload"} when you’re back online.`}</p>
      <div className="row"><button type="button" className="secondary" onClick={() => void onSync()} disabled={state === "syncing"}>Sync now</button>
        <button type="button" className="quiet" onClick={async () => { const response = await fetch("/live-log/session", { method: "DELETE" }).catch(() => null); if (response?.ok) { await onSync(); onClose(); } else setNotice("Could not sign out. Try again."); }}>Sign out</button></div>
      {notice && <p role="alert" className="problem">{notice}</p>}
    </Modal>
  );
}
