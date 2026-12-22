"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { exercises, plans, type Exercise, type PlanExercise, type PlanId, type TrainingMode } from "./catalog";
import { Logger } from "./logger";
import { dayText, ExerciseDetail, logText, minutes, Modal, plural, setText, Thumb } from "./parts";
import { Plan } from "./plan";
import { Progress } from "./progress";
import { SessionForm } from "./session-form";
import { readDraft, readSessions, saveDraft, saveSession, sync, type Draft, type SyncState } from "./storage";
import type { Session } from "../../workout/stats.mjs";
import { dayKey, doneSets, latestLogs, newestFirst, nextTargets, records, summary, WEEK_TARGET } from "../../workout/stats.mjs";

type Tab = "today" | "progress" | "plan";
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
  const items = useMemo(() => {
    const base = plans[plan][mode === "gym" ? "gymExercises" : "homeExercises"], order = orders[orderKey] ?? [];
    const rank = (item: PlanExercise) => { const at = order.indexOf(item.exerciseId); return at < 0 ? order.length : at; };
    return [...base].sort((a, b) => rank(a) - rank(b));
  }, [plan, mode, orders, orderKey]);

  function change(next: Draft) {
    setDraft(next);
    // Writes are queued so the last change is always the last one stored.
    saving.current = saving.current.catch(() => {}).then(() => saveDraft(next));
    saving.current.catch(() => setStorageFailed(true));
    if (next.lastSetAt !== draft?.lastSetAt) void saving.current.then(syncNow, () => {});
  }
  function train(on: boolean) { trainingRef.current = on; setTraining(on); window.scrollTo(0, 0); if (!on) void saving.current.then(syncNow, () => {}); }
  function start() {
    change({ id: "active", planId: plan, mode, startedAt: new Date().toISOString(), updatedAt: "", logs: items.map(item => ({ exerciseId: item.exerciseId, sets: nextTargets(latest[item.exerciseId], item, exercises[item.exerciseId]) })) });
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
  function choosePlace(next: TrainingMode) { setMode(next); try { localStorage.setItem("workout-mode", next); } catch { /* keeps working for this visit */ } }

  const waiting = sessions.filter(session => !session.synced).length;
  const statusText = status.rejected ? `${plural(status.rejected, "session")} not backed up` : { local: "On this device only", syncing: "Syncing", synced: "Synced", offline: "Not synced" }[status.state];
  const header = (
    <header>
      <a className="home" href="/"><img src="/img/mark.svg" alt="" width="38" height="24" />Rohan Balkondekar</a>
      <button type="button" className={`status ${status.rejected ? "offline" : status.state}`} onClick={() => setAccount(true)}><i />{statusText}</button>
    </header>
  );
  const warning = storageFailed && <p role="alert" className="problem">This browser isn’t letting the page save. Leave private browsing or free up some space before you train.</p>;

  if (training && draft) return <main>{header}{warning}<Logger draft={draft} latest={latest} onChange={change} onLeave={() => train(false)} onFinish={finish} onDiscard={() => void endDraft().then(syncNow)} />{account && <Account state={status.state} waiting={waiting} onClose={() => setAccount(false)} onSync={syncNow} />}</main>;

  const newRecords = saved ? records(saved, sessions) : [];
  return (
    <main>
      {header}{warning}
      <div className="hero" aria-busy={!ready}>
        <h1>{!ready ? <>Workout</> : stats.streak ? <><span className="plume">{stats.streak} week</span> streak</> : <>Start a <span className="plume">streak</span></>}</h1>
        <p>{!ready ? "Loading your training…" : [
          stats.streak && !stats.activeThisWeek ? "Train once by Sunday to keep it." : stats.streak ? "" : "One session this week starts it.",
          stats.daysSince === 0 ? "You trained today." : stats.daysSince === null ? "" : stats.daysSince === 1 ? "You last trained yesterday." : `You last trained ${stats.daysSince} days ago.`,
        ].filter(Boolean).join(" ")}</p>
        <ol className="week" aria-label="This week">{stats.week.map(day => {
          const entry = ready ? stats.days.get(day) : undefined;
          return <li key={day} className={`${entry?.strength ? "strength" : entry ? "other" : ""}${ready && day === stats.today ? " today" : ""}`}><span aria-hidden="true">{dayText(day, { weekday: "narrow" })}</span><i /><span className="sr">{dayText(day, { weekday: "long" })}: {entry ? "trained" : day > stats.today ? "to come" : "nothing logged"}</span></li>;
        })}</ol>
        <p className="target"><strong className="mono">{ready ? stats.weekStrength : 0}/{WEEK_TARGET}</strong> strength sessions this week{ready && stats.yearDays > 0 ? ` · ${plural(stats.yearDays, "day")} trained in ${stats.today.slice(0, 4)}` : ""}</p>
      </div>
      <nav className="tabs" aria-label="Sections">{(["today", "progress", "plan"] as const).map(name => <button type="button" key={name} aria-current={tab === name ? "page" : undefined} onClick={() => setTab(name)}>{{ today: "Train", progress: "Progress", plan: "Plan" }[name]}</button>)}</nav>
      {ready && status.state === "local" && <div className="banner"><p>{sessions.length ? `${plural(sessions.length, "session")} saved only in this browser.` : "Rohan’s own training log. Anything you log here stays in this browser."} If you clear the browser’s data, it’s gone.</p><button type="button" onClick={() => setAccount(true)}>Sign in to sync</button></div>}

      {tab === "today" && <>
        {saved && <section className="saved" role="status"><h2>Saved</h2><p>{plans[saved.planId].label}, {plural(saved.logs.reduce((total, log) => total + log.sets.length, 0), "set")} in {minutes(saved.durationSeconds)}.</p>{newRecords.length > 0 && <p>{plural(newRecords.length, "record")}: {newRecords.map(record => `${exercises[record.exerciseId as Exercise["id"]].name} ${setText(exercises[record.exerciseId as Exercise["id"]], record.set)}`).join(", ")}.</p>}</section>}
        {draft ? (
          <section className="next">
            <h2>{plans[draft.planId].label} is still open</h2>
            <p>{plural(draft.logs.flatMap(log => log.sets).filter(set => set.done).length, "set")} done. Started {dayText(dayKey(new Date(draft.startedAt)))}.</p>
            <button type="button" className="primary" onClick={() => train(true)}>Continue workout</button>
          </section>
        ) : (
          <section className="next">
            <div className="switches">
              <div className="switch" role="group" aria-label="Workout day">{strengthDays.map(id => <button type="button" key={id} aria-pressed={plan === id} onClick={() => setChosenPlan(id)}>{plans[id].label}</button>)}</div>
              <div className="switch" role="group" aria-label="Place">{(["gym", "home"] as const).map(place => <button type="button" key={place} aria-pressed={mode === place} onClick={() => choosePlace(place)}>{place === "gym" ? "Gym" : "Home"}</button>)}</div>
            </div>
            <h2>{plans[plan].title}</h2>
            <p>{plans[plan].duration} · {plural(items.reduce((total, item) => total + item.sets, 0), "set")}{plan === nextPlan(sessions) ? " · next in your rotation" : ""}</p>
            <div className="row"><button type="button" className="primary" disabled={!ready} onClick={start}>Start {plans[plan].label}</button><button type="button" onClick={() => setForm({})}>Log something else</button></div>
            <ol className="queue">{items.map((item, index) => {
              const exercise = exercises[item.exerciseId], last = latest[item.exerciseId], target = nextTargets(last, item, exercise);
              return (
                <li key={item.exerciseId}>
                  <Thumb exercise={exercise} onOpen={() => setDetail(exercise)} />
                  <div><h3>{exercise.name}</h3><p className="mono">{last ? `Last ${logText(last)}` : `${item.sets} × ${item.min}–${item.max}`}</p>{last && <p className="mono aim">Aim {target.map(set => setText(exercise, set)).join(" · ")}</p>}</div>
                  {reordering && <span className="arrows"><button type="button" disabled={index === 0} aria-label={`Move ${exercise.name} up`} onClick={() => move(index, -1)}>↑</button><button type="button" disabled={index === items.length - 1} aria-label={`Move ${exercise.name} down`} onClick={() => move(index, 1)}>↓</button></span>}
                </li>
              );
            })}</ol>
            <button type="button" className="quiet" aria-pressed={reordering} onClick={() => setReordering(!reordering)}>{reordering ? "Done" : "Change order"}</button>
          </section>
        )}
      </>}
      {tab === "progress" && <Progress stats={stats} sessions={sessions} onEdit={session => setForm({ session })} onLog={day => setForm({ day })} />}
      {tab === "plan" && <Plan />}

      {detail && <ExerciseDetail exercise={detail} onClose={() => setDetail(null)} />}
      {form && <SessionForm {...form} onSave={saveForm} onClose={() => setForm(null)} />}
      {account && <Account state={status.state} waiting={waiting} onClose={() => setAccount(false)} onSync={syncNow} />}
    </main>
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
      <div className="row"><button type="button" onClick={() => void onSync()} disabled={state === "syncing"}>Sync now</button>
        <button type="button" className="quiet" onClick={async () => { const response = await fetch("/live-log/session", { method: "DELETE" }).catch(() => null); if (response?.ok) { await onSync(); onClose(); } else setNotice("Could not sign out. Try again."); }}>Sign out</button></div>
      {notice && <p role="alert" className="problem">{notice}</p>}
    </Modal>
  );
}
