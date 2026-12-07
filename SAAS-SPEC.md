# Reel SaaS — Full Product Spec
## Raw video + elements + 1 or many reference videos → same-style reel

Date: 2026-12-06
Status: Spec v1 — builds on `reel-saas-engine/` (StyleDNA + ProjectTimeline)
Current workflow it replaces: Google Antigravity (single-user, agent on your machine)

## 1. Short answer: yes, this works as a SaaS — with one translation

Antigravity is not a SaaS. It is a single-user agent IDE: you paste files,
the agent writes ad-hoc code, you fix it by hand, it renders locally.

A SaaS must do the same job with **no human in the loop, for many users
at once, deterministically, and at a known cost per render**.

So the job is not "put Antigravity on the web". It is:

> Turn the agent's ad-hoc code-writing into a **deterministic JSON pipeline**:
> `Raw video + Elements + Reference(s) → StyleDNA + ProjectTimeline → Render → QA → MP4`

If a step cannot be expressed as JSON + a fixed renderer, it cannot be a SaaS
feature yet. That is the test for every feature below.

## 2. Product definition

### Inputs (what the user gives)
1. **Raw video** — talking-head .mp4/.mov, screen recording, or both.
   Max for MVP: 10 min, 2 GB, 1080p+. Longer = split into clips first.
2. **Elements to show** — the things Antigravity currently hard-codes:
   - Text: headline, subhead, numbers/stats, bullet/checklist rows
   - Media: logo, product screenshots, website URL (we screenshot it, never
     trust a user-pasted image of a site), images
   - UI cards: browser mock, terminal command, progress checklist,
     stat grid, comment-to-DM card, CTA button
   - Script edits: reorder beats, replace a number ("22" → "200+"),
     hide/redact a URL or name, add an ending
   - Voice: use original audio, or insert a new line in the user's own voice
3. **Reference style — 1 or many videos**
   - Upload MP4/MOV (safest), or paste a Reel/YouTube/Shorts URL
   - Or pick a built-in preset (Obsidian Tech, Cream Editorial, Terminal)
   - Multiple references = the differentiator. See §5.

### Output
- Editable, beat-synced vertical video: **1080×1920, 30fps, H.264 yuv420p**
- Also 16:9 and 4:5 from the same timeline (re-layout, not re-edit)
- Live browser preview before paying for a render (Remotion Player /
  HyperFrames preview) — copy/style tweaks are instant, no re-render
- Revision chat: "slow down the bridge", "fix banding", "move cursor to
  the button" → JSON patch → preview → re-render

### Who it is for (pick one beachhead first)
1. SaaS founders / indie hackers launching on Product Hunt / X / Reels
   (your GithubListingsReel user — this is the proven case)
2. Agencies making the same style of reel for many clients
3. Course / YouTube creators repurposing long video into Shorts

Do not target all three at launch. Pick #1: they already have raw
talking-head + a reference reel they love, and they pay for speed.

## 3. User flow (SaaS UX)

```
1. Sign up → create Project
2. Upload raw video (chunked upload, progress bar, R2/S3)
3. Add elements (form + drag order, NOT a timeline)
   - paste product URL → auto-screenshot + title
   - type stats / checklist / CTA
   - upload logo / screenshots
4. Add reference(s): upload 1–3 videos, or pick a preset
   → Style DNA preview card appears (see §5)
   → user locks / tweaks tokens: colours, fonts, caption style, pacing
5. AI storyboard: transcript → beats Hook → Product → Workflow →
   Bridge → CTA. User reorders beats, edits card copy live.
6. Live preview in browser (@remotion/player). Scrub, play, edit text.
7. Export MP4 → queued cloud render → QA gate → download / share link
8. Revision chat → patch JSON → preview → re-export (charged per render)
```

Key UX rule from your Antigravity work: **the user never touches a
timeline editor**. They edit beats, cards, and text. The timeline is data.

## 4. Remotion vs HyperFrames — the pick

Both turn code into MP4. Both are agent-friendly. The choice is about
licence, maturity, and what you already have.

