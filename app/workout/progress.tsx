"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { exercises } from "./catalog";
import type { Session } from "../../workout/stats.mjs";
import { addDays, exerciseHistory, muscleSets, newestFirst, records, sessionDay, weekStart, type summary } from "../../workout/stats.mjs";
import { dayText, exerciseOf, kind, logText, minutes, plural, sessionName, setText } from "./parts";

type Summary = ReturnType<typeof summary>;
const WEEKS = 53;

function YearMap({ stats, sessions, onLog }: { stats: Summary; sessions: Session[]; onLog: (day: string) => void }) {
  const [picked, setPicked] = useState(stats.today);
  const scroller = useRef<HTMLDivElement>(null);
  const first = addDays(weekStart(stats.today), -7 * (WEEKS - 1));
  const weeks = Array.from({ length: WEEKS }, (_, i) => addDays(first, i * 7));
  useEffect(() => { if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth; }, []);
  const onDay = sessions.filter(session => sessionDay(session) === picked);
  const pick = (target: EventTarget) => { const day = (target as HTMLElement).dataset.day; if (day) setPicked(day); };
  return (
    <section>
      <h2>Days trained</h2>
      <div className="year" ref={scroller} tabIndex={0} role="group" aria-label={`Days trained in the last year. ${plural(stats.yearDays, "day")} so far in ${stats.today.slice(0, 4)}. Every session is listed under History.`}>
        <div className="year-grid" onClick={event => pick(event.target)} onPointerOver={event => { if (event.pointerType === "mouse") pick(event.target); }}>
          {weeks.map((week, column) => {
            const month = week.slice(5, 7), starts = column > 0 && month !== weeks[column - 1].slice(5, 7);
            return <span className="month mono" key={week} style={{ gridColumn: column + 1 }}>{starts && column < WEEKS - 2 ? dayText(week, { month: "short" }) : ""}</span>;
          })}
          {weeks.flatMap((week, column) => Array.from({ length: 7 }, (_, row) => {
            const day = addDays(week, row), entry = stats.days.get(day);
            return <i key={day} data-day={day <= stats.today ? day : undefined} className={`${day > stats.today ? "future" : entry?.strength ? "strength" : entry ? "other" : ""}${day === picked ? " picked" : ""}`} style={{ gridColumn: column + 1, gridRow: row + 2 }} />;
          }))}
        </div>
      </div>
      <div className="legend"><span><i className="strength" />Strength</span><span><i className="other" />Other activity</span></div>
      <p className="readout" aria-live="polite"><strong>{dayText(picked, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</strong> {onDay.length ? onDay.map(session => [sessionName(session), minutes(session.durationSeconds)].filter(Boolean).join(", ")).join(" · ") : "Nothing logged."} <button type="button" className="link" onClick={() => onLog(picked)}>Log this day</button></p>
    </section>
  );
}

function Strength({ sessions }: { sessions: Session[] }) {
  const trained = useMemo(() => {
    const counts = new Map<string, number>();
    for (const session of sessions) for (const log of session.logs) if (!exerciseOf(log.exerciseId).timed && logText(log)) counts.set(log.exerciseId, (counts.get(log.exerciseId) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]).map(([id]) => id);
  }, [sessions]);
  const [chosen, setChosen] = useState("");
  const [picked, setPicked] = useState<number | null>(null);
  const id = trained.includes(chosen) ? chosen : trained[0];
  if (!id) return null;
  const exercise = exerciseOf(id), all = exerciseHistory(sessions, id);
  const weighted = all.at(-1)!.weighted, points = all.filter(point => point.weighted === weighted);
  const scores = points.map(point => point.score), high = Math.max(...scores), low = Math.min(...scores);
  const span = high - low || high * 0.2 || 1, floor = low - span * 0.15, ceiling = high + span * 0.15;
  const begin = Date.parse(points[0].session.endedAt), width = Date.parse(points.at(-1)!.session.endedAt) - begin;
  const x = (i: number) => width ? 3 + (Date.parse(points[i].session.endedAt) - begin) / width * 94 : 50;
  const y = (value: number) => (ceiling - value) / (ceiling - floor) * 100;
  const index = Math.min(picked ?? points.length - 1, points.length - 1), point = points[index];
  const unit = weighted ? "kg" : "reps", show = (value: number) => `${Math.round(value * 10) / 10}`;
  const best = points.reduce((a, b) => b.score > a.score ? b : a);
  return (
    <section>
      <div className="section-head"><h2>Strength</h2>
        <select aria-label="Exercise" value={id} onChange={event => { setChosen(event.target.value); setPicked(null); }}>{trained.map(key => <option key={key} value={key}>{exerciseOf(key).name}</option>)}</select>
      </div>
      <p className="readout" aria-live="polite"><strong>{show(point.score)} {unit}</strong> {weighted ? "estimated one-rep max" : "best set"} · {setText(exercise, point.set)} on {dayText(point.day)}</p>
      {points.length > 1 ? (
        <div className="chart">
          <div className="plot">
          <span className="axis mono" style={{ top: `${y(high)}%` }}>{show(high)}</span>
          {high !== low && <span className="axis mono" style={{ top: `${y(low)}%` }}>{show(low)}</span>}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path className="rule" d={`M0 ${y(high)}H100M0 ${y(low)}H100`} />
              <path className="line" d={points.map((entry, i) => `${i ? "L" : "M"}${x(i)} ${y(entry.score)}`).join("")} />
            </svg>
            {points.map((entry, i) => <button type="button" key={entry.session.id} className="point" aria-pressed={i === index} aria-label={`${dayText(entry.day)}: ${show(entry.score)} ${unit}`} style={{ left: `${x(i)}%`, top: `${y(entry.score)}%` }} onClick={() => setPicked(i)} onPointerEnter={() => setPicked(i)} />)}
          </div>
          <div className="dates mono"><span>{dayText(points[0].day, { day: "numeric", month: "short" })}</span><span>{dayText(points.at(-1)!.day, { day: "numeric", month: "short" })}</span></div>
        </div>
      ) : <p>Do this exercise once more to draw a line.</p>}
      <p>Best so far: {setText(exercise, best.set)}{weighted ? ` ${exercise.weightLabel ?? "kg"}` : " reps"} on {dayText(best.day)}.</p>
    </section>
  );
}

function Muscles({ sessions, stats }: { sessions: Session[]; stats: Summary }) {
  const from = addDays(stats.today, -6);
  const totals = muscleSets(sessions.filter(session => sessionDay(session) >= from), exercises);
  if (!totals.length) return null;
  const top = totals[0][1];
  return (
    <section>
      <h2>Sets per muscle</h2><p>Last 7 days. An assisting muscle counts as half a set.</p>
      <dl className="muscles">{totals.map(([name, sets]) => <div key={name}><dt>{name}</dt><dd><i style={{ width: `${sets / top * 100}%` }} /></dd><dd className="mono">{sets}</dd></div>)}</dl>
    </section>
  );
}

export function Progress({ stats, sessions, onEdit, onLog }: { stats: Summary; sessions: Session[]; onEdit: (session: Session) => void; onLog: (day?: string) => void }) {
  const [shown, setShown] = useState(20);
  const ordered = useMemo(() => newestFirst(sessions), [sessions]);
  const time = sessions.reduce((total, session) => total + (session.durationSeconds ?? 0), 0);
  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([JSON.stringify(ordered, null, 2)], { type: "application/json" }));
    link.download = `workouts-${stats.today}.json`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  }
  return (
    <>
      <dl className="numbers">
        <div><dt>Days in {stats.today.slice(0, 4)}</dt><dd>{stats.yearDays}</dd></div>
        <div><dt>Best streak</dt><dd>{stats.best}<small> {stats.best === 1 ? "week" : "weeks"}</small></dd></div>
        <div><dt>Sessions</dt><dd>{sessions.length}</dd></div>
        <div><dt>Time</dt><dd>{Math.round(time / 360) / 10}<small> h</small></dd></div>
      </dl>
      <YearMap stats={stats} sessions={sessions} onLog={onLog} />
      <Strength sessions={sessions} />
      <Muscles sessions={sessions} stats={stats} />
      <section>
        <div className="section-head"><h2>History</h2><button type="button" onClick={() => onLog()}>Log a past session</button></div>
        {!ordered.length && <p>Nothing here yet. Finish a workout, or log one you already did.</p>}
        <ul className="history">{ordered.slice(0, shown).map(session => {
          const best = new Set(records(session, sessions).map(record => record.exerciseId));
          return (
            <li key={session.id}>
              <div className="history-head"><i className={kind(session)} /><strong>{sessionName(session)}</strong><span className="mono">{[dayText(sessionDay(session)), minutes(session.durationSeconds), session.planId !== "R" && session.mode === "home" ? "home" : ""].filter(Boolean).join(" · ")}</span><button type="button" className="quiet" aria-label={`Edit ${sessionName(session)}, ${dayText(sessionDay(session))}`} onClick={() => onEdit(session)}>Edit</button></div>
              {session.note && <p>{session.note}</p>}
              {session.planId !== "R" && <dl>{session.logs.filter(logText).map(log => <div key={log.exerciseId}><dt>{exerciseOf(log.exerciseId).name}{best.has(log.exerciseId) && <em>Record</em>}</dt><dd className="mono">{logText(log)}</dd></div>)}</dl>}
            </li>
          );
        })}</ul>
        <div className="row">{ordered.length > shown && <button type="button" onClick={() => setShown(shown + 40)}>Show more</button>}{ordered.length > 0 && <button type="button" className="quiet" onClick={download}>Download my data</button>}</div>
      </section>
    </>
  );
}
