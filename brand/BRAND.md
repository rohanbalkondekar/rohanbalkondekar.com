# Brand: Rohan Balkondekar

Read this before you make anything public in Rohan's name: a page on this site, a post, a slide, a banner or a profile field. Everything should look and sound like it came from the same person.

## The one line

**I build agents that run companies.**

This sentence goes everywhere: the site tagline, the link preview, the LinkedIn banner, and the first line of every bio. Change it only with Rohan's approval, and change it everywhere at once.

The credential line under it: **AI Lead at Xsolla · Founder of Vibegrow**. Use exactly these words. No "AI @", no "Prev." lists.

## The mark

**R.**, a bold R (Geist 800) whose full stop is a peacock-feather eye: a green-teal circle, a blue circle and a navy pupil, all touching at the bottom. The peacock is the bird that shows its work, and Rohan builds in public. The eye is the signature detail. It ends his name and it ends the one line.

| File (`brand/logo/`) | Use |
|---|---|
| `mark-dark.svg`, `mark-light.svg` | the R. on dark or light backgrounds |
| `wordmark-dark.svg`, `wordmark-light.svg` | "Rohan Balkondekar" with the eye as its full stop |
| `icon.svg` | app icon, avatar, favicon (navy rounded square) |
| `eye.svg` (also `img/eye.svg`) | the eye alone, as a full stop after a name or a headline |

- Rebuild everything with `python3 brand/logo/build.py` (needs `fonttools` and `brotli`).
- One eye per surface, and only as a full stop. Don't scatter it as decoration, outline it, recolour it or animate it.
- Where text is all you have (a profile name, a bio), use 🦚 instead.
- Keep backgrounds plain. No dot grids or patterns behind the mark.

## Colour

| Role | Dark background | Light background |
|---|---|---|
| Canvas | `#0F172A` navy-black | `#FBFCFD` |
| Glow (one, behind the subject) | `#122044` | none |
| Text | `#E2E8F0` | `#0B1220` |
| Muted text | `#91A1B9` | `#64748B` |
| **Signature green-teal** | `#5EEAD4` | `#0D9488` |
| **Signature blue** | `#3B82F6` | `#1D4ED8` |

- Green-teal is the colour people should remember. It carries links, tags, highlights and the outer ring of the mark.
- The plume gradient (green-teal to blue, left to right) is used **once per surface**, on the few words that matter most.
- No other accent colours. Orange belongs to OutSight, so it stays off Rohan's surfaces. Purple stays off too.

## Type

- **Geist** for everything people read: headings 650 to 700 with tight tracking, body 400.
- **Monospace** (`ui-monospace`) for URLs, handles, dates and labels.
- The notebook pages (/writing, /live-log) keep their serif, because they are meant to read like a journal. The terminal page (/agent-log) keeps its monospace. What ties them to the rest is the mark in the header and the signature colours.

## Voice

Follow Rohan's voice file (`writing/voice.md` in his private notes), which is his own list. In short: a short punchy opener, a number or something concrete first, in-jokes for people in the field, casual words, at most one emoji as a wink at the end of a line. No keynote three-part sentences and no corporate closers.

## Every post

1. **Hook first.** The first line has to work on its own, because it's all most people will read.
2. **One idea.** If you have two, write two posts.
3. **On-brand visual.** Use `brand/card.html#post?title=...` (rendered at 1080×1350), a screenshot of real work, or a photo of Rohan doing the thing. No stock images, no AI art and no other palettes.
4. **It ties back to the one line.** Agents, building companies with them, or building in public. Anything else is off-brand, however good it is.
5. **Sign-off:** none in the text, because the card carries the name and the URL. Link to rohanbalkondekar.com when the post points somewhere.

## Profiles

| Field | Text |
|---|---|
| Name | Rohan Balkondekar 🦚 |
| Headline / bio line 1 | AI Lead at Xsolla · Founder of Vibegrow |
| Bio line 2 | I build agents that run companies. |
| Link | rohanbalkondekar.com |
| Banner | `brand/linkedin-banner.png` (render from `brand/card.html#banner`) |
| Photo | the same photo everywhere; `brand/logo/icon.svg` where a logo goes instead (company pages, apps) |

## What makes this brand different

Rohan's AI agents keep a public log of his goals and the work towards them (/agent-log). He also counts his rejections in public (/rejections). These are the things people will remember. Point to them, and keep them updated, because a stale log looks worse than having none.
