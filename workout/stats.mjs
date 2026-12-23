// Pure workout arithmetic, shared by the page and its tests. A "session" is one saved workout or activity.
/** @typedef {{weight:string,reps:string,rir:string,done:boolean}} SetLog */
/** @typedef {{exerciseId:string,sets:SetLog[]}} ExerciseLog */
/** @typedef {{id:string,planId:'A'|'B'|'C'|'R',mode?:'gym'|'home',activity?:string,note?:string,startedAt?:string,endedAt:string,durationSeconds?:number,logs:ExerciseLog[],updatedAt?:string,deleted?:boolean,synced?:boolean}} Session */

export const WEEK_TARGET = 3;
const pad = n => String(n).padStart(2, '0');
/** Local calendar day as YYYY-MM-DD. @param {Date} date */
export const dayKey = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
/** @param {string} key @param {number} days */
export function addDays(key, days) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + days, 12));
}
/** Monday of the week a day falls in. @param {string} key */
export function weekStart(key) {
  const [y, m, d] = key.split('-').map(Number);
  return addDays(key, -((new Date(y, m - 1, d, 12).getDay() + 6) % 7));
}
/** A workout belongs to the day it started, so one that runs past midnight stays on the first day. @param {Session} s */
export const sessionDay = s => dayKey(new Date(s.startedAt ?? s.endedAt));
/** @param {Session} s */
export const isStrength = s => s.planId !== 'R' || s.activity === 'strength';
/** @param {Session[]} sessions newest first */
export const newestFirst = sessions => [...sessions].sort((a, b) => Date.parse(b.startedAt ?? b.endedAt) - Date.parse(a.startedAt ?? a.endedAt));

/**
 * The streak counts weeks, not days: rest days are part of training. Any session keeps a week alive, and the
 * current week cannot break the streak until it is over.
 * @param {Session[]} sessions @param {Date} now
 */
export function summary(sessions, now = new Date()) {
  const today = dayKey(now), thisWeek = weekStart(today);
  /** @type {Map<string, {strength:number, other:number}>} */
  const days = new Map();
  for (const s of sessions) {
    const key = sessionDay(s), day = days.get(key) ?? { strength: 0, other: 0 };
    day[isStrength(s) ? 'strength' : 'other'] += 1;
    days.set(key, day);
  }
  const weeks = new Set([...days.keys()].map(weekStart));
  let streak = 0;
  for (let w = weeks.has(thisWeek) ? thisWeek : addDays(thisWeek, -7); weeks.has(w); w = addDays(w, -7)) streak++;
  let best = 0;
  for (const w of weeks) {
    if (weeks.has(addDays(w, -7))) continue;
    let run = 1;
    while (weeks.has(addDays(w, run * 7))) run++;
    best = Math.max(best, run);
  }
  const last = [...days.keys()].filter(d => d <= today).sort().at(-1);
  return {
    today, days, streak, best,
    week: Array.from({ length: 7 }, (_, i) => addDays(thisWeek, i)),
    weekStrength: sessions.filter(s => isStrength(s) && weekStart(sessionDay(s)) === thisWeek).length,
    activeThisWeek: weeks.has(thisWeek),
    yearDays: [...days.keys()].filter(d => d.slice(0, 4) === today.slice(0, 4)).length,
    daysSince: last ? Math.round((Date.parse(today) - Date.parse(last)) / 86400000) : null,
  };
}

