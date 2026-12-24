# Brand: Rohan Balkondekar

Read this before you make anything public in Rohan's name: a web page, poster, slide deck, social card, banner, infographic, thumbnail, or profile field. Everything should look and sound like it came from the same person.

- **Canonical URL (GitHub):** `https://github.com/rohanbalkondekar/rohanbalkondekar.com/blob/main/brand/BRAND.md`
- **Raw Markdown (for agents):** `https://raw.githubusercontent.com/rohanbalkondekar/rohanbalkondekar.com/main/brand/BRAND.md`

---

## 1. Identity & Locked Copy

| Element | Exact text / rule |
|---|---|
| **The one line** | **I build agents that run companies.** |
| **Credential line** | **AI Lead at Xsolla · Founder of Aasra Inc.** (exact wording; no `"AI @"`, no `"Prev."` lists) |
| **Location** | **Kuala Lumpur · San Francisco** (`Kuala Lumpur and San Francisco` in prose) |
| **Domain** | `rohanbalkondekar.com` |
| **Contact** | `rohan@vibegrow.io` |
| **Emoji substitute** | `🦚` (text-only fields where an SVG/image cannot go) |

Change **The one line** only with Rohan's approval, and change it across every surface (site tagline, link previews, LinkedIn banner, bios) at once.

### Brand Separation

| Brand | Canvas | Signature accent | Mark |
|---|---|---|---|
| **Rohan Balkondekar (personal)** | `#0F172A` navy-black / `#FBFCFD` light | Green-teal `#5EEAD4` & blue `#3B82F6` | Five-spoke peacock fan |
| **OutSight AI** (company) | Warm black | Signal orange | OutSight wordmark |
| **VibeGrow** (product) | `#191715` dark warm charcoal | Green `#8FCFA2` | Green sprout |

**Workout app exception:** `/workout` is its own app, with the warm neutral palette Rohan chose: paper `#F4F1E9`, card `#FFFDF8`, sand `#E5E1D7`, black `#11130F`, lime `#D5F24B`, orange `#F1762C` and the RG mark. Do not restyle it with the personal navy and teal.

Never bleed company accents onto Rohan's personal surfaces: no orange (OutSight), no VibeGrow sprout/palette, and no AI-purple.

---

## 2. The Mark — Five-Spoke Peacock Fan

Eleven circles, one geometric rule: **five open feather eyes, five inner dots on the same spokes, and one blue pivot** at `(50, 73)` that every spoke points back to. The peacock is the bird that shows its work, and Rohan builds in public.

### Exact Geometry & SVG (`viewBox="5 24 90 56"`)

- **Outer eyes (`r="6.5"`, `fill="none"`, `stroke-width="4.7"`):**
  `[15.02, 57.15]`, `[29.03, 40.31]`, `[50, 34]`, `[70.97, 40.31]`, `[84.98, 57.15]`
- **Inner spoke dots (`r="4.25"`):**
  `[29.75, 63.4]`, `[37.86, 53.65]`, `[50, 50]`, `[62.14, 53.65]`, `[70.25, 63.4]`
- **Pivot (`r="5.1"`):**
  `[50, 73]`

| Variant | Eyes | Inner dots | Pivot |
|---|---|---|---|
| Dark (`mark-dark.svg`, `img/mark.svg`) | `#5EEAD4` | `#35B9D7` | `#3B82F6` |
| Light (`mark-light.svg`, `img/mark-light.svg`) | `#0D9488` | `#087B9E` | `#1D4ED8` |
| App icon (`icon.svg`, `100×100`, `rx="22"`, fill `#0F172A`) | `#5EEAD4` | `#35B9D7` | `#3B82F6` |

### Files & Rules

| File | Use |
|---|---|
| `brand/logo/mark-dark.svg`, `brand/logo/mark-light.svg` | Master fan SVGs for dark or light backgrounds |
| `img/mark.svg`, `img/mark-light.svg` | Identical files served by `rohanbalkondekar.com` |
| `brand/logo/icon.svg` | App icon, avatar, and favicon (`#0F172A` rounded square, `scale(.86)`) |

- Rebuild all logo files with `node brand/logo/build.mjs` (never edit individual SVGs by hand).
- **One mark per surface**, anchored beside or above the name/title — never inline inside a sentence.
- **Sizing:** `24px` height (site header lockup), `96px` width (portrait poster), `150px` width (LinkedIn banner), `250px` width (OG social card).
- **Plain backgrounds only:** no dot grids, textures, or busy patterns behind the mark.
- **Do not mutate the static fan:** do not add/remove dots, recolor, add drop shadows/outlines, or animate it.

