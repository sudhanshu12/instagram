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
- **Real audio only in video_clip scenes.** The render mixes in `public/silence.mp3`
  (30s of silence) so the MP4 has an audio stream and passes QA — unless
  a voiceover was uploaded (then the voiceover plays). Since Slice 2,
  `video_clip` scenes (hook + outro) play the raw video's own sound when
  no voiceover exists; a voiceover mutes them. Camera audio is NOT in
  the middle graphics scenes. Phase 1 wires per-scene audio properly.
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

One page, three boxes, one button. (1) Upload your files — one drop
zone for a raw video, a voiceover audio file, or an image (several
allowed); each file shows as a card with a preview, name, size and a
Remove button. Generate stays disabled until there is a video or an
image. (2) Style reference — upload a reference video or paste a
video URL (file wins if both; a URL is stored only, never downloaded).
Style matching (Slice 3): when the reference is an UPLOADED video and
a Gemini key is set, the build samples 6 frames from it and asks
Gemini vision for StyleDNA tokens only — colours, fonts, caption
look, pacing — written to `out/<id>.style-dna.json` and used for the
render instead of the default style. Style only, never copy: the
reference's footage, logos, faces and music are never reused. A pasted
URL is never downloaded or analysed. Any extraction failure falls back
to the default style (Obsidian) — the build never fails because of it.
The page says "Style matched from your reference" or "Default style".
Test hook: `REEL_STYLE_SHIM=<path to a {dna, summary} JSON file>` skips
the Gemini call and validates a canned extraction instead, so the full
server path can be tested without a key.

Key-free matching (Slice 5): with no Gemini key, Slice 3 silently
fell back to the preset and the reference was ignored — the reel
never matched it. Now the build tries a ffmpeg-only fingerprint
whenever Gemini produces nothing: ffmpeg samples the same 6 frames
downscaled to 48×48 as raw RGB24 (`-pix_fmt rgb24` is required —
without it ffmpeg outputs yuv420p bytes, which are not RGB and
corrupt every measurement) and Node measures them — dominant colour
clusters for the background, the mean of strongly saturated
mid-bright pixels for the accent, the darkest/lightest near-neutral
frequent colour for the type, and shot changes (scene detection) for
the pace — then maps the measurements into a StyleDNA in the same
shape Gemini produces, validated through the same
`validateStyleDNA`. Priority is Gemini > ffmpeg > preset; a pasted
URL is still stored only and never analysed; any extraction failure
falls back to the preset and the build never fails over it. The
accent token is made visible in the same slice: the composition only
paints a caption word in the accent colour (`wordHighlight`) when
its cue has `emphasis` set, and nothing ever set it — so the accent
was dead in every render. `build-timeline.mjs` now marks every 4th
caption word as emphasis, so the reference's accent colour actually
appears in the caption band.

Bring your own key (Slice 6): the page has a "Your Gemini API key"
box under the prompt. The user pastes their key once; it is saved in
their browser (localStorage) and sent with each Generate as the
`geminiKey` form field. The server resolves the key per build —
request key first, then `GEMINI_API_KEY` env / `phase0/.env` — and
uses it for that build only: the planner and the Gemini style
extraction both take the resolved key. The key is never written to
disk, never logged, and never returned in a response; the build
response only reports its source as `aiKey: "request" | "server" |
null`. A request key is accepted when it looks like a key (20-200
chars, no spaces) — Google is the judge of whether it is valid, and
a rejected key fails the Gemini calls with 400 and the build falls
back gracefully (planner to simple, style to the ffmpeg fingerprint).
The first version wrongly required keys to start with `AIza` and
rejected the user's real key on Save; the check was loosened
2026-12-08 after the user reported it. The app runs on plain http,
so the box warns the user to use a key they can revoke.
There is no preset picker on the page; the reference video or URL is
enough for reference. (3) Prompt — free text, required; the video's words
(captions) come from it. Then the big Generate button builds the
timeline and renders, with a live log; the finished video plays on
the page with a Download button and a one-line quality check.
Not happy? Edit the prompt and hit Generate again — a new video is
made and the player updates. Earlier videos stay listed below it
for the session.

Voiceover: the first audio file is converted to 48 kHz stereo MP3
(`public/voiceover-<id>.mp3`) and plays in the render
(`timeline.audioFile`); with no audio the render uses the silence
placeholder. Image only: a 27 s 1080×1920 30 fps clip with a slow
zoom is made from the first image and used as the raw video. Extra
files beyond the first video / audio / image are saved and listed,
but not used in the render — the page says so. Scenes come from the
prompt (`--simple` in build-timeline.mjs): up to 5 prompt
lines/sentences, each one a scene, duration split evenly — with a
raw video the first is a `video_clip` hook, the last a `video_clip`
outro, and the middle is `kinetic` (Slice 7); without a video every
scene is `speaker`.
Captions are estimates from the prompt when faster-whisper is
absent, labelled as such.

