// Founder notes: one entry per day (the owner's local date), with a title. Saving a day again replaces it and keeps
// the previous version in previous_title/previous_body, so one bad rewrite can be undone.
import { cleanBody, ValidationError } from '../live-log/store.mjs';
export const DEFAULT_ZONE = 'Asia/Kuala_Lumpur';
const COLUMNS = 'day::text, title, body, time_zone, created_at, updated_at';
const toNote = row => ({ day: row.day, title: row.title, body: row.body, timeZone: row.time_zone, createdAt: new Date(row.created_at).toISOString(), updatedAt: new Date(row.updated_at).toISOString() });
export async function ensureSchema(sql) {
  await sql`CREATE TABLE IF NOT EXISTS founder_notes (day date PRIMARY KEY, title text NOT NULL, body text NOT NULL, time_zone text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), previous_title text, previous_body text)`;
}
async function withSchema(sql, run) {
  try { return await run(); }
  catch (error) { if (error?.code !== '42P01') throw error; }
  await ensureSchema(sql);
  return run();
}
const validZone = zone => { try { return typeof zone === 'string' && !!new Intl.DateTimeFormat('en-GB', { timeZone: zone }); } catch { return false; } };
export const today = zone => new Date().toLocaleDateString('en-CA', { timeZone: zone });
export async function readNotes(sql, limit = 1000) {
  return (await withSchema(sql, () => sql.query(`SELECT ${COLUMNS} FROM founder_notes ORDER BY day DESC LIMIT $1`, [limit]))).map(toNote);
}
// Every day with its last change, without the note bodies, for the sitemap.
export async function readNoteDates(sql) {
  return (await withSchema(sql, () => sql.query('SELECT day::text, updated_at FROM founder_notes ORDER BY day DESC'))).map(row => ({ day: row.day, updatedAt: new Date(row.updated_at).toISOString() }));
}
const realDay = day => /^(?!0000)\d{4}-\d{2}-\d{2}$/.test(day) && !isNaN(Date.parse(day)) && new Date(day).toISOString().startsWith(day);
// One day's note with the nearest saved days around it. `note` is undefined when that day has none.
export async function readNote(sql, day) {
  if (!realDay(day)) return {};
  const notes = (await withSchema(sql, () => sql.query(`SELECT ${COLUMNS} FROM founder_notes WHERE day IN ($1::date, (SELECT max(day) FROM founder_notes WHERE day < $1::date), (SELECT min(day) FROM founder_notes WHERE day > $1::date))`, [day]))).map(toNote);
  return { note: notes.find(note => note.day === day), newer: notes.find(note => note.day > day), older: notes.find(note => note.day < day) };
}
export async function saveNote(sql, { day, title, body, timeZone } = {}) {
  const zone = validZone(timeZone) ? timeZone : DEFAULT_ZONE, text = cleanBody(body);
  const name = typeof title === 'string' ? title.replace(/[\u0000-\u001f]+/g, ' ').trim() : '';
  const date = day ?? today(zone);
  if (!name || name.length > 120) throw new ValidationError('title is required, at most 120 characters');
  if (!text) throw new ValidationError('body is empty');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date)) || isNaN(Date.parse(date)) || date > today('Pacific/Kiritimati')) throw new ValidationError('day must be YYYY-MM-DD and not in the future');
  const [row] = await withSchema(sql, () => sql`INSERT INTO founder_notes (day, title, body, time_zone) VALUES (${date}::date, ${name}, ${text}, ${zone})
    ON CONFLICT (day) DO UPDATE SET title = EXCLUDED.title, body = EXCLUDED.body, time_zone = EXCLUDED.time_zone, updated_at = now(), previous_title = founder_notes.title, previous_body = founder_notes.body
    RETURNING day::text, title, body, time_zone, created_at, updated_at`);
  return toNote(row);
}
export async function deleteNote(sql, day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(day))) throw new ValidationError('day must be YYYY-MM-DD');
  const rows = await withSchema(sql, () => sql`DELETE FROM founder_notes WHERE day = ${day}::date RETURNING day::text`);
  if (rows.length !== 1) throw new ValidationError(`No note for ${day}`);
  return null;
}
