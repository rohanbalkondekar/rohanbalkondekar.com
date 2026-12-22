import { z } from 'zod';
export const ACTIVITIES = ['strength', 'walk', 'run', 'cycle', 'swim', 'sport', 'mobility', 'other'];
const set = z.object({ weight: z.string().max(20), reps: z.string().max(20), rir: z.string().max(20), done: z.boolean() });
const logs = z.array(z.object({ exerciseId: z.string().max(100), sets: z.array(set).max(50) })).max(50);
const planId = z.enum(['A', 'B', 'C', 'R']), mode = z.enum(['gym', 'home']);
// Clocks drift. A record stamped in the future would block later edits, so it is stamped now instead.
const stamp = z.iso.datetime().transform(at => new Date(Math.min(Date.parse(at), Date.now())).toISOString());
export const sessionSchema = z.object({
  id: z.string().min(1).max(100), planId, mode: mode.optional(), activity: z.enum(ACTIVITIES).optional(), note: z.string().max(500).optional(),
  startedAt: z.iso.datetime().optional(), endedAt: z.iso.datetime(), durationSeconds: z.number().int().nonnegative().max(172800).optional(),
  logs, updatedAt: stamp.optional(), deleted: z.boolean().optional(),
}).transform(session => ({ ...session, updatedAt: session.updatedAt ?? new Date(session.endedAt).toISOString() }));
export const draftSchema = z.object({
  id: z.literal('active'), planId, mode, startedAt: z.iso.datetime(), lastSetAt: z.iso.datetime().optional(), logs, updatedAt: stamp, deleted: z.boolean().optional(),
});
/**
 * One round trip: store what the device changed, answer with everything. The newest edit of a record wins, and
 * deletions stay as marked records so other devices learn about them. A record that does not validate is reported
 * back and never blocks the rest.
 */
export async function sync(sql, owner, { sessions = [], draft = null } = {}) {
  const valid = new Map(), rejected = [];
  for (const item of sessions) {
    const parsed = sessionSchema.safeParse(item);
    if (parsed.success) valid.set(parsed.data.id, parsed.data); else rejected.push(String(item?.id ?? 'unknown'));
  }
  if (valid.size) await sql`INSERT INTO workout_sessions (owner, id, ended_at, payload)
    SELECT ${owner}, p->>'id', (p->>'endedAt')::timestamptz, p FROM jsonb_array_elements(${JSON.stringify([...valid.values()])}::jsonb) p
    ON CONFLICT (owner, id) DO UPDATE SET ended_at = excluded.ended_at, payload = excluded.payload
    WHERE COALESCE(workout_sessions.payload->>'updatedAt', '') < excluded.payload->>'updatedAt'`;
  const parsedDraft = draft ? draftSchema.safeParse(draft) : null;
  if (parsedDraft?.success) await sql`INSERT INTO workout_drafts (owner, updated_at, payload)
    VALUES (${owner}, ${parsedDraft.data.updatedAt}, ${JSON.stringify(parsedDraft.data)}::jsonb)
    ON CONFLICT (owner) DO UPDATE SET updated_at = excluded.updated_at, payload = excluded.payload WHERE workout_drafts.updated_at < excluded.updated_at`;
  return { ...await read(sql, owner), rejected };
}
export async function read(sql, owner) {
  const [sessions, drafts] = await Promise.all([
    sql`SELECT payload FROM workout_sessions WHERE owner = ${owner} ORDER BY ended_at DESC`,
    sql`SELECT payload FROM workout_drafts WHERE owner = ${owner}`,
  ]);
  return { sessions: sessions.map(row => row.payload), draft: drafts[0]?.payload ?? null };
}