Real video clips (Slice 2): the reel opens and closes on the user's
own footage. The raw video is copied to `public/raw-<id>.<ext>` and
the first scene (hook, first 20% of the timeline) and the last scene
(outro/CTA, last 15%) are `video_clip` scenes that play trims of it
full-screen (`OffthreadVideo`, `objectFit: cover` — uniform scaling
only, never stretched; a landscape clip is cropped, never squished).
Middle scenes are kinetic (Slice 7: the raw video full-bleed with
giant kinetic captions over it) or `image_card` — photos appear ONLY
in the middle graphics scenes, never in the hook/outro.
Audio rule: if a voiceover was uploaded, the clips are muted and the
voiceover is the only audio; with no voiceover, the clips play at full
volume so the raw video's own sound is heard during its scenes (Slice 4:
as an extracted MP3, not the video file — see below; the silence
placeholder still runs underneath). Image-only input has no
raw video, so no `video_clip` scene is ever emitted there. Trims are
stored as seconds (`videoStartSec`/`videoEndSec`) and normalized to
exactly fill their scene, so a clip never freezes mid-scene.

Frame extraction (Slice 4): the VPS runs AlmaLinux 9.8 with glibc
2.34, but Remotion's compositor binary needs glibc 2.35 — so any
render containing a video element (`OffthreadVideo`) dies at frame
0/1, and no `video_clip` scene could render there at all (the Dec 7
renders worked only because they had no video elements). The reel no
longer plays the raw video in the composition. At build time, each
`video_clip` scene's frames are extracted with ffmpeg into
`public/frames-<id>-<scene>/frame-%06d.jpg` (1080×1920, 30 fps, JPEG
q:v 3; `-map 0:v:0` so an MJPEG cover stream in the file is never
picked as the video stream) and, when no voiceover exists, the clip's
audio into `public/clip-audio-<id>-<scene>.mp3`. The composition
renders one `<Img>` per frame plus an `<Audio>` for the clip. A scene
whose frames fail to extract downgrades to a plain headline card —
the build never fails over it. After the render job finishes (success
or failure) that job's `frames-*` dirs and `clip-audio-*.mp3` files
are deleted from `public/`; the raw video and voiceover are kept.
Re-rendering the same timeline after cleanup would fail (frames
gone) — Generate always builds a fresh timeline. The 2-sentence
prompt gap is also fixed in this slice: `--simple` with a raw video
now always builds exactly 3 scenes (hook clip, middle, outro clip),
so the middle never replays the outro clip. (The middle was a
speaker card in Slice 4; since Slice 7 it is a kinetic scene — see
below.)

Kinetic type (Slice 7): the reference the user sent was giant
white/yellow/pink kinetic type over full-bleed outdoor footage, but
the render came out as flat grey cards — the extracted accent only
reached occasional small caption words and the highlight colour
(yellow) never appeared at all. The composition simply had no scene
that puts big type over footage, so no palette could fix it. There
is now a `kinetic` scene kind (both `types.ts`, the timeline
schema, both `GithubListingsReel.tsx`): it plays the raw video
full-bleed from the same ffmpeg-extracted frames as `video_clip`
(Slice 4 mechanism, same voiceover-mutes-clips audio rule) and
renders the caption words active in its own frame range as giant
words — 128 px, weight 800, the current word plus the previous
(`maxWordsPerLine` − 1) words of the same scene, one line, centred
on the middle, inside the DNA safe zone, with a soft text shadow
for readability over video. No card, no headline, no panel. The
current word is white, or — when it is an emphasis word — the
DNA accent and highlight alternating by emphasis order (pink,
yellow, pink, yellow...); previous words stay white. Each word
springs in from ~0.85 scale when it becomes current. The small
global caption band is suppressed during kinetic scenes so the
words are never rendered twice. The planner is told middle scenes
are `kinetic` (full-bleed raw video with giant kinetic captions)
or `image_card`; `--simple` with a raw video builds hook
`video_clip` + middle `kinetic` + outro `video_clip`, and the
`--plan` path normalizes `kinetic` trims exactly like `video_clip`
trims. Image-only builds still have no video, so their middle
stays `speaker`. A kinetic scene whose frames fail to extract
downgrades to a speaker card, like `video_clip`. Two defects found
while verifying: (1) the words ran together — each word is its own
flex item and a trailing space inside a flex item collapses, so
the word gap is an explicit `columnGap: 0.3em`; (2) a 3-word line
at 128 px can be wider than the safe zone and clipped at the frame
edges, so the caption row wraps (`flexWrap: wrap`, centred) and
long lines stack onto two lines. Also fixed in this slice, in the
plan-path trim normalization: a 1-ulp floating-point difference
made `end - start < sceneLenSec` true right after `end` had been
set to `start + sceneLenSec`, which misfired the short-trim branch
and inverted the trim (a 5.4→20 trim for a 6.73 s scene came out
23.347→12.133); the comparisons now use a 1e-6 epsilon.
Verified 2026-12-08 locally with the user's real raw + reference
videos and the extracted DNA shimmed in (`REEL_STYLE_SHIM`): Test A
build has a kinetic middle (527 frames + clip audio), render QA
7/7; a 1 fps frame sweep of the middle shows pink in 18/18 frames
and yellow in 16/18 (the old output had yellow in 0 middle frames);
frames viewed at full resolution show giant words over the video
with pink/yellow emphasis words and wrapped lines that fit. Test B
(image-only) stays all-speaker, QA 7/7. Test C (`--simple` CLI)
builds exactly video_clip / kinetic / video_clip.