---

## 3. Colour System, Gradients & Ambient Glows

### Core Palette Tokens

| Role | Dark mode (default / posters / banners) | Light mode (OG card) |
|---|---|---|
| **Canvas (`--bg`)** | `#0F172A` | `#FBFCFD` |
| **Elevated surface / card (`--card`)** | `rgba(30, 41, 59, 0.5)` | `#FFFFFF` |
| **Ambient glow** | `#122044` (see gradient below) | none |
| **Primary heading (`--heading`)** | `#E2E8F0` | `#0B1220` |
| **Body copy (`--body`)** | `#94A3B8` | `#475569` |
| **Muted / URLs / subtitles (`--muted`)** | `#91A1B9` | `#64748B` |
| **Faint / dates / eyebrows (`--faint`)** | `#64748B` | `#64748B` |
| **Signature green-teal (`--teal`)** | `#5EEAD4` | `#0D9488` (mark & gradient) / `#0F766E` (UI text & tags) |
| **Mid-spoke cyan (mark dots)** | `#35B9D7` | `#087B9E` |
| **Signature blue** | `#3B82F6` | `#1D4ED8` |
| **Tag pill background (`--teal-dim`)** | `rgba(45, 212, 191, 0.10)` | `rgba(13, 148, 136, 0.09)` |
| **Selection (`::selection`)** | `#5EEAD4` bg / `#0F172A` text | `#0F766E` bg / `#FFFFFF` text |
| **Card hairline / shadow (`--row-shadow`)** | `inset 0 1px 0 0 rgba(148, 163, 184, 0.1), 0 6px 24px rgba(2, 6, 23, 0.35)` | `0 0 0 1px rgba(15, 23, 42, 0.07), 0 8px 24px rgba(15, 23, 42, 0.07)` |

### Website Themes

The homepage button cycles three themes. Black is the default; blue stays the canvas for posters, banners and cards. Logo, plume gradient and teal accent stay the same in each; only the neutrals change.

| Theme | Canvas | Heading | Body | Muted | Faint | Accent |
|---|---|---|---|---|---|---|
| **Blue** (`dark`) | `#0F172A` | `#E2E8F0` | `#94A3B8` | `#91A1B9` | `#64748B` | `#5EEAD4` |
| **Black** (`black`) | `#11130F` | `#F4F1E9` | `#A9ABA2` | `#B4B6AD` | `#7D8077` | `#5EEAD4` |
| **Paper** (`light`) | `#F4F1E9` | `#151712` | `#55594F` | `#62675D` | `#686C61` | `#0F766E` |

`/growth` is a data page: it uses the same three themes and button, and has no glow or plume gradient. The accent marks only the selected reading and keyboard focus.

### Gradients & Glows (Copyable CSS)

1. **The Plume Gradient (signature accent highlight — ONCE per surface):**
   Apply left-to-right **only once** per poster, banner, hero, or slide on the few words or hero metric that carry the point:
   ```css
   /* Dark surfaces */
   .plume {
     background: linear-gradient(90deg, #5EEAD4, #3B82F6);
     -webkit-background-clip: text;
     background-clip: text;
     color: transparent;
   }

   /* Light surfaces */
   .plume-light {
     background: linear-gradient(90deg, #0D9488, #1D4ED8);
     -webkit-background-clip: text;
     background-clip: text;
     color: transparent;
   }
   ```
   On the homepage the gradient flows continuously from left to right, with two soft light fields drifting over it, using only teal, cyan and blue. A pointer or finger moving over the words stirs the colour like liquid: it is dragged along, curls into eddies, keeps drifting after the pointer stops, and settles back to the calm flow within about six seconds. It stays still for visitors who ask for reduced motion.
2. **Single Ambient Glow (dark posters, banners, slides — behind the focal subject):**
   ```css
   background: radial-gradient(ellipse 60% 80% at 70% 50%, #122044 0%, transparent 70%);
   ```
   Light surfaces use no glow.
3. **Interactive Page Cursor Glow (web):**
   ```css
   /* Dark: rgba(29, 78, 216, 0.12) · Light: rgba(37, 99, 235, 0.06) */
   background: radial-gradient(600px at 50% 20%, rgba(29, 78, 216, 0.12), transparent 80%);
   ```

### Color Bans

- **No orange** (OutSight AI) and **no purple/violet** ("AI purple" mesh gradients, neon glows, rainbow ribbons).
- **No off-palette brights or stock glassmorphism clutter.** Green-teal `#5EEAD4` / `#0D9488` is the single memorable accent; `#3B82F6` / `#1D4ED8` completes the plume gradient and pivot.

