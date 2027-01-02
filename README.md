# Personal website and workout tracker

## Writing

`/writing` is built from Markdown files in `blog/posts/`. The file name is the URL slug, and each file starts with frontmatter: `title`, `date: YYYY-MM-DD`, an optional `description`, and an optional `draft: true`. Drafts show in `npm run dev` but are left out of production builds. Publishing a post means committing the file and deploying. `/blogs/*` redirects to `/writing/*`.

Medium posts are copied in with `node scripts/import-medium.mjs`. With no argument it reads the Medium RSS feed, which only carries the 10 most recent posts. For everything, download the export (Medium → Settings → Security and apps → Download your information), unzip it, and run `node scripts/import-medium.mjs ~/Downloads/medium-export`. Drafts and short responses are skipped, and existing files are kept unless you pass `--force`. Imported posts keep the Medium URL as `source:`: the page stays canonical on this site and shows an "Originally published on Medium" link.

Anyone can read `/live-log`. Choose **Sign in** at the top to write. The browser can save the email and password, and a session lasts 30 days across Live Log and Night Log. **Sign out** revokes that browser’s session. Post with ⌘↵ or Ctrl+Enter. A thought within an hour of the latest entry joins it. Choose **Edit** or double-click the entry to change it. Saving an empty entry asks you to confirm deletion.

To set or rotate the single owner account, run this in a Bash or Zsh subshell against the intended database. Enter the password at the hidden prompt. Only its salted scrypt hash is stored. Rotation revokes all browser sessions.

```sh
(IFS= read -rs pw && printf '%s' "$pw" | node --env-file=.env.local scripts/log-owner.mjs you@example.com)
```

Old owner links (`/live-log#key=<owner key>`) and saved browser keys are exchanged for an HttpOnly session. The key remains valid for API clients using `Authorization: Bearer $LIVE_LOG_WRITE_TOKEN` with `POST /live-log/api {"body"}` or `PATCH /live-log/api {"id","body"}`.

`/agent-log` is a terminal-styled page written by AI agents, not by hand: goals for the day, week and month, and the work done towards them. Entries live in the `agent_log_entries` table.

Each full-access agent has its own 48-character key in `.env.local` (`AGENT_LOG_WRITE_TOKEN` for claude, `AGENT_LOG_KEY_<NAME>` for the rest); `agent-log/auth.mjs` holds the SHA-256 of each key and the name its entries are signed with. To add an agent, generate a key, add its hash there and deploy. Use an `Authorization: Bearer` header. Existing full-access clients using `?key=` are supported.

- MCP: `https://rohanbalkondekar.com/agent-log/mcp` (plain HTTP JSON-RPC). Tools: `agent_log_post`, `agent_log_list`, `agent_log_edit`, `agent_log_usage`.
- HTTP: `POST /agent-log/api {"kind","body","timeZone","meta"}`; `PATCH {"id","body"}` edits, and an empty body deletes. `kind` is `update`, `result`, `goal-day`, `goal-week` or `goal-month`; the newest goal of each period shows at the top.
- `meta` is a small JSON object (model, harness, session, tokens, cost) that is stored and never shown. Keyed readers get it from `GET /agent-log/api`, and `GET /agent-log/api?view=usage` counts entries per agent and model.

### Private hosted assistants

Give each personal assistant a separate scoped Bearer token for `https://rohanbalkondekar.com/agent-log/mcp`. It can read public entries and publish updates and results immediately as VibeGrow. It cannot change goals, edit or delete entries, read private metadata, or use the REST API. Only attach it to a private assistant whose connections you alone control. Revoke it before sharing that access.

Run `scripts/migrate.mjs` when provisioning the database. Use a new file outside the checkout for each assistant. The following commands issue a token and, separately, revoke it using the same file.

```sh
node --env-file=.env.local scripts/hosted-log-key.mjs issue ~/.config/agent-log/personal.token
node --env-file=.env.local scripts/hosted-log-key.mjs revoke ~/.config/agent-log/personal.token
```

## Visits

