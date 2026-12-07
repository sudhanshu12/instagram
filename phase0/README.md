# Phase 0 — Internal tool (single user, local only)

Turn your Antigravity workflow into a repeatable local tool:
local raw video + elements JSON + preset style → ProjectTimeline →
Remotion preview → local MP4 render → ffprobe QA.

## What Phase 0 does

- Upload = a local file path. No server, no upload endpoint.
- Preset styles only (no reference-video StyleDNA extraction yet).
- Storyboard = fixed beats Hook → Product → Workflow → Bridge → CTA.
- Captions = faster-whisper if installed, otherwise evenly-spaced
  script estimates — always labelled `estimated: true` in the `.meta.json`
  sidecar, never faked as a real transcript.
- Preview in Remotion Studio, render locally with `npx remotion render`.
- QA gate = ffprobe checks (dimensions, fps, codec, pix_fmt, audio,
  duration). No visual still check yet.

## What Phase 0 does NOT do

- No auth, no billing, no multi-tenancy, no cloud/Lambda rendering.
- No voice cloning. No multi-reference merge.
- **No real audio yet.** The render mixes in `public/silence.mp3`
  (30s of silence) so the MP4 has an audio stream and passes QA.
  The raw video's camera audio is NOT in the render. Phase 1 wires it in.
- No reference-video ingestion. Presets only.

## Run it

Prerequisites: Node 24, FFmpeg 8.x (`ffmpeg` + `ffprobe` on PATH).
Optional: `faster-whisper` for real word timestamps
(`pip install faster-whisper`).

```bash
cd ~/workspace/reel-saas-engine/phase0
npm install

# 1. Preview the example reel in Remotion Studio
npm start
#    open http://localhost:3000 — composition "GithubListingsReel"

# 2. Build a timeline from a local raw video + elements
#    (make a test video first if you have none handy — see below)
node scripts/build-timeline.mjs \
  --video /path/to/raw.mp4 \
  --elements examples/elements.example.json \
  --style obsidian \
  --script examples/script.example.txt \
  --out out/my-reel.timeline.json
#    also writes out/my-reel.timeline.json.meta.json
#    (transcriptionSource + estimated flag — read it)

# 3. Render the example timeline (810 frames, 27s, 1080x1920)
npx remotion render GithubListingsReel out/github-listings-reel.mp4
#    Render a different timeline + preset:
#    npx remotion render GithubListingsReel out/my-reel.mp4 \
#      --props=out/my-reel-props.json
#    where my-reel-props.json is {"styleDNA": {...}, "timeline": {...}}

# 4. QA the render
node scripts/qa.mjs out/github-listings-reel.mp4 \
  --timeline examples/github-listings-reel.timeline.json
```

## Interface (local web UI)

Same tool, no CLI needed. Local only — binds `127.0.0.1:3001`, no auth,
no billing, no cloud. Node built-ins only for the server; no new
npm dependencies.

```bash
cd ~/workspace/reel-saas-engine/phase0
npm install   # once; also installs the browser on first render
node interface/server.mjs   # or: npm run interface
# open http://localhost:3001
```

Three input boxes, then Build / Render / Result: (1) raw video upload
(drag/drop, shows name/size/duration) + elements form, optional and
collapsed by default — pre-filled with the free-listings example,
stat pills / checklist rows add/remove, (2) style reference — upload
a reference video or paste a video URL (file wins if both; a URL is
stored only, never downloaded), or pick one of the 3 preset cards
with swatches + font names, DNA tokens shown, (3) prompt box — free
text, saved with the timeline. Style extraction from a reference is
Phase 2: today the reference is saved with the job and the render
uses the preset. The prompt is notes for now; the revision chat that
acts on it is Phase 3. Then (4) Build timeline — beats list, frame
ranges, caption count, and the estimated-transcript warning when
faster-whisper is absent, (5) Render — live log tail while the
background job runs, (6) Result — QA PASS/FAIL table + Download MP4.

APIs (all local): `GET /api/health`, `GET /api/presets`,
`POST /api/build` (multipart: `video` file + `elements` JSON string +
`script` text + `style` preset), `POST /api/render` (`{timelineId, style}`),
`GET /api/render/:jobId`, `GET /out/<file>` (MP4 / timeline download,
path-traversal blocked). Uploads go to `phase0/uploads/`, renders to
`phase0/out/` — both gitignored.

