"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { exercises, type Exercise, type ExerciseId, type TrainingMode } from "./catalog";
import type { ExerciseLog, Session, SetLog } from "../../workout/stats.mjs";
import { doneSets, isStrength } from "../../workout/stats.mjs";
import { plans } from "./catalog";

export const exerciseOf = (id: string): Exercise => exercises[id as ExerciseId] ?? { id: id as ExerciseId, name: id, equipment: "", image: "", muscle: "", usesWeight: true, cues: [] };
export const ACTIVITY_NAMES: Record<string, string> = { strength: "Strength", walk: "Walk", run: "Run", cycle: "Cycling", swim: "Swim", sport: "Sport", mobility: "Mobility", other: "Other" };
export const sessionName = (session: Session) => session.planId !== "R"
  ? plans[session.planId].label
  : session.activity ? ACTIVITY_NAMES[session.activity] : session.logs[0] ? exerciseOf(session.logs[0].exerciseId).name : "Recovery";
export function setText(exercise: Exercise, set: SetLog) {
  if (exercise.timed) return `${set.reps} min`;
  return Number.parseFloat(set.weight) > 0 ? `${set.weight}\u00a0×\u00a0${set.reps}` : set.reps;
}
/** "40 kg × 10, 9, 8", with the weight repeated only when it changes. */
export function logText(log: ExerciseLog | undefined) {
  if (!log) return "";
  const exercise = exerciseOf(log.exerciseId), groups: { weight: string; reps: string[] }[] = [];
  for (const set of doneSets(log)) {
    const weight = !exercise.timed && Number.parseFloat(set.weight) > 0 ? set.weight : "";
    if (groups.at(-1)?.weight === weight) groups.at(-1)!.reps.push(set.reps); else groups.push({ weight, reps: [set.reps] });
  }
  return groups.map(({ weight, reps }) => weight ? `${weight}\u00a0${exercise.weightLabel ?? "kg"} × ${reps.join(", ")}` : `${reps.join(", ")} ${exercise.timed ? "min" : "reps"}`).join(" · ");
}
export const warmup = { gym: "Walk or cycle for 5 minutes. For exercise 1, do 8–10 light reps, then 3–5 medium reps.", home: "March for 3 minutes. Then do 8 squats, 8 hip hinges and 5 wall push-ups." };
export const minutes = (seconds?: number) => seconds === undefined ? "" : seconds >= 3600 ? `${Math.floor(seconds / 3600)} h ${Math.round((seconds % 3600) / 60)} min` : `${Math.max(1, Math.round(seconds / 60))} min`;
export const dayText = (key: string, options: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) => new Date(`${key}T12:00:00`).toLocaleDateString("en-GB", options);
export const kind = (session: Session) => isStrength(session) ? "strength" : "other";
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Native modal: focus trapping, Escape and focus return come with the element. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const dialog = ref.current; dialog?.showModal(); return () => dialog?.close(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === ref.current) onClose(); }}>
      <div className="sheet">
        <div className="sheet-head"><h2>{title}</h2><button type="button" className="quiet" onClick={onClose}>Close</button></div>
        {children}
      </div>
    </dialog>
  );
}
export const FormVideo = ({ exercise }: { exercise: Exercise }) => <a className="link" target="_blank" rel="noreferrer" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`how to do ${exercise.name} with proper form`)}`}>Watch the form on YouTube ↗</a>;
export function ExerciseDetail({ exercise, onClose }: { exercise: Exercise; onClose: () => void }) {
  return (
    <Modal title={exercise.name} onClose={onClose}>
      {exercise.image && <img className="detail-image" src={`/workout${exercise.image}`} alt="" />}
      <p>{exercise.muscle}. {exercise.equipment}.</p>
      <ul className="cues">{exercise.cues.map(cue => <li key={cue}>{cue}</li>)}</ul>
      <FormVideo exercise={exercise} />
    </Modal>
  );
}
/** The set table used while training and when correcting a saved workout. */
export function Sets({ log, onChange, onTick }: { log: ExerciseLog; onChange: (sets: SetLog[]) => void; onTick?: () => void }) {
  const exercise = exerciseOf(log.exerciseId);
  const update = (index: number, change: Partial<SetLog>) => onChange(log.sets.map((set, i) => i === index ? { ...set, ...change } : set));
  const layout = exercise.timed ? "timed" : exercise.usesWeight ? "weighted" : "reps-only";
  return (
    <div className={`sets ${layout}`}>
      <div className="set-row set-head" aria-hidden="true">
        <span>Set</span>
        {exercise.usesWeight && <span>{exercise.weightLabel ?? "kg"}</span>}
        <span>{exercise.timed ? "Minutes" : "Reps"}</span>{!exercise.timed && <span>Reps left</span>}<span>Done</span>
      </div>
      {log.sets.map((set, index) => (
        <div className={`set-row${set.done ? " done" : ""}`} key={index}>
          <span className="number">{index + 1}</span>
          {exercise.usesWeight && <input aria-label={`Set ${index + 1} weight, ${exercise.weightLabel ?? "kg"}`} inputMode="decimal" maxLength={7} value={set.weight} onFocus={event => event.target.select()} onChange={event => update(index, { weight: event.target.value })} />}
          <input aria-label={`Set ${index + 1} ${exercise.timed ? "minutes" : "reps"}`} inputMode="numeric" maxLength={4} value={set.reps} onFocus={event => event.target.select()} onChange={event => update(index, { reps: event.target.value })} />
          {!exercise.timed && <select aria-label={`Set ${index + 1}, reps you could still have done`} value={set.rir} onChange={event => update(index, { rir: event.target.value })}>{["0", "1", "2", "3", "4"].map(value => <option key={value} value={value}>{value === "4" ? "4+" : value}</option>)}</select>}
          <button type="button" className="tick" aria-pressed={set.done} aria-label={`Set ${index + 1} done`} disabled={!set.done && !(Number.parseFloat(set.reps) > 0)} onClick={() => { update(index, { done: !set.done }); if (!set.done) onTick?.(); }}>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4.5 10.5 3.6 3.6 7.4-8" /></svg>
          </button>
        </div>
      ))}
      <div className="set-actions">
        <button type="button" className="quiet" onClick={() => onChange([...log.sets, { ...(log.sets.at(-1) ?? { weight: "", reps: "", rir: "2" }), done: false }])}>+ Add set</button>
        {log.sets.length > 1 && !log.sets.at(-1)?.done && <button type="button" className="quiet" onClick={() => onChange(log.sets.slice(0, -1))}>Remove last</button>}
      </div>
    </div>
  );
}
export function Place({ value, onChange }: { value: TrainingMode; onChange: (place: TrainingMode) => void }) {
  return <div className="place" role="group" aria-label="Where you’re training">{(["gym", "home"] as const).map(place => <button type="button" key={place} aria-pressed={value === place} onClick={() => onChange(place)}>{place === "gym" ? "Gym" : "Home"}</button>)}</div>;
}
