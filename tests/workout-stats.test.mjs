import assert from 'node:assert/strict';
import test from 'node:test';
import { bestSet, finishTime, latestLogs, muscleSets, nextTargets, records, sessionDay, summary, switchPlace, weekStart } from '../workout/stats.mjs';
const set = (weight, reps, done = true, rir = '2') => ({ weight, reps, rir, done });
const at = (day, extra = {}) => { const start = new Date(`${day}T18:00:00`); return { id: day, planId: 'A', startedAt: start.toISOString(), endedAt: new Date(+start + 3e6).toISOString(), logs: [], ...extra }; };
const now = new Date('2026-12-22T21:00:00'); // a Tuesday

test('the streak counts weeks, and the current week cannot break it before it ends', () => {
  const past = [at('2026-12-01'), at('2026-12-09'), at('2026-12-20')];
  assert.equal(summary(past, now).streak, 3);
  assert.equal(summary(past, now).activeThisWeek, false);
  assert.equal(summary([...past, at('2026-12-22')], now).streak, 4);
  assert.equal(summary(past, new Date('2026-12-28T09:00:00')).streak, 0, 'a whole missed week ends it');
  assert.equal(summary([...past, at('2026-12-23')], new Date('2026-12-28T09:00:00')).streak, 4, 'logging the missed week restores it');
});
test('best streak, days and the weekly target count days and sessions correctly', () => {
  const stats = summary([at('2025-12-29'), at('2026-01-06'), at('2026-12-21'), at('2026-12-22'), at('2026-12-22', { id: 'walk', planId: 'R', activity: 'walk' })], now);
  assert.equal(stats.best, 2, 'a streak runs across New Year');
  assert.equal(stats.yearDays, 3);
  assert.equal(stats.weekStrength, 2, 'a walk is not a strength session');
  assert.equal(stats.daysSince, 0);
  assert.equal(weekStart('2026-12-27'), '2026-12-21', 'Sunday closes the week');
  assert.deepEqual([summary([], now).streak, summary([], now).best, summary([], now).daysSince], [0, 0, null]);
});
test('a workout past midnight belongs to the day it started', () => {
  assert.equal(sessionDay({ ...at('2026-12-20'), startedAt: new Date('2026-12-20T23:30:00').toISOString(), endedAt: new Date('2026-12-21T00:20:00').toISOString() }), '2026-12-20');
});
test('an unticked exercise never replaces the last real result', () => {
  const real = at('2026-12-15', { logs: [{ exerciseId: 'leg-press', sets: [set('30', '10')] }] });
  const skipped = at('2026-12-18', { logs: [{ exerciseId: 'leg-press', sets: [set('30', '8', false)] }] });
  assert.equal(latestLogs([skipped, real])['leg-press'].sets[0].reps, '10');
});
test('targets add reps, then weight, and hold after a set to failure', () => {
  const item = { sets: 2, min: 8, max: 12 }, press = { usesWeight: true, defaultWeight: '20' };
  const targets = sets => nextTargets(sets && { exerciseId: 'x', sets }, item, press).map(s => `${s.weight}x${s.reps}`);
  assert.deepEqual(targets(null), ['20x8', '20x8']);
  assert.deepEqual(targets([set('30', '10'), set('30', '12')]), ['30x11', '30x12']);
  assert.deepEqual(targets([set('30', '12'), set('30', '12')]), ['32.5x8', '32.5x8']);
  assert.deepEqual(targets([set('5', '12'), set('5', '12')]), ['6x8', '6x8']);
  assert.deepEqual(targets([set('30', '12')]), ['30x12', '30x12'], 'one set at the top is not the whole prescription');
  assert.deepEqual(targets([set('30', '9', true, '0'), set('30', '8')]), ['30x9', '30x9']);
  assert.deepEqual(nextTargets({ sets: [set('', '15')] }, { sets: 1, min: 6, max: 15 }, { usesWeight: false })[0].reps, '16');
});
test('records compare like with like and a first attempt is only a baseline', () => {
  const log = (...sets) => [{ exerciseId: 'press', sets }];
  const first = at('2026-12-01', { logs: log(set('30', '10')) }), second = at('2026-12-05', { logs: log(set('32,5', '10')) }), third = at('2026-12-09', { logs: log(set('30', '10')) });
  const all = [third, second, first];
  assert.deepEqual(all.map(s => records(s, all).length), [0, 1, 0]);
  assert.equal(bestSet({ sets: [set('', '40'), set('10', '5')] }).weight, '10');
});
test('sets per muscle give the assisting muscle half and skip unticked sets', () => {
  const session = at('2026-12-22', { logs: [{ exerciseId: 'row', sets: [set('20', '10'), set('20', '10'), set('20', '10', false)] }, { exerciseId: 'gone', sets: [set('1', '1')] }] });
  assert.deepEqual(muscleSets([session], { row: { muscle: 'Upper back · biceps' } }), [['Back', 2], ['Biceps', 1]]);
});
test('a workout left open ends ten minutes after its last set', () => {
  const start = '2026-12-21T10:00:00.000Z', last = '2026-12-21T10:40:00.000Z';
  assert.equal(finishTime(start, last, new Date('2026-12-22T09:00:00Z')).durationSeconds, 3000);
  assert.equal(finishTime(start, last, new Date('2026-12-21T10:42:00Z')).durationSeconds, 2520);
});
test('switching place keeps ticked sets, swaps the rest and can be undone', () => {
  const plan = (...ids) => ids.map(exerciseId => ({ exerciseId, sets: [set('5', '8', false), set('5', '8', false), set('5', '8', false)] }));
  const home = plan('home-squat', 'home-row', 'home-curl'), gym = plan('leg-press', 'seated-row');
  home[0].sets.forEach(s => { s.done = true; }); home[1].sets[0].done = true;
  const shape = logs => logs.map(log => `${log.exerciseId} ${log.sets.filter(s => s.done).length}/${log.sets.length}`);
  const moved = switchPlace(home, gym);
  assert.deepEqual(shape(moved), ['home-squat 3/3', 'home-row 1/1', 'leg-press 0/3', 'seated-row 0/3']);
  assert.deepEqual(shape(switchPlace(moved, plan('home-squat', 'home-row', 'home-curl'))), shape(home));
});