/** Accepts "32,5" as well as "32.5". @param {string} value */
export const number = value => { const n = Number.parseFloat(String(value).replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : 0; };
/** @param {ExerciseLog | undefined} log */
export const doneSets = log => log?.sets.filter(set => set.done && number(set.reps) > 0) ?? [];
/** Estimated one-rep max (Epley), or plain reps when the movement has no weight. @param {SetLog} set */
export function score(set) {
  const weight = number(set.weight), reps = number(set.reps);
  return weight ? weight * (reps === 1 ? 1 : 1 + reps / 30) : reps;
}
/** The best set of an exercise in one session. @param {ExerciseLog | undefined} log @returns {SetLog | null} */
export const bestSet = log => doneSets(log).reduce((best, set) => {
  if (!best) return set;
  // A weighted set always outranks an unweighted one; their scores are in different units.
  const weighted = Number(number(set.weight) > 0) - Number(number(best.weight) > 0);
  return weighted > 0 || (weighted === 0 && score(set) > score(best)) ? set : best;
}, null);
/** Every session's best set for one exercise, oldest first. @param {Session[]} sessions @param {string} exerciseId */
export const exerciseHistory = (sessions, exerciseId) => newestFirst(sessions).reverse().flatMap(session => {
  const set = bestSet(session.logs.find(log => log.exerciseId === exerciseId));
  return set ? [{ session, day: sessionDay(session), set, score: score(set), weighted: number(set.weight) > 0 }] : [];
});
/** Exercises where this session beat every earlier one. A first attempt is a baseline, not a record. @param {Session} session @param {Session[]} sessions */
export function records(session, sessions) {
  const at = Date.parse(session.startedAt ?? session.endedAt);
  const earlier = sessions.filter(s => s.id !== session.id && Date.parse(s.startedAt ?? s.endedAt) < at);
  return session.logs.flatMap(log => {
    const set = bestSet(log);
    const weighted = set && number(set.weight) > 0;
    const past = exerciseHistory(earlier, log.exerciseId).filter(entry => entry.weighted === weighted);
    return set && past.length && score(set) > Math.max(...past.map(entry => entry.score)) + 1e-9 ? [{ exerciseId: log.exerciseId, set }] : [];
  });
}
/** The most recent session in which each exercise was actually done. @param {Session[]} sessions @returns {Record<string, ExerciseLog>} */
export function latestLogs(sessions) {
  const latest = {};
  for (const session of newestFirst(sessions)) for (const log of session.logs) if (!latest[log.exerciseId] && doneSets(log).length) latest[log.exerciseId] = log;
  return latest;
}
/**
 * Next target by double progression: add a rep per set until every set reaches the top of the range, then add the
 * smallest useful weight and start again at the bottom. A set taken to failure (0 left) repeats as it was.
 * @param {ExerciseLog | undefined} last @param {{sets:number,min:number,max:number}} item @param {{usesWeight:boolean,defaultWeight?:string}} exercise
 * @returns {SetLog[]}
 */
export function nextTargets(last, item, exercise) {
  const done = doneSets(last);
  const top = done.length >= item.sets && done.every(set => number(set.reps) >= item.max && set.rir !== '0');
  return Array.from({ length: item.sets }, (_, i) => {
    const previous = done[i] ?? done.at(-1);
    if (!previous) return { weight: exercise.usesWeight ? exercise.defaultWeight ?? '' : '', reps: String(item.min), rir: '2', done: false };
    const weight = number(previous.weight), reps = number(previous.reps);
    if (top && exercise.usesWeight) return { weight: String(weight + (weight < 10 ? 1 : 2.5)), reps: String(item.min), rir: '2', done: false };
    const next = previous.rir === '0' ? reps : exercise.usesWeight ? Math.max(reps, Math.min(item.max, reps + 1)) : reps + 1;
    return { weight: previous.weight, reps: String(next), rir: '2', done: false };
  });
}
/**
 * Moves an open workout to the other place. Exercises with a ticked set stay, the rest become the new place's plan,
 * so switching there and back never loses work.
 * @param {ExerciseLog[]} logs @param {ExerciseLog[]} planned the new place's exercises with fresh targets @returns {ExerciseLog[]}
 */
export function switchPlace(logs, planned) {
  const kept = logs.map(log => ({ ...log, sets: log.sets.filter(set => set.done) })).filter(log => log.sets.length);
  const left = planned.map(log => ({ ...log, sets: log.sets.slice(kept.find(entry => entry.exerciseId === log.exerciseId)?.sets.length ?? 0) }));
  return [
    ...kept.map(log => ({ ...log, sets: [...log.sets, ...left.find(entry => entry.exerciseId === log.exerciseId)?.sets ?? []] })),
    ...left.filter(log => !kept.some(entry => entry.exerciseId === log.exerciseId)),
  ];
}
const REGIONS = { 'Side shoulders': 'Shoulders', 'Rear shoulders': 'Shoulders', Lats: 'Back', 'Upper back': 'Back' };
/** Sets per muscle: a set counts 1 for the main muscle and half for the one that assists. @param {Session[]} sessions @param {Record<string,{muscle:string,timed?:boolean}>} exercises */
export function muscleSets(sessions, exercises) {
  const totals = {};
  for (const session of sessions) for (const log of session.logs) {
    const exercise = exercises[log.exerciseId];
    if (!exercise || exercise.timed) continue;
    exercise.muscle.split(' · ').forEach((name, i) => {
      const label = name[0].toUpperCase() + name.slice(1), muscle = REGIONS[label] ?? label;
      totals[muscle] = (totals[muscle] ?? 0) + doneSets(log).length * (i ? 0.5 : 1);
    });
  }
  return Object.entries(totals).filter(([, sets]) => sets > 0).sort((a, b) => b[1] - a[1]);
}
/**
 * When a workout ended. Finishing long after the last ticked set means the page was left open, so the clock stops
 * ten minutes after that set. @param {string} startedAt @param {string | undefined} lastSetAt @param {Date} now
 */
export function finishTime(startedAt, lastSetAt, now = new Date()) {
  const end = lastSetAt ? Math.min(now.getTime(), Date.parse(lastSetAt) + 600_000) : now.getTime();
  return { endedAt: new Date(end).toISOString(), durationSeconds: Math.max(0, Math.round((end - Date.parse(startedAt)) / 1000)) };
}
