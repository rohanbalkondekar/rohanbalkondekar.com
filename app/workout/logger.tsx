"use client";
import { useEffect, useRef, useState } from "react";
import { plans, type PlanExercise, type TrainingMode } from "./catalog";
import type { Draft } from "./storage";
import type { ExerciseLog } from "../../workout/stats.mjs";
import { finishTime } from "../../workout/stats.mjs";
import { exerciseOf, FormVideo, logText, Modal, Place, plural, Sets, warmup } from "./parts";

const clock = (seconds: number) => `${seconds >= 3600 ? `${Math.floor(seconds / 3600)}:${String(Math.floor(seconds / 60) % 60).padStart(2, "0")}` : Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function Logger({ draft, latest, onChange, onPlace, onLeave, onFinish, onDiscard }: {
  draft: Draft; latest: Record<string, ExerciseLog>; onChange: (draft: Draft) => void; onPlace: (place: TrainingMode) => void;
  onLeave: () => void; onFinish: (minutes: number) => Promise<void>; onDiscard: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [rest, setRest] = useState<{ endsAt: number } | null>(null);
  const [index, setIndex] = useState(() => Math.max(0, draft.logs.findIndex(log => log.sets.some(set => !set.done))));
  const [closing, setClosing] = useState<"finish" | "discard" | null>(null);
  const [length, setLength] = useState("");
  const [problem, setProblem] = useState("");
  const audio = useRef<AudioContext | null>(null);
  const items: PlanExercise[] = plans[draft.planId][draft.mode === "gym" ? "gymExercises" : "homeExercises"];
  const sets = draft.logs.flatMap(log => log.sets);
  const done = sets.filter(set => set.done).length;
  const log = draft.logs[index], exercise = exerciseOf(log.exerciseId), item = items.find(entry => entry.exerciseId === log.exerciseId);
  const go = (next: number) => { setIndex(next); window.scrollTo(0, 0); };
  const restLeft = rest ? Math.ceil((rest.endsAt - now) / 1000) : 0;

  // Both clocks are read from the time of day, so a locked phone cannot slow them down.
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, 500);
    document.addEventListener("visibilitychange", tick);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, []);
  useEffect(() => {
    let lock: WakeLockSentinel | undefined, left = false;
    const request = () => { if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").then(value => { if (left) void value.release(); else lock = value; }).catch(() => {}); };
    request();
    document.addEventListener("visibilitychange", request);
    return () => { left = true; document.removeEventListener("visibilitychange", request); void lock?.release(); void audio.current?.close(); };
  }, []);
  const restOver = rest !== null && restLeft <= 0;
  useEffect(() => {
    if (!restOver) return;
    navigator.vibrate?.([180, 90, 180]);
    const context = audio.current;
    if (context) for (const [at, pitch] of [[0, 660], [0.2, 880]]) {
      const tone = context.createOscillator(), volume = context.createGain();
      tone.frequency.value = pitch; volume.gain.value = 0.12;
      tone.connect(volume).connect(context.destination);
      tone.start(context.currentTime + at); tone.stop(context.currentTime + at + 0.15);
    }
    const timer = window.setTimeout(() => setRest(null), 6000);
    return () => window.clearTimeout(timer);
  }, [restOver]);

  function ticked(log: ExerciseLog) {
    // Phones only allow sound that starts from a tap, so the beep is prepared here.
    try { audio.current ??= new AudioContext(); void audio.current.resume(); } catch { /* no sound on this device */ }
    const seconds = items.find(item => item.exerciseId === log.exerciseId)?.restSeconds ?? 90;
    if (seconds) { setNow(Date.now()); setRest({ endsAt: Date.now() + seconds * 1000 }); }
  }
  function close() {
    if (!done) return setClosing("discard");
    setLength(String(Math.max(1, Math.min(240, Math.round(finishTime(draft.startedAt, draft.lastSetAt).durationSeconds / 60)))));
    setProblem(""); setClosing("finish");
  }
  return (
    <div className="logger">
      <div className="logger-bar">
        <button type="button" className="quiet" onClick={onLeave}>Pause</button>
        <div><span>{plans[draft.planId].label}</span><strong>{done} of {sets.length} sets · {clock(Math.max(0, Math.floor((now - Date.parse(draft.startedAt)) / 1000)))}</strong></div>
        <button type="button" className="quiet" onClick={close}>Finish</button>
        <progress max={sets.length} value={done} aria-label="Sets done" />
      </div>
      <Place value={draft.mode} onChange={onPlace} />
      <select className="picker" aria-label="Choose exercise" value={index} onChange={event => go(Number(event.target.value))}>{draft.logs.map((entry, i) => <option key={entry.exerciseId} value={i}>{entry.sets.every(set => set.done) ? "✓ " : ""}{i + 1}. {exerciseOf(entry.exerciseId).name}</option>)}</select>
      <section className="card focus">
        {exercise.image && <img className="focus-image" src={`/workout${exercise.image}`} alt="" />}
        <div className="focus-body">
          <div className="focus-title"><div><p className="eyebrow">Exercise {index + 1} of {draft.logs.length}</p><h1>{exercise.name}</h1><p>{exercise.muscle}</p></div>
            {item && <p className="target"><strong>{item.sets} sets</strong>{item.min}–{item.max} {exercise.timed ? "min" : "reps"} each</p>}</div>
          {latest[log.exerciseId] && <p className="last"><span>Last time</span><strong>{logText(latest[log.exerciseId])}</strong></p>}
          {done === 0 && <p className="warm"><strong>Warm up first.</strong> {warmup[draft.mode]}</p>}
          <Sets key={log.exerciseId} log={log} onTick={() => ticked(log)} onChange={next => {
            const added = next.filter(set => set.done).length > log.sets.filter(set => set.done).length;
            onChange({ ...draft, lastSetAt: added ? new Date().toISOString() : draft.lastSetAt, logs: draft.logs.map((entry, i) => i === index ? { ...entry, sets: next } : entry) });
          }} />
          {!exercise.timed && <p className="hint">Reps left means how many more you could have done. Aim for 2.</p>}
          <div className="form-check"><p className="eyebrow">Form check</p><ul className="cues">{exercise.cues.map(cue => <li key={cue}>{cue}</li>)}</ul><FormVideo exercise={exercise} /></div>
        </div>
      </section>
      <button type="button" className="quiet danger" onClick={() => setClosing("discard")}>Discard workout</button>
      <div className="dock">
        {rest && (
          <aside className={`rest${restOver ? " over" : ""}`} role="timer" aria-label="Rest timer">
            <div><span>{restOver ? "Rest over. Next set." : "Rest"}</span><strong>{clock(Math.max(0, restLeft))}</strong></div>
            {!restOver && <button type="button" onClick={() => setRest({ endsAt: rest.endsAt + 30_000 })}>+30 s</button>}
            <button type="button" onClick={() => setRest(null)}>{restOver ? "Close" : "Skip"}</button>
          </aside>
        )}
        <div className="steps">
          <button type="button" className="secondary" disabled={index === 0} onClick={() => go(index - 1)}>Previous</button>
          {index < draft.logs.length - 1
            ? <button type="button" className={log.sets.every(set => set.done) ? "primary" : "secondary"} onClick={() => go(index + 1)}>{log.sets.every(set => set.done) ? "Next exercise" : "Skip for now"}</button>
            : <button type="button" className="primary" onClick={close}>Finish workout</button>}
        </div>
      </div>
      {closing === "finish" && (
        <Modal title="Finish workout" onClose={() => setClosing(null)}>
          <p>{plural(done, "set")} done.{done < sets.length ? ` ${plural(sets.length - done, "unticked set")} won’t be saved.` : ""}</p>
          <form className="form" onSubmit={event => { event.preventDefault(); onFinish(Number(length)).catch(() => setProblem("Could not save on this device. Your workout is still open.")); }}>
            <label>Minutes<input inputMode="numeric" type="number" min={1} max={600} required value={length} onChange={event => setLength(event.target.value)} /></label>
            {problem && <p role="alert" className="problem">{problem}</p>}
            <button className="primary">Save workout</button>
          </form>
        </Modal>
      )}
      {closing === "discard" && (
        <Modal title="Discard workout?" onClose={() => setClosing(null)}>
          <p>{done ? `This removes ${plural(done, "ticked set")}.` : "No sets are ticked yet."} It can’t be undone.</p>
          <div className="row"><button type="button" className="secondary" onClick={() => setClosing(null)}>Keep going</button><button type="button" className="secondary danger" onClick={onDiscard}>Discard</button></div>
        </Modal>
      )}
    </div>
  );
}