---

## 4. Typography System

- **Primary Sans (`Geist`):** Variable font (`300–800`), self-hosted at `/fonts/geist.woff2`, fallback `system-ui, -apple-system, sans-serif`, `-webkit-font-smoothing: antialiased`.
- **Monospace (`--mono`):** `ui-monospace, "SF Mono", SFMono-Regular, Menlo, monospace` with `font-variant-numeric: tabular-nums` for dates, counters, URLs, handles, and section labels.
- **Journal Serif (`Vollkorn`):** Reserved solely for the notebook routes (`/writing`, `/live-log`). The terminal route (`/agent-log`) stays monospace. All sub-surfaces keep the peacock fan mark and signature colors.

### Locked Type Scale

| Surface / Role | Font | Size | Weight | Tracking | Line-height | Color |
|---|---|---|---|---|---|---|
| **Poster headline (`1080×1350`)** | Geist | `92px` | `700` | `-0.035em` | `1.04` | `#E2E8F0` (+ 1 `.plume`) |
| **OG name (`1200×630`)** | Geist | `84px` | `650` | `-0.035em` | `1.05` | `#0B1220` |
| **Banner headline (`1584×396`)** | Geist | `52px` | `650` | `-0.03em` | `1.08` | `#E2E8F0` (+ `.plume`) |
| **Site hero tagline** | Geist | `clamp(36px, 9.6vw, 48px)` | `600` | `-0.042em` | `1.04` | `--heading` (+ `.plume`) |
| **Poster footer name** | Geist | `28px` | `600` | `-0.01em` | `1.2` | `#E2E8F0` |
| **Poster / banner URL** | `--mono` | `20px` | `500` | `0` | `1.3` | `#91A1B9` |
| **Site nav / name lockup** | Geist | `16px` | `600` | `-0.01em` | `1` | `--heading` |
| **Body prose** | Geist | `16px` | `400` | `0` | `1.6` | `--body` (`max-width: 62ch`) |
| **Card / experience description** | Geist | `14px` | `400` | `0` | `1.6` | `--body` |
| **Section labels & nav (`uppercase`)** | `--mono` | `12px` | `500` | `0.08em` | `1.2` | `--faint` / `--heading` |
| **Dates & metrics** | `--mono` | `12px` | `400` | `0` | `1.4` | `--faint` (`tabular-nums`) |
| **Pill tags** | Geist | `12px` | `500` | `0` | `1.4` | `--teal` on `--teal-dim` (`px 12`, `py 5`, `radius 999px`) |

---

## 5. Posters, Banners, Social Cards & Slides

### A. Portrait Post Cover (`1080×1350`, 4:5)
- **Canvas:** `#0F172A` with the single `#122044` radial glow (`radial-gradient(ellipse 60% 80% at 70% 50%, #122044 0%, transparent 70%)`).
- **Margins:** `padding: 96px 88px`, vertical space-between column (`display: flex; flex-direction: column; justify-content: space-between;`).
- **Top:** `mark-dark.svg` at `96px` wide, left-aligned.
- **Middle:** `<h1>` at `92px / 700 / -0.035em / 1.04`, `max-width: 13ch`. Optional `.plume` on 1–3 key words only.
- **Footer:** Left `Rohan Balkondekar` (`Geist`, `28px`, `600`), right `rohanbalkondekar.com` (`--mono`, `20px`, `500`, `#91A1B9`).
- **Render from repo root:**
  ```bash
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
    --headless --hide-scrollbars --allow-file-access-from-files --virtual-time-budget=3000 \
    --window-size=1080,1350 --screenshot=brand/post-cover.png \
    "file://$PWD/brand/card.html#post?title=Your%20hook%20goes%20here"
  ```

### B. LinkedIn / X Header Banner (`1584×396`)
- **Canvas:** `#0F172A` with the `#122044` radial glow (`at 70% 50%`).
- **Composition:** Right-aligned (`justify-content: flex-end; align-items: center; gap: 44px; padding-right: 96px;`) because the circular profile photo covers the bottom-left.
- **Content:** `mark-dark.svg` at `150px` wide beside `I build agents` / `that run companies.` (`run companies.` in `.plume`, `52px / 650 / -0.03em / 1.08`) and `rohanbalkondekar.com` (`margin-top: 18px`, `20px` `--mono`, `#91A1B9`).
- **Render from repo root:**
  ```bash
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
    --headless --hide-scrollbars --allow-file-access-from-files --virtual-time-budget=3000 \
    --window-size=1584,396 --screenshot=brand/linkedin-banner.png \
    "file://$PWD/brand/card.html#banner"
  ```

