# Reel SaaS Engine — StyleDNA + ProjectTimeline

Turns the GithubListingsReel workflow into a multi-tenant SaaS engine:
raw footage + reference style → editable, beat-synced vertical video,
rendered programmatically in Remotion. No timeline editing.

## Web App — ReelDNA Studio (`web/`)

A simple 3-step React + TypeScript + Vite + `@remotion/player` web app implementing the `StyleDNA` + `ProjectTimeline` pipeline directly in the browser:

1. **Upload Raw Footage** — Drop your raw talking-head or screen video (optional voiceover or photo too).
2. **Upload Style Reference** — Drop a reference reel (or pick a preset); the browser extracts its color palette, typography, caption style, contact sheet, and shot cut rhythm (`editRhythm.cutFractions`) offline or via optional Gemini Vision (BYOK).
3. **Prompt & Create Reel with Remotion** — Describe what you want the reel to say and click **Create Reel with Remotion** to generate a beat-synced `ProjectTimeline` (`video_clip` hook + `kinetic` middles with giant captions & punch-in zooms + `video_clip` outro) and play it live in `@remotion/player`.

Includes quick Revision Chat patches (`Fix banding`, `Captions on top`, `Slow down bridge`, etc.), an optional collapsed **Customize Beats & Captions** drawer, `9:16` / `4:5` / `16:9` aspect switching, and browser MP4 export (WebCodecs + `mp4-muxer`, WebM fallback) plus Remotion `props.json` / `style-dna.json` / `timeline.json` downloads.

Run locally from the repository root:

```bash
cd web && npm install
npm run dev      # http://localhost:5173
npm run build    # production build in web/dist/
```

## What this folder is

This is the **engine template (v1)**, built from the product blueprint
pasted 2026-12-06. It is NOT a refactor of the original
`GithubListingsReel` file — that source was not in this workspace
(searched `~/workspace` for `GithubListingsReel` / `SAVEO_THEME`, no hit).
To do the true refactor, point me at the repo / upload `components.tsx`
+ `captions.ts`.

What v1 does contain, ready to use:

| File | What it is |
|---|---|
| `schema/style-dna.schema.json` | JSON Schema for StyleDNA — the generalized `SAVEO_THEME` |
| `schema/project-timeline.schema.json` | JSON Schema for ProjectTimeline — beats, scenes, captions, audio |
| `src/types.ts` | TypeScript types for both, single source of truth |
| `src/GithubListingsReel.tsx` | Composition that reads **only** `inputProps` — zero hard-coded copy, colours, timings or captions |
| `examples/saveo-obsidian.style-dna.json` | The Obsidian Tech pack, as StyleDNA |
| `examples/github-listings-reel.timeline.json` | The Github Listings reel as a ProjectTimeline (Hook → Product → Workflow → Bridge → CTA) |

## The core idea

```
StyleDNA (how it looks)  +  ProjectTimeline (what happens when)
        ↓
Remotion composition (inputProps-driven, previewable in @remotion/player)
        ↓
@remotion/lambda / @remotion/renderer  →  1080×1920 H.264 yuv420p
```

- **StyleDNA is deterministic JSON.** Same DNA + same timeline = same render.
  The Vision-LLM extractor only ever *writes* DNA; it never writes pixels.
- **ProjectTimeline is the only timeline.** Reordering a beat, editing card
  copy, swapping a number (`22` → `200+`), toggling a redaction, or
  inserting a voice line is a JSON patch — no re-edit in Premiere.
- **Captions are data, not burned-in text.** `CaptionCue[]` carries
  `startFrame` / `endFrame` per word, so highlight colour, safe zones and
  pacing come from StyleDNA.

## Beats in the example timeline

Hook (0–3s) → Product (3–9s) → Workflow (9–18s) → Bridge (18–22s) → CTA (22–27s)

- Hook: speaker frame + word-timed captions, no product UI yet.
- Product: `BrowserProductCard` — the free-listings repo, 237 sites.
- Workflow: `TerminalCommandCard` + `ChecklistProgressCard` — paste prompt,
  agent submits one site at a time.
- Bridge: `ShowcaseGridCard` — roll-up counters (237 sites, 88 directories,
  10 launch sites…), voice-patch slot.
- CTA: `CommentToDMCard` — "Comment LISTINGS" → DM unlock toast.

Numbers in the example are from the real repo
(`free-listings-for-saas`, 237 confirmed-free sites). No invented prices,
offers or reviews — same rule as the Maps demos.

## Phase 1 MVP scope (ship this first)

1. Upload raw video → faster-whisper word timestamps → beat storyboard.
2. Auto-captions + 3–5 built-in Style Packs (Obsidian Tech, Cream Editorial,
   Brutalist Terminal + 2 more) — **no reference-style cloning yet**.
3. Parameterized Remotion cards + `@remotion/player` live preview.
4. Lambda export 9:16 / 16:9 / 4:5 + ffprobe QA gate.

Phase 2 adds reference URL/MP4 → StyleDNA extractor.
Phase 3 adds zero-shot voice patching + revision chat.

## Hard requirements / risks — read before building

- **Remotion company license is required for commercial SaaS use.**
  Pass `licenseKey` at render time. Do not ship paid renders without it.
- **Voice cloning needs consent + disclosure.** Only clone the uploading
  user's own voice, from their own footage. ElevenLabs / F5-TTS / Fish
  Speech all have different consent flows — pick one and enforce it
  server-side, not in the prompt box.
- **Reference-style cloning is not style copying.** Extracting *tokens*
  (colours, fonts, pacing) from a reference is fine; lifting a creator's
  trademarked assets, logo, or footage is not. The extractor must emit
  tokens only, never copied media.
- **Gradient banding:** the `backgroundEngine` in StyleDNA exists for a
  reason — radial glow + SVG dither noise, not a flat CSS gradient.
  QA stills must check for banding, text overflow, cursor/target
  alignment, and safe-zone overlap before a render is marked complete.
- **Audio:** loudnorm to -14 LUFS, `atempo` 0.85–1.10 for the speed slider.
  Cloned inserts must go through the same mastering chain as camera audio.

## Revision loop (how chat edits work)

A revision ("slow down the bridge voice", "fix the background banding",
"align cursor click to the button") is a **JSON patch to the timeline**,
never a re-render from scratch by hand:

- slow down bridge → `scenes[].audio.tempo: 1.0 → 0.88`
- fix banding → `styleDNA.backgroundEngine.dither: 0.04 → 0.08`
- align cursor → `scenes[].props.cursor.{x,y,clickFrame}`

Preview updates instantly in `@remotion/player`; cloud render only on Export.

## Next step — one pick

1. **Refactor the real reel** — give me the GithubListingsReel repo/files
   (`components.tsx`, `captions.ts`, composition) and I port it onto this
   schema verbatim, then prove the output frames match.
2. **Build Phase 1 MVP** — scaffold the Next.js app + Remotion project
   around this engine (upload → whisper → storyboard → player → Lambda).
3. **Keep this as the spec** — no build yet; use the schemas as the contract
   for whoever builds it.