Cut rhythm + punch-in zooms (Slice 8): the kinetic scene matched
the reference's look but not its editing — the reference cuts fast
between shots while the reel played one continuous take. The server
now watches the uploaded reference's cuts with key-free ffmpeg
scene detection (`select='gt(scene,0.35)',showinfo`, timestamps
from `pts_time:`) in `extractEditRhythm`: cut timestamps become
fractions of the reference duration, capped at 12 cuts, segments
shorter than ~0.8 s merged into their neighbour. The result is
stored as `timeline.editRhythm` (`{ cutFractions, cutCount,
avgShotSeconds }`) and rides along in the style-dna sidecar when
one is written. At frame-extraction time, a kinetic scene with a
rhythm is extracted in one segment per cut (`extractRhythmSegments`):
each segment is its own ffmpeg call, padded with copies of its last
frame if it came up short, then moved into the same `frameDir` with
continuous numbering; `p.cutFrames` records the scene-local frame
index where each segment starts. The audio stays the whole trim —
the speaker's words continue across the visual cuts. Any segment
failure falls back to one continuous extraction; a failed scene
still downgrades to a speaker card. The composition
(`KineticVideo`) adds a punch-in zoom keyed to `cutFrames`: within
a segment the video scale ramps 1.0 → 1.15 over the first ~10
frames, holds, and snaps back to 1.0 at the next cut — the cut
masks the reset, exactly how a punch-in edit works. The zoom
applies to the video `<Img>` only, never the captions. No
`cutFrames` (or `[0]` only) means no zoom at all: Slice 7
behaviour, unchanged. URL-only or no reference means no rhythm
(a pasted URL is still stored only, never analysed), and a
single-shot reference measures zero cuts, so both stay continuous.
Verified 2026-12-08 locally with the user's real raw (30 s trim) +
reference videos and the extracted DNA shimmed in
(`REEL_STYLE_SHIM`). First, the reference itself measures 2 cuts
(11.61 s, 20.25 s), not the fast-cut rhythm assumed — its pace
comes from the kinetic text and a whip-pan, so avgShotSeconds is
11.89; the transfer still works (3 segments, 2 zoom resets). Test A
build: `editRhythm` {cutFractions [0.3256, 0.5679], cutCount 2,
avgShotSeconds 11.89} on the timeline and in the style-dna sidecar;
kinetic scene carries `cutFrames` [0, 172, 300] (527 frames);
render QA 7/7. Frame-difference analysis across the middle scene:
the diff spikes to 27.46 at the first cut boundary and 28.60 at
the second (baseline median 2.23), holds ~7 during the 10-frame
zoom ramp after each cut, then returns to baseline — the two cuts
are the 2nd and 3rd largest diffs in the middle; the largest
(66.97) is the kinetic→outro scene change, and a 24.66 spike is a
giant caption word popping in. Pink in 18/18 middle frames,
yellow in 18/18 (Slice 7 holds). Test B (7.1 s one-shot
reference): 0 cuts, avgShotSeconds 7.1, kinetic continuous with
no `cutFrames`, render QA 7/7. Test C (image-only): single
speaker scene, no kinetic, no crash, render QA 7/7.

