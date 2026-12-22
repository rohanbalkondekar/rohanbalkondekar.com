"use client";
import { useEffect, useRef, useState } from "react";
import { plans, type Exercise, type ExerciseId, type PlanExercise } from "./catalog";
import type { Draft } from "./storage";
import type { ExerciseLog } from "../../workout/stats.mjs";
import { finishTime } from "../../workout/stats.mjs";
import { exerciseOf, ExerciseDetail, Modal, plural, Sets, Thumb } from "./parts";

const clock = (seconds: number) => `${seconds >= 3600 ? `${Math.floor(seconds / 3600)}:${String(Math.floor(seconds / 60) % 60).padStart(2, "0")}` : Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function Logger({ draft, latest, onChange, onLeave, onFinish, onDiscard }: {
  draft: Draft; latest: Record<string, ExerciseLog>; onChange: (draft: Draft) => void;
  onLeave: () => void; onFinish: (minutes: number) => Promise<void>; onDiscard: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [rest, setRest] = useState<{ endsAt: number; name: string } | null>(null);
  const [detail, setDetail] = useState<Exercise | null>(null);
  const [closing, setClosing] = useState<"finish" | "discard" | null>(null);
  const [length, setLength] = useState("");
  const [problem, setProblem] = useState("");
  const audio = useRef<AudioContext | null>(null);
  const items: PlanExercise[] = plans[draft.planId][draft.mode === "gym" ? "gymExercises" : "homeExercises"];
  const sets = draft.logs.flatMap(log => log.sets);
  const done = sets.filter(set => set.done).length;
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
    if (seconds) { setNow(Date.now()); setRest({ endsAt: Date.now() + seconds * 1000, name: exerciseOf(log.exerciseId).name }); }
  }
  function close() {
    if (!done) return setClosing("discard");
    setLength(String(Math.max(1, Math.min(240, Math.round(finishTime(draft.startedAt, draft.lastSetAt).durationSeconds / 60)))));
    setProblem(""); setClosing("finish");
  }
  return (
    <div className="logger">
      <div className="logger-bar">
        <button type="button" className="quiet" onClick={onLeave}>Back</button>
        <div><strong>{plans[draft.planId].label}</strong><span className="mono">{clock(Math.max(0, Math.floor((now - Date.parse(draft.startedAt)) / 1000)))} · {done}/{sets.length} sets</span></div>
        <button type="button" className="primary small" onClick={close}>Finish</button>
      </div>
      <progress max={sets.length} value={done} aria-label="Sets done" />
      <p className="note">{draft.mode === "gym" ? "Warm up first: 5 minutes of walking or cycling, then 8 to 10 light reps of the first exercise." : "Warm up first: march for 3 minutes, then 8 squats, 8 hip hinges and 5 wall push-ups."} “Left” means the reps you could still have done.</p>
      {draft.logs.map((log, index) => {
        const exercise = exerciseOf(log.exerciseId), item = items.find(entry => entry.exerciseId === log.exerciseId);
        return (
          <section className="exercise" key={log.exerciseId as ExerciseId}>
            <div className="exercise-head">
              <Thumb exercise={exercise} onOpen={() => setDetail(exercise)} />
              <div><h2>{exercise.name}</h2><p>{item ? `${item.min} to ${item.max} ${exercise.timed ? "min" : "reps"} · ` : ""}{exercise.cues[0]}</p></div>
            </div>
            <Sets log={log} last={latest[log.exerciseId]} onTick={() => ticked(log)} onChange={next => {
              const added = next.filter(set => set.done).length > log.sets.filter(set => set.done).length;
              onChange({ ...draft, lastSetAt: added ? new Date().toISOString() : draft.lastSetAt, logs: draft.logs.map((entry, i) => i === index ? { ...entry, sets: next } : entry) });
            }} />
          </section>
        );
      })}
      <button type="button" className="quiet danger" onClick={() => setClosing("discard")}>Discard workout</button>
      {rest && (
        <aside className={`rest${restOver ? " over" : ""}`} role="timer" aria-label="Rest timer">
          <div><span>{restOver ? "Rest over" : `Rest · ${rest.name}`}</span><strong className="mono">{clock(Math.max(0, restLeft))}</strong></div>
          {!restOver && <button type="button" onClick={() => setRest({ ...rest, endsAt: rest.endsAt + 30_000 })}>+30 s</button>}
          <button type="button" onClick={() => setRest(null)}>{restOver ? "Close" : "Skip"}</button>
        </aside>
      )}
      {detail && <ExerciseDetail exercise={detail} onClose={() => setDetail(null)} />}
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
          <div className="row"><button type="button" onClick={() => setClosing(null)}>Keep going</button><button type="button" className="danger" onClick={onDiscard}>Discard</button></div>
        </Modal>
      )}
    </div>
  );
}