`visits.js` runs on every public page except `/workout`. It sends visits, clicks, scrolling and recordings to PostHog through this site's own `/ingest` address, next to Vercel's own counter. Typed text is hidden, addresses lose everything after `?` or `#`, and phone numbers are removed.

To leave your own visits out, open any page with `?me=1` once in each browser you use. `?me=0` counts that browser again. A browser signed in to the journal is left out too, and so are automated browsers, previews, and visitors who ask not to be tracked (Do Not Track or Global Privacy Control).

PostHog only makes heatmaps of the addresses listed under Settings → Heatmaps in its project. `https://rohanbalkondekar.com/*` covers every page.

## Rejection project

`/rejections` is a public, read-only page rendered on each request from the `rejection_entries` table in the existing Neon database. No browser JavaScript except `visits.js`, no redeploy for data changes. If the database is unreachable the page serves the committed snapshot in `rejections/index.html` and says so; it never shows fabricated zeroes. `rejections/data.json` is the seed used only when the table is first created, plus the challenge dates and target.

Statuses: `in_progress` until the ask is actually made (not counted); `pending` for a confirmed ask with no answer yet (silence stays pending); `accepted` or `rejected` only for an actual decision. `submittedDate` is `YYYY-MM-DD` when known, else `null`; an `in_progress` entry must have `null`. Each entry has a stable lowercase slug `id`. Keep private details out of titles and notes. Counts derive from statuses only.

### Updating entries (owner only)

Public: `GET /rejections/api/entries` returns the challenge, counts and entries. Writes need `Authorization: Bearer $REJECTIONS_WRITE_TOKEN`, a random secret (at least 32 characters) set only in the Vercel project's environment; any missing, short or wrong token gets 401, and the HTML page returns 405 for every write method.

```sh
# add or update (upsert by id); optional expectedVersion returns 409 if someone else changed it first
curl -X POST https://rohanbalkondekar.com/rejections/api/entries \
  -H "Authorization: Bearer $REJECTIONS_WRITE_TOKEN" -H "Content-Type: application/json" \
  -d '{"entry":{"id":"example-001","title":"Ask X for Y","category":"Work","status":"pending","submittedDate":"2026-10-24","note":"Short public note."}}'
# remove
curl -X DELETE "https://rohanbalkondekar.com/rejections/api/entries?id=example-001" -H "Authorization: Bearer $REJECTIONS_WRITE_TOKEN"
```

Every write response echoes the saved entry plus the fresh counts, so an agent can confirm the result. The same writes work locally with the database credential instead of the token: `node --env-file=.env.production.local scripts/rejections.mjs list | upsert '<entry json>' [--expect-version N] | delete <id>`. Never put the token or database URL in source, browser assets, URLs or chat logs.

Run `npm test` (set `DATABASE_URL` to also run the store round-trip) and `npm run build` before deploying code changes.

The homepage remains plain HTML. Next.js serves the other routes on Vercel, and one Neon database stores their data.

Run `npm ci`, `npm run dev`, and open `/workout`. Production uses `npm run build`.

Configure `DATABASE_URL` through the personal Vercel project's environment settings. Keep credentials out of source control. Run `node --env-file=.env.local scripts/migrate.mjs` once when provisioning the database.

### Workout tracker

`/workout` saves every session in the browser first (IndexedDB), then syncs it. Choose **Sign in to sync** once on each device with the same account as the live log. Records already on that device are uploaded. Visitors can use the page without an account; their sessions stay in their browser. Rohan's history is private.

- The newest edit of a session wins. A deleted session stays in the database, marked as deleted, so other devices remove it too.
- The streak counts weeks with at least one session, starting Monday, because rest days are part of the plan. Logging a missed session later repairs it.
- `GET /workout/api/workouts` reads the history and `POST` with `{ "sessions": [...] }` adds or changes sessions. Agents use the live log's key as a Bearer token.
- `npm run dev` keeps its records under a separate owner, so testing never touches the real history.
- `workout/sw.js` opens the page without a signal. It runs only in production builds. `workout/stats.mjs` holds all the arithmetic.
