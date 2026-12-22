"use client";
import { useState } from "react";
import type { Session } from "../../workout/stats.mjs";
import { dayKey, doneSets, sessionDay } from "../../workout/stats.mjs";
import { ACTIVITY_NAMES, exerciseOf, Modal, sessionName, Sets } from "./parts";

/** Logs a session after the fact, or corrects and deletes a saved one. */
export function SessionForm({ session, day, onSave, onClose }: { session?: Session; day?: string; onSave: (session: Session) => Promise<void>; onClose: () => void }) {
  const today = dayKey(new Date());
  const [activity, setActivity] = useState(session?.activity ?? "strength");
  const [date, setDate] = useState(session ? sessionDay(session) : day ?? today);
  const [length, setLength] = useState(session ? session.durationSeconds === undefined ? "" : String(Math.max(1, Math.round(session.durationSeconds / 60))) : "45");
  const [note, setNote] = useState(session?.note ?? "");
  const [logs, setLogs] = useState(session?.logs ?? []);
  const [deleting, setDeleting] = useState(false);
  const [problem, setProblem] = useState("");
  const quick = !session || !!session.activity;
  const save = (next: Session) => onSave(next).catch(() => setProblem("Could not save on this device. Try again."));
  function submit() {
    const durationSeconds = length ? Math.round(Number(length) * 60) : undefined, span = (durationSeconds ?? 0) * 1000;
    // Keep the original time of day. A new session ends now, or starts at noon on an earlier day.
    const start = new Date(session ? session.startedAt ?? session.endedAt : date === today ? Math.max(Date.now() - span, new Date(`${today}T00:00:00`).getTime()) : `${date}T12:00:00`);
    const [year, month, dayOfMonth] = date.split("-").map(Number);
    start.setFullYear(year, month - 1, dayOfMonth);
    const kept = logs.map(log => ({ ...log, sets: doneSets(log) })).filter(log => log.sets.length);
    if (session && !quick && !kept.length) return setProblem("Tick at least one set, or delete the workout.");
    void save({
      ...(session ?? { id: crypto.randomUUID(), planId: "R" as const }), ...(quick ? { activity } : {}),
      startedAt: start.toISOString(), endedAt: new Date(start.getTime() + span).toISOString(), durationSeconds, note: note.trim() || undefined, logs: kept,
    });
  }
  return (
    <Modal title={session ? `Edit ${sessionName(session)}` : "Log a session"} onClose={onClose}>
      <form className="form" onSubmit={event => { event.preventDefault(); submit(); }}>
        {quick && <fieldset><legend>What did you do?</legend><div className="choices">{Object.entries(ACTIVITY_NAMES).map(([value, name]) => <label key={value}><input type="radio" name="activity" value={value} checked={activity === value} onChange={() => setActivity(value)} /><span>{name}</span></label>)}</div></fieldset>}
        <div className="pair">
          <label>Day<input type="date" required max={today} value={date} onChange={event => setDate(event.target.value)} /></label>
          <label>Minutes<input type="number" inputMode="numeric" min={1} max={600} required={!session} value={length} onChange={event => setLength(event.target.value)} /></label>
        </div>
        {!quick && logs.map((log, index) => <div className="edit-log" key={log.exerciseId}><h3>{exerciseOf(log.exerciseId).name}</h3><Sets log={log} onChange={sets => setLogs(logs.map((entry, i) => i === index ? { ...entry, sets } : entry))} /></div>)}
        <label>Note<input value={note} maxLength={500} placeholder="Optional" onChange={event => setNote(event.target.value)} /></label>
        {problem && <p role="alert" className="problem">{problem}</p>}
        <button className="primary">Save</button>
        {session && (deleting
          ? <div className="row"><span>Delete this for good?</span><button type="button" className="secondary" onClick={() => setDeleting(false)}>Keep</button><button type="button" className="secondary danger" onClick={() => void save({ ...session, deleted: true })}>Delete</button></div>
          : <button type="button" className="quiet danger" onClick={() => setDeleting(true)}>Delete session</button>)}
      </form>
    </Modal>
  );
}