|  | Remotion | HyperFrames |
|---|---|---|
| What you write | React + TypeScript, `useCurrentFrame()` | Plain HTML/CSS/JS, seekable animations (GSAP etc.) |
| Made by / since | Remotion AG, since 2020 | HeyGen, March 2026 |
| Licence | Source-available. Free for individuals + companies up to 3 people, incl. commercial use. Larger companies need a Company Licence. | Apache 2.0 — free at any company size |
| Company licence cost | Creators $25/mo/seat; **Automators $0.01/render, $100/mo minimum** (10,000 renders) — this is the SaaS tier | $0 licence |
| Render cost (compute, your AWS) | ~$0.017–$0.021 per 1-min video on Lambda (Remotion's example, 2048 MB, us-east-1); S3/bandwidth/logs extra | Similar Chromium + FFmpeg cost if self-hosted; HeyGen-hosted rendering is newer |
| Cloud rendering | **@remotion/lambda — mature**, parallel Lambda, up to ~80 min Full HD | AWS Lambda + HeyGen-hosted — newer, less proven at scale |
| Live preview | @remotion/player — mature, instant inputProps scrubbing | HyperFrames preview / Studio app |
| Ecosystem | Player, Studio, templates, years of answers, agent skills | ~450 ready blocks, 7 agent skills, `/remotion-to-hyperframes` porting skill, Figma import |
| Determinism | Frame-based, deterministic by design | Deterministic only in Linux BeginFrame / Docker mode; fonts/Chrome can shift a pixel on Mac/Windows |
| Build step | Bundler required | None |

Sources: HyperFrames is "a free, open-source framework from HeyGen that
turns HTML, CSS, media and seekable animations into MP4 video" and
"Built for agents", published March 2026 under Apache 2.0, 70,000 stars
in under eight months. Remotion Automators is "$0.01 per render, $100 a
month minimum", Lambda compute "about $0.017-$0.021 for a 1-minute video".

### Recommendation

**Start with Remotion. Architect renderer-agnostic, so you can swap later.**

Why:
- You already have a Remotion reel (GithubListingsReel) and a working
  inputProps-driven template in `reel-saas-engine/`. Porting it is days,
  rebuilding it in HyperFrames is weeks.
- You are solo / ≤3 people, so Remotion is **free for you right now**,
  including commercial use. The $100/mo Automators minimum only bites
  when you are doing real volume — by then $100 is noise vs revenue.
- Lambda + Player are the most mature preview/render loop available.

When to switch (or add) HyperFrames:
- You grow past 3 people and the licence + $100/mo minimum starts to
  sting, or you want non-React users/agents editing plain HTML.
- HyperFrames' Apache 2.0 licence is the long-term cost winner at scale.

**Do not build both renderers in v1.** Build one renderer behind an
interface. The interface is the contract:

```ts
render(job: { styleDNA: StyleDNA; timeline: ProjectTimeline; aspect: "9:16"|"16:9"|"4:5" })
  → { mp4Url, durationSec, frames, qa: QAResult }
```

StyleDNA + ProjectTimeline are already renderer-agnostic in this repo.
A HyperFrames renderer is just a second implementation of that function:
it translates the same JSON into HTML + GSAP instead of React. The
`/remotion-to-hyperframes` skill exists for exactly that port.

## 5. Multiple reference videos — how this actually works

This is the hardest part. Do not "average" references. Averaging three
styles gives grey mush.

### 5.1 Per-reference extraction (run once per video)
For each reference, independently:
1. **FFmpeg / PySceneDetect:** shot boundaries, avg shot duration,
   brightness curve, audio LUFS + BPM, keyframe contact sheet (6–12 frames)
2. **Colour:** k-means on keyframes → background / surface / accent /
   text / hairline. Never copy a logo colour blindly — sample the
   background and card surfaces.
3. **Vision-LLM (structured output, JSON Schema):** reads the contact
   sheet and emits a StyleDNA — palette, fonts (closest free match, not
   the exact proprietary font), background engine, speaker framing
   (rounded card vs cutout vs split), caption style, motion profile,
   SFX vibe. It emits **tokens only, never copied media**.
4. Store as `StyleDNA` with `source: { kind: "reference_upload", referenceUrl }`.

### 5.2 Merging 2–3 DNAs into one
The user picks a **primary reference** (the look that wins on conflict).
Then, per attribute group, they pick the source:

| Attribute group | Default source | User can override to |
|---|---|---|
| Colours / background | Primary | Ref 2 / Ref 3 / manual pick |
| Typography / captions | Primary | Ref 2 / Ref 3 |
| Speaker framing | Primary | Ref 2 / Ref 3 |
| Pacing / cut length | Average of refs, clamped 1.5–4s | Slider |
| Motion / SFX vibe | Primary | Ref 2 / Ref 3 |

Rules:
- **Conflicts are shown, not hidden.** If Ref 1 is dark obsidian and
  Ref 2 is cream editorial, the DNA card shows both and forces a pick.
  No silent averaging.
- **Lock tokens.** Once the user locks a colour/font, later references
  cannot overwrite it.
- **Weights, not votes.** Primary = 1.0, others = 0.5 by default, user
  adjustable. Pacing is the only attribute that averages.
- **Preview card first.** Show the merged DNA as a rendered still
  (one hook frame + one card frame) before any full render. A bad merge
  costs a still, not a 30-second render.

### 5.3 What style cloning CANNOT do (say this in the product)
- It cannot copy a creator's exact font if it is proprietary — it finds
  the closest free/Google font.
- It cannot copy footage, logos, watermarks, or a person's face.
- It cannot guarantee "identical" — it guarantees "same tokens, same
  structure, same pacing". That is the honest promise.
- Downloading a YouTube/Instagram reel via URL may breach that
  platform's ToS. **Safest SaaS rule: upload the MP4 file.** Allow URL
  paste only if you use an official embed/download the user owns, and
  log consent. Do not build a silent YouTube downloader as a core feature.

## 6. System architecture

```
Next.js + Tailwind (web app, @remotion/player preview)
        │
        ├─ Auth (Clerk/Auth.js) + Stripe (credits) + Postgres/Prisma
        │   Tenancy: every row + every R2 key prefixed by user/org id.
        │   No cross-tenant reads, ever. Render workers get signed URLs
        │   scoped to one job only.
        │
        ├─ Queue: Trigger.dev / BullMQ (Redis)
        │   Jobs: ingest → transcribe → storyboard → style-dna →
        │   voice-patch → render → qa → deliver. Each job idempotent,
        │   retryable, with a webhook/status poll for the UI.
        │
        ├─ Media workers (Python FastAPI + FFmpeg)
        │   faster-whisper (word timestamps, fillers, silences)
        │   Demucs (denoise for voice sampling) · loudnorm -14 LUFS
        │   FFmpeg scene detection, keyframes, thumbnails, proxies
        │
        ├─ AI services (structured output only)
        │   Vision-LLM → StyleDNA · LLM → ProjectTimeline beats +
        │   CaptionCue[] · LLM → revision JSON patches (validated
        │   against the schema before they touch a render)
        │
        ├─ Voice (pick ONE in v1)
        │   ElevenLabs (easiest, best quality, per-char cost) OR
        │   F5-TTS / Fish Speech self-hosted (cheaper at scale, more ops)
        │   Consent: clone ONLY the uploader's own voice, from their
        │   own footage, with a checkbox + a spoken consent line.
        │   Never clone a voice from a reference video.
        │
        ├─ Render workers (Node + Chromium)
        │   Remotion: bundle() once, renderMedia() per job, or
        │   @remotion/lambda for burst. HyperFrames later: same
        │   interface, HTML renderer.
        │
        └─ Storage: Cloudflare R2 / S3 + CDN
            raw uploads · proxies · cloned WAVs · SFX library ·
            final MP4s (signed URLs, 7-day default retention on free)
```

### Data model (extends the existing schemas)
- `User / Org` → `Project` → `Job` (one render attempt)
- `Project { rawVideoUrl, elements[], referenceIds[], styleDNA, timeline, status }`
- `StyleDNA { version, name, palette, typography, captionStyle, speakerFraming, backgroundEngine, motionProfile, sources[] }`
  — v2 addition: `sources[]` with per-reference weight + per-group pick.
- `ProjectTimeline { version, id, fps, width, height, scenes[], captions[], voicePatches[] }`
  — scenes are beats; each scene has `kind` (speaker / browser_product_card /
  terminal_command_card / checklist_progress_card / showcase_grid_card /
  comment_to_dm_card), `props` (content only), `audio { tempo }`, `sfx[]`.
- `Render { jobId, aspect, mp4Url, durationFrames, qaResult, costCents }`

### Element types (the "elements they want to show")
Define these once as card components. Do not let the LLM invent new
card types per render — it picks from this list and fills `props`:
speaker, browser_product_card, terminal_command_card,
checklist_progress_card, showcase_grid_card, comment_to_dm_card,
stat_counter, image_card, logo_bug, caption_only.

## 7. The 5 pipelines (what Antigravity does by hand, as code)

**A. Ingest + transcribe.** Upload → ffprobe (duration, fps, codec) →
proxy 720p for preview → faster-whisper word timestamps → silence /
filler detection → transcript with speaker turns.

**B. Storyboard.** LLM maps transcript segments to beats
(Hook → Product → Workflow → Bridge → CTA), moves the strongest line
to 0:00, inserts UI cards over weak visuals, emits `CaptionCue[]`.
User reorders beats in the UI — that is just re-sorting `scenes[]`.

**C. StyleDNA extraction.** §5. Single ref = direct. Multi-ref = merge
with primary + per-group picks + lock.

**D. Voice patch + mastering.** Pick cleanest 5–8s monologue window →
denoise → clone reference → synthesize only user-edited lines →
`atempo` 0.85–1.10 slider → loudnorm -14 LUFS across camera + cloned
audio → SFX mixer (whoosh/pop/typing/click/ding placed on animation
frame triggers from `sfx[]`).

**E. Render + QA gate.** Render → ffprobe check (1080×1920, 30fps,
yuv420p, audio channels, duration parity) → Vision-LLM checks 4–6
stills (text overflow, cursor/target alignment, gradient banding,
safe-zone overlap) → pass = deliver, fail = auto-fix the JSON
(dither up, font size down, cursor move) and re-render once, then
surface to the user if it still fails. Never deliver a failed QA
render silently.

## 8. Cost per reel (realistic, verify before pricing)

Per 30-second reel, rough (Dec 2026 prices, check at launch):
- Whisper / transcription: ~$0.01–0.03
- Vision-LLM StyleDNA (3 refs × contact sheet): ~$0.05–0.15
- LLM storyboard + revision patches: ~$0.02–0.05
- Voice patch (ElevenLabs, ~30s): ~$0.05–0.15; self-hosted F5-TTS: ~$0.01
- Remotion Lambda render (30s): ~$0.01–0.02 compute + S3/bandwidth
- Storage + CDN: ~$0.01
- **Total: ~$0.15–0.40 per reel in AI + render cost**

That is why credits work: sell a reel for $2–5 of credits, keep
60–80% gross margin after AI + render, before your fixed costs.
Do not price at $0.50/reel — one bad revision loop eats it.

## 9. Pricing (suggested — pick credits, not unlimited)

Unlimited monthly plans die on render cost: one user rendering 200
reels kills the margin. Use credits:

- **Free:** 2 renders/mo, 720p, watermark, 7-day storage
- **Starter $19/mo:** 10 reels (1080×1920, no watermark)
- **Pro $49/mo:** 30 reels + multi-reference + voice patches
- **Studio $99/mo:** 80 reels + team seats + API
- Extra credits: $2/reel, or $15 for 10. Unused credits roll 1 month.

Remotion licence on top of this (if you stay on Remotion):
free while you are ≤3 people; Automators $0.01/render + $100/mo minimum
once you are a 4+ person company doing automated renders. Budget it
from day one, do not discover it at 1,000 renders/mo.

## 10. What will break / abuse / legal

- **Copyrighted reference:** user uploads someone else's reel and asks
  for "the same". Tokens are OK; copying footage/logo/face is not.
  Block re-upload of the reference video itself as B-roll.
- **Voice cloning / deepfake:** only the uploader's own voice, consent
  checkbox + consent audio, watermark voice-patched segments in metadata
  (not on screen). Refuse celebrity / third-party voices.
- **NSFW / misleading claims:** moderate transcript + elements. No
  invented prices, reviews, or testimonials in cards — same rule as
  your Maps demos.
- **Long renders / queue abuse:** cap duration (60s MVP), cap concurrent
  renders per user (2), cap uploads (2 GB), timeout jobs (15 min Lambda
  limit — a 60s reel is fine, a 10-min video is not a Lambda job).
- **Reference URL downloads:** see §5.3. Upload-first is the safe default.
- **Font licensing:** use Google Fonts / open fonts in renders. If a
  reference uses a commercial font, substitute the closest open one
  and label it in the DNA card.

## 11. Phased rollout (do not build all of this at once)

**Phase 0 — Internal tool (1–2 weeks).** Turn your Antigravity workflow
into a web form for yourself only: upload → preset style → storyboard →
Remotion preview → Lambda render. This validates the JSON pipeline
without multi-tenancy, billing, or voice.

**Phase 1 — Template + AI Cut MVP (4–6 weeks).** Public signup, 3–5
built-in Style Packs, single reference upload, auto-captions, cards,
Player preview, Lambda export, credits + Stripe. No multi-ref merge,
no voice patching yet.

**Phase 2 — Multi-reference StyleDNA (3–4 weeks).** §5 merge UI,
DNA preview card, lock/tweak tokens, per-group source picks.

**Phase 3 — Voice patching + revision chat (3–4 weeks).** Zero-shot
voice, speed slider, chat → JSON patch → re-render.

**Phase 4 — Teams + templates marketplace.** Shared Style Packs,
brand kits per org, API for agencies, template gallery.

Total to a sellable Phase 1: ~6–8 weeks solo with an agent, if you
do not rebuild the renderer twice. The biggest time sink is not the
renderer — it is upload/queue/billing/QA, the SaaS plumbing
Antigravity hides from you.

## 12. Decision log (for this project)

- Renderer v1: **Remotion** (you have the code, free ≤3 people, Lambda mature)
- Renderer interface: **agnostic** (`render({styleDNA, timeline})`), so
  HyperFrames can be added later without touching the app
- Style source of truth: **StyleDNA JSON** (never pixels, never ad-hoc code)
- Timeline source of truth: **ProjectTimeline JSON** (never a timeline editor)
- Voice v1: **ElevenLabs** (quality + speed), self-hosted F5-TTS only if
  volume justifies ops
- Reference input v1: **upload MP4 first**, URL paste second, with consent
  + ToS note
- Pricing: **credits**, not unlimited
- Beachhead: **SaaS founders / indie hackers** launching a product