### C. OpenGraph / Link Preview (`1200×630`)
- **Canvas:** Light `#FBFCFD` (no glow).
- **Composition:** Centered horizontal lockup (`gap: 40px`): `250px` `mark-light.svg` beside `Rohan Balkondekar` (`Geist`, `84px`, `650`, `-0.035em`, `#0B1220`).
- **Render from repo root** (bump `og-vN.png` filename on updates to bust social preview caches):
  ```bash
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
    --headless --hide-scrollbars --allow-file-access-from-files --virtual-time-budget=3000 \
    --window-size=1200,630 --screenshot=og-v5.png scripts/og.html
  ```

### D. Posters, Slides, YouTube Infographics & Explainer Visuals
- **Dimensions:** `1920×1080` or `3200×1800` (16:9 Retina) for slides/video infographics; `1080×1350` (4:5) or `1080×1080` (1:1) for social posters.
- **Space & density:** Keep at least **40% open `#0F172A` negative space**. **One idea per visual.** Generous padding (`80–96px` at 1080p scale).
- **Visual craft:** Crisp geometric SVG charts, clean timelines, or real work screenshots with restrained `1px` `rgba(148, 163, 184, 0.12)` rules and `#5EEAD4` data highlights. Use `--mono` with `tabular-nums` for every axis tick, KPI, and annotation.
- **Plume restraint:** At most **one** `.plume` phrase or hero metric per poster/slide, and **one** `mark-dark.svg` anchored quietly in a corner.
- **Forbidden:** Emoji walls, multi-card grid dashboards, glowing glassmorphic cards, rainbow gradients, stock photos, or AI-generated art.

---

## 6. Voice & Editorial Rules

Follow `writing/voice.md` in Rohan's private notes (`~/Personal/writing/voice.md`):
- **Lead with a punch or a concrete number:** short, direct openers (`"Things just got real!"`, `"70% of Software Engineers..."`), arrow chains (`base -> instruct -> ...`), and in-jokes for builders.
- **Plain, casual diction:** `kinda`, `gonna`, `banger`, `bro`, `folks`, dry one-word verdicts (`"Disappointing."`), concrete analogies (bread, bakeries, franchises).
- **At most one emoji** at the end of a line as a wink (`🕹️`, `🔮`, `🚀`, `✨`, `🦚`).
- **Avoid:** Keynote three-part sentences (`"one person, many agents, approvals where they matter"`), corporate closers (`"we can help you with that"`), em dashes, `"not X but Y"` antithesis cadence, hedging adverbs, and long throat-clearing intros.

---

## 7. Every Post Checklist

1. **Hook first.** The first line must stand on its own, because it is all most people see before "See more".
2. **One idea.** If you have two, write two posts.
3. **On-brand visual.** Render via `brand/card.html#post?title=...` (`1080×1350`), a real screenshot of shipped work, or a real photo of Rohan. No stock images, no AI art, no off-palette graphics.
4. **Tie back to the one line.** Agents, building companies with them, or building in public. Anything else is off-brand.
5. **No text sign-off.** The card footer already carries `Rohan Balkondekar` and `rohanbalkondekar.com`. Link to `rohanbalkondekar.com` when the post points somewhere.

---

## 8. Profiles

| Field | Value |
|---|---|
| **Name** | `Rohan Balkondekar 🦚` |
| **Headline / bio line 1** | `AI Lead at Xsolla · Founder of Aasra Inc.` |
| **Bio line 2** | `I build agents that run companies.` |
| **Location** | `Kuala Lumpur · San Francisco` |
| **Link** | `https://rohanbalkondekar.com` |
| **Banner** | `brand/linkedin-banner.png` (rendered from `brand/card.html#banner`) |
| **Old banner** | `brand/archive/linkedin-banner-2024-accelerate-ai.jpg` ("Accelerate AI", Feb 2024, archived for reference) |
| **Photo** | Consistent personal portrait everywhere; `brand/logo/icon.svg` where a brand logo goes instead (company pages, apps) |

---

## 9. What Makes This Brand Different

Rohan's AI agents maintain a public log of his goals and shipped work at `https://rohanbalkondekar.com/agent-log`, and he tracks his rejections in public at `https://rohanbalkondekar.com/rejections`. Point to them when relevant, and keep them fresh — a stale log looks worse than none.