All-kinetic middles + caption safe zone (Slice 9): the live build
gr7t came back mixed — a kinetic scene, then a flat speaker card
("Vibrant Red Accents") that hid the raw video — because the Gemini
planner chose a speaker middle and nothing stopped it; a prompt
tweak alone was not enough. When a raw video exists, EVERY middle
scene is now kinetic, enforced as a hard constraint in two layers:
`validatePlan` in `interface/server.mjs` converts any speaker /
image_card middle to kinetic (trims from the even split of the raw
video; the planner prompt was tightened the same way, and the
image_card/speaker guidance is now image-only only), and
`buildPlanScenes` in `scripts/build-timeline.mjs` converts again as
defense in depth (trim from the scene's own frame range mapped onto
the raw video, then normalized to exactly the scene length), so the
CLI `--plan` path is covered too. Hook and outro stay video_clip.
Image-only builds keep speaker/image_card middles unchanged — the
conversion is keyed on a real uploaded video (`--video-file` is only
passed then; the image-only zoompan stand-in never sets it).
The small global caption band (`WordTimedCaptions`, both composition
files) now always anchors to the DNA safe zone, never the frame
edge: position "top" → top at safeZone.top; "bottom" → bottom at
safeZone.bottom; "middle" (or anything else) → the bottom safe zone
as the safe default, so small captions never cover the speaker's
face and never clip — the centred position is reserved for the giant
kinetic words. Before this, "middle" set neither top nor bottom, so
the band sat at the top edge. Falls back to {top: 80, bottom: 140,
left: 48, right: 48} when the DNA carries no safeZone. The kinetic
scene's giant centred words are untouched. Note: pixel measurement
of the live gr7t video showed its "top"-position captions already
starting at y≈89–100 (inside the 80 px safe zone) — the half-cut
look in the chat preview was a thumbnail crop, not the render; the
genuine defect was the unanchored "middle" case. Verified
2026-12-08 locally: `validatePlan` unit tests 9/9 (gr7t-like plan →
video_clip/kinetic/kinetic/video_clip with trims 7.5–15 / 15–22.5;
image_card middle → kinetic with imageQuery dropped; image-only
plan keeps speakers; non-clip hook still rejected); CLI `--plan`
with a stub [video_clip, speaker, speaker, video_clip] plan →
video_clip 0–203 / kinetic 203–405 (trim 7.539–14.272) / kinetic
405–608 (trim 15.04–21.807) / video_clip 608–810; render of that
converted plan QA 7/7 (1080×1920, 30 fps, h264, yuv420p, AAC
48 kHz, 27.01 s) — middle frames show giant words over video (mean
RGB ≈142, not the flat-card ≈250), hook caption first text row y=91
(≥80 safe zone); image-only build with a "middle"-position DNA →
2 speaker scenes kept, render QA 7/7, caption words at rows
1727–1767 (bottom safe zone, edge 1780), no text in the top band.
`--simple` with a raw video still builds exactly video_clip /
kinetic / video_clip.

Colour range (Slice 4.1): the extracted JPEG frames are full-range,
so a render can still come out `yuvj420p` even with
`--pixel-format=yuv420p` (local renders come out `yuv420p`, so this
only bites on the VPS — the first VPS Slice 4 render failed QA 6/7
on this one check). After a successful render and before the QA
gate, the server probes the MP4's `pix_fmt` with ffprobe: if it is
already `yuv420p` the step is skipped; otherwise ffmpeg re-encodes
it to limited-range `yuv420p` (`scale=in_range=pc:out_range=tv,
format=yuv420p`, audio copied untouched) into a temp file and swaps
it in atomically. Any probe/convert failure just logs a warning and
keeps the original file — the job never fails over this step.

AI planner (Slice 1): when a Gemini key is set (`GEMINI_API_KEY`
env var or `phase0/.env` — gitignored, never logged or returned),
Generate asks Gemini 3.5 Flash Lite to plan the video from the prompt
(scenes, script, photo searches) and the build uses `--plan` instead
of `--simple`. The planner is told the reel must open and close on
the user's real footage: with a raw video, the first and last planned
scenes are `video_clip` (hook trim from 0, outro trim ending at the
full video length); without one, only `speaker`/`image_card` are
allowed. For each planned `image_card` scene a real stock photo
is fetched from Openverse (Creative Commons, no key; Pexels is the
later swap and needs a Pexels API key) and saved to
`public/image-<id>-<n>.jpg`; a photo that fails to download
downgrades that scene to a plain headline card. The page says
"Planned by AI" or "AI unavailable — used the simple plan". Any
planner or image failure falls back silently — the build never fails
because of the AI. Renders force `--pixel-format=yuv420p` (the VPS
render came out `yuvj420p` and failed QA 6/7 on that one check).

APIs (all local): `GET /api/health`, `GET /api/presets`,
`POST /api/build` (multipart: `assets` files (video/audio/image, several)
+ `reference` video file + `referenceUrl` + `prompt` (required) +
`style` preset), `POST /api/render` (`{timelineId, style}`),
`GET /api/render/:jobId`, `GET /out/<file>` (MP4 / timeline download,
path-traversal blocked). Uploads go to `phase0/uploads/`, renders to
`phase0/out/` — both gitignored. Voiceovers land in `phase0/public/`
as `voiceover-<id>.mp3` (gitignored).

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