Live preview is separate from the interface: run `npm start` in
phase0/ and open Remotion Studio at http://localhost:3000.

## silence.mp3 — generated locally, gitignored

`public/silence.mp3` (30s silence, 48 kHz stereo) is the Phase 0 audio
placeholder and is NOT committed (see `../.gitignore`: `*.mp3`).
The local file is kept; to recreate it from scratch:

```bash
ffmpeg -y -f lavfi -i anullsrc=r=48000:cl=stereo -t 30 \
  -c:a libmp3lame -q:a 4 public/silence.mp3
```

Test video (if you have no raw footage handy):

```bash
ffmpeg -y -f lavfi -i testsrc=size=1080x1920:rate=30:duration=30 \
  -f lavfi -i sine=frequency=440:duration=30 \
  -shortest -c:v libx264 -pix_fmt yuv420p -c:a aac /tmp/raw-test.mp4
```

## Files

| Path | What it is |
|---|---|
| `package.json`, `remotion.config.ts`, `tsconfig.json` | Remotion project scaffold |
| `src/index.ts`, `src/Root.tsx` | Registers `GithubListingsReel` (1080×1920, 30fps, duration from timeline) |
| `src/types.ts` | Copy of `../src/types.ts` (original untouched) |
| `src/GithubListingsReel.tsx` | Copy of `../src/GithubListingsReel.tsx` + silent-audio placeholder (see header) |
| `presets/obsidian.json` | Copy of `../examples/saveo-obsidian.style-dna.json` |
| `presets/cream-editorial.json` | Light serif editorial preset |
| `presets/brutalist-terminal.json` | Black/green monospace preset, square corners |
| `scripts/build-timeline.mjs` | ffprobe + elements → ProjectTimeline (+ `.meta.json`) |
| `scripts/qa.mjs` | ffprobe QA gate, exit 1 on fail |
| `examples/elements.example.json` | Elements format doc-by-example (real numbers: 237 sites, 88 directories, 10 launch sites, 51 marketplaces, 65 citations) |
| `examples/script.example.txt` | Script used when faster-whisper is absent |
| `examples/github-listings-reel.timeline.json` | Copy of the example timeline |
| `interface/server.mjs` | Local web UI server (Node built-ins only, port 3001) |
| `interface/public/` | `index.html` + `app.js` + `styles.css` — vanilla JS, no build step |
| `public/silence.mp3` | 30s silence — Phase 0 audio placeholder (gitignored, recreate with ffmpeg — see Interface section) |
| `out/` | Renders + generated timelines (gitignored in a real repo) |
| `uploads/` | Videos uploaded via the interface (gitignored) |

## Elements JSON format

```json
{
  "hook":      { "headline": "…", "subhead": "…" },
  "product":   { "url": "…", "title": "…",
                 "statPills": [{ "label": "free sites", "value": "237" }],
                 "ctaLabel": "github.com/…" },
  "terminal":  { "prompt": "…", "logLines": ["✓ …"] },
  "checklist": { "title": "…", "progressPct": 100,
                 "rows": [{ "label": "Directories", "done": true, "count": 88 }] },
  "showcase":  { "title": "…",
                 "stats": [{ "label": "Free sites", "value": 237 }],
                 "tags": ["…"] },
  "cta":       { "keyword": "LISTINGS", "prompt": "…",
                 "dmText": "…", "handle": "@…" }
}
```

All fields optional — missing ones render as empty strings / empty lists.
Numbers in the example are real (free-listings repo: 237 sites total).
Do not invent prices, reviews, or testimonials in elements.

## Next step → Phase 1

1. Wire raw-video audio into the render (trim per scene, loudnorm -14 LUFS)
   and drop the silence placeholder.
2. Add a tiny local web form (upload + elements + preset picker) in front
   of `build-timeline.mjs`, so this stops being CLI-only.
3. Then: auth + credits + Lambda render + single-reference StyleDNA.
   Multi-reference merge and voice patching stay Phase 2/3.
