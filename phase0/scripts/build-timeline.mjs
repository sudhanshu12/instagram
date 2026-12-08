#!/usr/bin/env node
// phase0/scripts/build-timeline.mjs
// Build a ProjectTimeline from a local raw video + elements JSON + preset.
//   node scripts/build-timeline.mjs --video <mp4> --elements <json>
//     --style <preset name|path> [--script <txt>] --out <timeline.json>
//
// --simple: build the scenes from the script text (the prompt) instead
// of the fixed 6 example scenes — up to 5 prompt lines/sentences, each
// one "speaker" scene, duration split evenly. Used by the new simple UI;
// the CLI and the old examples still use the fixed path.
// With --video-file <name> (a file in Remotion's public/, passed by the
// server when a raw video was uploaded), the FIRST scene is a video_clip
// hook (first 20% of the timeline) and the LAST scene a video_clip outro
// (last 15%), middle scenes are kinetic (Slice 7: the raw video
// full-bleed with giant kinetic captions over it). No raw video → all
// speaker.
//
// --plan <json>: scenes come from a Gemini plan (Slice 1) —
// { script, scenes: [{ kind: speaker|image_card|video_clip|kinetic, headline,
//   subhead?, imageQuery?, imageSrc?, videoStartSec?, videoEndSec? }] }.
// video_clip AND kinetic scenes play trims of the raw video (hook =
// first scene, outro = last scene, kinetic = middle); their trims are
// normalized to exactly fill their scene so the clip never freezes
// mid-scene. Slice 9: when a raw video is available, EVERY middle
// scene is kinetic — a speaker/image_card middle is converted (trim
// from its own frame range mapped onto the raw video); image-only
// builds keep speaker/image_card middles. Captions come from
// plan.script; frames split evenly. The server passes --plan when the
// planner succeeded, --simple otherwise; an invalid plan file exits
// non-zero.
//
// Transcription — HONESTY RULE:
//   * If faster-whisper is installed, it is used and word timestamps are real.
//   * Otherwise the --script text (or the elements hook text) is spread
//     EVENLY across the timeline. Those captions are ESTIMATES, not a
//     transcript. The CLI prints a clear warning, and writes a sidecar
//     <out>.meta.json with { transcriptionSource, estimated: true }.
//     Never present estimated captions as a real transcript.
// Phase 0 does NOT do: voice cloning, multi-reference merge, cloud render.
// Slice 2 — video_clip scenes DO play the raw video's own audio, but only
// when no voiceover was uploaded (a voiceover mutes the clips; the
// composition's <Audio> track is the only audio then).
import { execFileSync, execSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PRESETS = {
  obsidian: join(HERE, "..", "presets", "obsidian.json"),
  "cream-editorial": join(HERE, "..", "presets", "cream-editorial.json"),
  "brutalist-terminal": join(HERE, "..", "presets", "brutalist-terminal.json"),
};

function arg(name, required = false) {
  const i = process.argv.indexOf(name);
  if (i === -1 || !process.argv[i + 1]) {
    if (required) { console.error(`Missing required arg: ${name} <value>`); process.exit(2); }
    return null;
  }
  return process.argv[i + 1];
}
function ffprobe(file) {
  const out = execFileSync("ffprobe", ["-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", file], { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 });
  return JSON.parse(out);
}
function parseFps(rate) {
  const [n, d] = String(rate || "30/1").split("/").map(Number);
  return d ? n / d : 30;
}
function commandExists(cmd) {
  try { execSync(`command -v ${cmd}`, { stdio: "ignore" }); return true; } catch { return false; }
}

// --simple: build the scenes from the prompt text instead of the fixed
// 6 example scenes. Split the prompt into lines, then sentences; up to
// 5 non-empty lines/sentences each become one "speaker" scene, evenly
// splitting the duration. Title = first line. Captions still come from
// the script-estimate path (script = prompt). The non-simple path below
// is unchanged.
function splitPromptLines(scriptText) {
  const segments = [];
  for (const line of String(scriptText || "").split("\n")) {
    for (const part of line.split(/(?<=[.!?])\s+/)) {
      const s = part.trim();
      if (s) segments.push(s);
      if (segments.length >= 5) return segments;
    }
  }
  return segments;
}
function buildSimpleScenes(scriptText, durationFrames, video) {
  const segments = splitPromptLines(scriptText);
  const lines = segments.length ? segments : [String(scriptText || "").trim() || "Untitled reel"];
  const n = lines.length;
  const speakerScene = (line, id, startFrame, endFrame) => ({
    id,
    beat: "custom",
    kind: "speaker",
    startFrame,
    endFrame,
    props: { headline: line, subhead: "" },
    audio: { source: "camera", tempo: 1 },
    sfx: [{ kind: "pop", frame: startFrame }],
  });
  if (!video) {
    // No raw video: today's behaviour, unchanged — all speaker scenes.
    const scenes = lines.map((line, i) => speakerScene(line, `s${i + 1}-simple`,
      Math.round((i * durationFrames) / n), Math.round(((i + 1) * durationFrames) / n)));
    scenes[scenes.length - 1].endFrame = durationFrames; // exact end
    return scenes;
  }
  // With a raw video: FIRST scene = hook video_clip (first 20% of the
  // timeline, trim 0 → 20% of the video), LAST scene = outro video_clip
  // (last 15%, trim 85% → 100%), middle = kinetic scenes from the
  // prompt lines (Slice 7: raw video full-bleed with giant kinetic
  // captions, not speaker cards). With 3+ lines the middle is
  // lines[1..-2]; with 1–2 lines the middle is a single kinetic scene
  // carrying the first line, so the timeline is always exactly 3 scenes
  // — Slice 4 fix: with only hook + outro the middle of the timeline
  // fell back to the last scene and replayed the outro clip. Each
  // middle scene's trim is the matching slice of the raw video between
  // the hook trim (0 → 20%) and the outro trim (85% → 100%), mapped
  // from its own frame range so the trim is exactly as long as its
  // scene and the frames never freeze.
  const targetSec = durationFrames / 30;
  const hookEnd = Math.round(durationFrames * 0.20);
  const outroStart = Math.round(durationFrames * 0.85);
  const clipScene = (id, beat, startFrame, endFrame, startSec, endSec, headline) => ({
    id,
    beat,
    kind: "video_clip",
    startFrame,
    endFrame,
    props: { headline, subhead: "", videoSrc: video.file, videoStartSec: +startSec.toFixed(3), videoEndSec: +endSec.toFixed(3) },
    audio: { source: "camera", tempo: 1 },
    sfx: [{ kind: "whoosh", frame: startFrame }],
  });
  const kineticScene = (line, id, startFrame, endFrame) => ({
    id,
    beat: "custom",
    kind: "kinetic",
    startFrame,
    endFrame,
    props: {
      headline: line,
      subhead: "",
      videoSrc: video.file,
      videoStartSec: +(0.20 * targetSec + ((startFrame - hookEnd) / 30)).toFixed(3),
      videoEndSec: +(0.20 * targetSec + ((endFrame - hookEnd) / 30)).toFixed(3),
    },
    audio: { source: "camera", tempo: 1 },
    sfx: [{ kind: "whoosh", frame: startFrame }],
  });
  const middle = lines.length >= 3 ? lines.slice(1, -1) : [lines[0]];
  const scenes = [clipScene("s1-hook-clip", "hook", 0, hookEnd, 0, 0.20 * targetSec, lines[0])];
  const m = middle.length;
  middle.forEach((line, i) => {
    scenes.push(kineticScene(line, `s${scenes.length + 1}-simple`,
      Math.round(hookEnd + ((outroStart - hookEnd) * i) / m),
      Math.round(hookEnd + ((outroStart - hookEnd) * (i + 1)) / m)));
  });
  scenes.push(clipScene(`s${scenes.length + 1}-outro-clip`, "cta", outroStart, durationFrames, 0.85 * targetSec, targetSec, lines[lines.length - 1]));
  return scenes;
}

// --plan: scenes from a Gemini plan. 1–5 scenes, speaker, image_card or
// video_clip, each with a headline; image_card may carry imageSrc (a file
// in Remotion's public/, set by the server after downloading the photo);
// video_clip carries videoSrc + videoStartSec/videoEndSec (seconds into
// the raw video, set by the server from the public/ copy). Frames split
// evenly; title = first scene's headline.
// A video_clip trim is normalized to exactly fill its scene: clamped
// into [0, video duration], then forced to the scene length (extend or
// shift as needed). A trim shorter than its scene would freeze the clip
// at endAt mid-scene; a longer one would be cut off by the scene change.
function buildPlanScenes(plan, durationFrames, video) {
  const n = plan.scenes.length;
  const durationSec = video?.durationSec ?? durationFrames / 30;
  const scenes = plan.scenes.map((s, i) => {
    const startFrame = Math.round((i * durationFrames) / n);
    const endFrame = i === n - 1 ? durationFrames : Math.round(((i + 1) * durationFrames) / n);
    // Slice 9 — hard constraint (defense in depth; the server's
    // validatePlan converts too): when a raw video is available
    // (videoOpt set), EVERY middle scene is kinetic. A speaker or
    // image_card middle becomes kinetic with a trim from its own frame
    // range mapped onto the raw video (the normalization below then
    // forces it to exactly the scene length). Image-only builds keep
    // speaker/image_card middles unchanged.
    let kind = s.kind;
    if (video && i > 0 && i < n - 1 && (kind === "speaker" || kind === "image_card")) {
      console.warn(`[build-timeline] Slice 9: middle scene ${i + 1} was ${s.kind}, converted to kinetic (raw video exists — no flat cards).`);
      kind = "kinetic";
    }
    const props = { headline: s.headline, subhead: s.subhead || "" };
    if (kind === "image_card" && s.imageSrc) props.imageSrc = s.imageSrc;
    if (kind === "video_clip" || kind === "kinetic") {
      const sceneLenSec = (endFrame - startFrame) / 30;
      // Converted middles carry no trims: map the scene's own frame
      // range onto the raw video proportionally.
      const fallbackStart = (startFrame / durationFrames) * durationSec;
      const fallbackEnd = (endFrame / durationFrames) * durationSec;
      let start = Math.min(Math.max(s.videoStartSec ?? fallbackStart, 0), durationSec);
      let end = Math.min(Math.max(s.videoEndSec ?? fallbackEnd, start + 0.1), durationSec);
      // Normalize the trim to exactly the scene length. The comparisons
      // need an epsilon: after `end = start + sceneLenSec`, floating
      // point can leave `end - start` one ulp UNDER sceneLenSec, which
      // used to misfire the short-trim branch below and invert the trim
      // (start > end — the scene then played the wrong footage). Caught
      // by the Slice 7 plan-path test (trim 5.4→20 for a 6.73s scene
      // came out 23.347→12.133).
      const EPS = 1e-6;
      if (end - start > sceneLenSec + EPS) end = start + sceneLenSec;
      if (end - start < sceneLenSec - EPS) {
        end = Math.min(start + sceneLenSec, durationSec);
        if (end - start < sceneLenSec - EPS) start = Math.max(0, durationSec - sceneLenSec);
      }
      props.videoSrc = s.videoSrc || video?.file || "";
      props.videoStartSec = +start.toFixed(3);
      props.videoEndSec = +end.toFixed(3);
    }
    return {
      id: `s${i + 1}-plan`,
      beat: "custom",
      kind,
      startFrame,
      endFrame,
      props,
      audio: { source: "camera", tempo: 1 },
      sfx: [{ kind: "pop", frame: startFrame }],
    };
  });
  return scenes;
}

// faster-whisper / whisper write one .json per input; scan tmp dir for a
// .json containing segments[].words[] and flatten the words.
function parseWhisperDir(dir) {
  const words = [];
  let files = [];
  try { files = readdirSync(dir).filter((f) => f.endsWith(".json")); } catch { return words; }
  for (const f of files) {
    try {
      const data = JSON.parse(readFileSync(join(dir, f), "utf8"));
      for (const seg of data.segments || []) {
        for (const w of seg.words || []) words.push({ word: w.word, start: w.start, end: w.end });
        // whisper (non-faster) has no per-word timestamps; skip those files
      }
    } catch { /* ignore unparseable json */ }
  }
  return words;
}

function tryWhisper(video, tmpDir) {
  const bin = commandExists("faster-whisper") ? "faster-whisper" : commandExists("whisper") ? "whisper" : null;
  if (!bin) return [];
  try {
    execFileSync(bin, [video, "--model", "tiny", "--word_timestamps", "True", "--output_format", "json", "--output_dir", tmpDir, "--language", "en"], { stdio: "pipe", timeout: 10 * 60 * 1000 });
  } catch (e) {
    console.warn(`[build-timeline] ${bin} failed (${String(e.message).split("\n")[0]}); falling back to script estimate.`);
    return [];
  }
  return parseWhisperDir(tmpDir);
}

function main() {
  const video = arg("--video", true);
  const elementsPath = arg("--elements", true);
  const style = arg("--style", true);
  const scriptPath = arg("--script");
  const planPath = arg("--plan");
  const videoFile = arg("--video-file"); // public/ filename of the raw video copy (server sets it); unset = image-only input
  const out = arg("--out", true);
  if (!existsSync(video)) { console.error(`Video not found: ${video}`); process.exit(2); }
  if (!existsSync(elementsPath)) { console.error(`Elements not found: ${elementsPath}`); process.exit(2); }

  const probe = ffprobe(video);
  const vStream = probe.streams.find((s) => s.codec_type === "video") || {};
  const aStream = probe.streams.find((s) => s.codec_type === "audio");
  const videoDuration = parseFloat(probe.format.duration || vStream.duration || 0);
  if (!videoDuration || videoDuration < 5) { console.error(`Video too short / unreadable duration: ${videoDuration}s`); process.exit(2); }
  const fps = 30; // output is always 30fps in Phase 0
  const sourceFps = parseFps(vStream.r_frame_rate);

  const elements = JSON.parse(readFileSync(elementsPath, "utf8"));
  const presetPath = PRESETS[style] || resolve(style);
  if (!existsSync(presetPath)) { console.error(`Style preset not found: ${style} (looked at ${presetPath})`); process.exit(2); }
  const styleDNA = JSON.parse(readFileSync(presetPath, "utf8"));

  // --plan: validate the Gemini plan strictly; a bad plan is a hard error
  // here (the server falls back to --simple before ever calling this).
  let plan = null;
  if (planPath) {
    if (!existsSync(planPath)) { console.error(`Plan not found: ${planPath}`); process.exit(2); }
    try { plan = JSON.parse(readFileSync(planPath, "utf8")); } catch (e) {
      console.error(`Invalid plan JSON: ${planPath}: ${e.message}`); process.exit(2);
    }
    const ok = plan && typeof plan === "object"
      && typeof plan.script === "string" && plan.script.trim()
      && Array.isArray(plan.scenes) && plan.scenes.length >= 1 && plan.scenes.length <= 5
      && plan.scenes.every((s) => s && typeof s === "object"
        && (s.kind === "speaker" || s.kind === "image_card" || s.kind === "video_clip" || s.kind === "kinetic")
        && typeof s.headline === "string" && s.headline.trim() && s.headline.length <= 200
        && (s.subhead === undefined || typeof s.subhead === "string")
        && (s.kind !== "image_card" || typeof s.imageQuery === "string")
        && (s.imageSrc === undefined || typeof s.imageSrc === "string")
        && ((s.kind !== "video_clip" && s.kind !== "kinetic") || (
          typeof s.videoStartSec === "number" && typeof s.videoEndSec === "number"
          && s.videoStartSec >= 0 && s.videoEndSec > s.videoStartSec && s.videoEndSec <= videoDuration))
        && (s.videoSrc === undefined || typeof s.videoSrc === "string"));
    if (!ok) {
      console.error(`Invalid plan shape in ${planPath}: need { script (non-empty), scenes[1..5] of { kind: speaker|image_card|video_clip|kinetic, headline (non-empty), subhead?, imageQuery? (image_card), imageSrc?, videoStartSec/videoEndSec (video_clip/kinetic, seconds in [0, ${videoDuration}]) } }`);
      process.exit(2);
    }
    if (plan.scenes.some((s) => s.kind === "video_clip" || s.kind === "kinetic") && !videoFile) {
      console.error(`Plan in ${planPath} has video_clip/kinetic scenes but no --video-file was passed — a video_clip/kinetic scene needs the raw video copy in public/.`);
      process.exit(2);
    }
  }

  // Timeline length: use up to 27s of the raw video, beats scaled to fit.
  const targetSec = Math.min(videoDuration, 27);
  const durationFrames = Math.round(targetSec * fps);
  const frac = { hook: 0.111, product: 0.222, workflow: 0.333, bridge: 0.148, cta: 0.186 };
  const edges = [0];
  for (const k of ["hook", "product", "workflow", "bridge", "cta"]) edges.push(Math.round(edges[edges.length - 1] + frac[k] * durationFrames));
  edges[edges.length - 1] = durationFrames; // exact end
  const [f0, f1, f2, f3, f4, f5] = edges;
  const wfMid = Math.round((f2 + f3) / 2);

  // --- Captions ------------------------------------------------------------
  let captions = [];
  let transcriptionSource = "none";
  let estimated = true;
  const tmpDir = mkdtempSync(join(tmpdir(), "reel-whisper-"));
  try {
    const whisperWords = tryWhisper(video, tmpDir);
    if (whisperWords.length) {
      captions = whisperWords.map((w) => ({
        word: String(w.word).trim(),
        startFrame: Math.max(0, Math.min(durationFrames - 1, Math.round(w.start * fps))),
        endFrame: Math.max(1, Math.min(durationFrames, Math.round(w.end * fps))),
      })).filter((c) => c.word && c.endFrame > c.startFrame);
      if (captions.length) { transcriptionSource = "faster-whisper"; estimated = false; }
    }
  } finally { try { rmSync(tmpDir, { recursive: true, force: true }); } catch {} }

  if (!captions.length) {
    const rawScript = scriptPath && existsSync(scriptPath)
      ? readFileSync(scriptPath, "utf8")
      : "";
    // --plan mode: captions come from the plan's script. Otherwise an
    // empty script file (e.g. an empty upload) falls back to hook text —
    // an empty script must not produce zero captions.
    const scriptText = plan
      ? plan.script
      : rawScript.trim()
        ? rawScript
        : [elements.hook?.headline, elements.hook?.subhead].filter(Boolean).join(" ");
    const words = scriptText.split(/\s+/).filter(Boolean);
    const per = durationFrames / Math.max(1, words.length);
    captions = words.map((word, i) => ({
      word,
      startFrame: Math.floor(i * per),
      endFrame: Math.min(durationFrames, Math.floor((i + 1) * per)),
    }));
    transcriptionSource = scriptPath ? "script-estimate" : "elements-estimate";
    estimated = true;
    console.warn(`[build-timeline] WARNING: faster-whisper not installed/usable — captions are ESTIMATED (evenly spaced script words), NOT a real transcript. estimated=true. Install faster-whisper for real word timestamps.`);
  } else {
    console.log(`[build-timeline] Transcription: faster-whisper, ${captions.length} real word cues. estimated=false.`);
  }

  // Slice 5 — make the StyleDNA accent visible: the composition renders
  // a caption word in the accent colour (wordHighlight) only when the
  // cue has emphasis set, and nothing ever set it — so the accent token
  // was dead in every render. Mark every 4th word as emphasis so the
  // reference's accent colour actually appears in the caption band.
  captions.forEach((c, i) => { if (i % 4 === 3) c.emphasis = true; });

  const hook = elements.hook || {};
  const product = elements.product || {};
  const terminal = elements.terminal || {};
  const checklist = elements.checklist || {};
  const showcase = elements.showcase || {};
  const cta = elements.cta || {};

  const simple = process.argv.includes("--simple");
  // The script text (the prompt, in simple mode) is the source of the
  // simple scenes' headlines and of the estimated captions.
  const simpleScriptText = scriptPath && existsSync(scriptPath) ? readFileSync(scriptPath, "utf8") : "";
  const videoOpt = videoFile ? { file: videoFile, durationSec: videoDuration } : null;
  const simpleScenes = simple ? buildSimpleScenes(simpleScriptText, durationFrames, videoOpt) : null;
  const planScenes = plan ? buildPlanScenes(plan, durationFrames, videoOpt) : null;
  const fixedScenes = [
      { id: "s1-hook", beat: "hook", kind: "speaker", startFrame: f0, endFrame: f1, props: { headline: hook.headline || "", subhead: hook.subhead || "" }, audio: { source: "camera", tempo: 1 }, sfx: [{ kind: "whoosh", frame: f0 }] },
      { id: "s2-product", beat: "product", kind: "browser_product_card", startFrame: f1, endFrame: f2, props: { url: product.url || "", title: product.title || "", statPills: product.statPills || [], ctaLabel: product.ctaLabel || "" }, audio: { source: "camera", tempo: 1 }, sfx: [{ kind: "pop", frame: f1 }] },
      { id: "s3-workflow", beat: "workflow", kind: "terminal_command_card", startFrame: f2, endFrame: wfMid, props: { prompt: terminal.prompt || "", logLines: terminal.logLines || [] }, audio: { source: "camera", tempo: 1 }, sfx: [{ kind: "typing", frame: f2 }] },
      { id: "s3b-checklist", beat: "workflow", kind: "checklist_progress_card", startFrame: wfMid, endFrame: f3, props: { title: checklist.title || "", rows: checklist.rows || [], progressPct: checklist.progressPct ?? 100 }, audio: { source: "camera", tempo: 1 } },
      { id: "s4-bridge", beat: "bridge", kind: "showcase_grid_card", startFrame: f3, endFrame: f4, props: { title: showcase.title || "", stats: showcase.stats || [], tags: showcase.tags || [] }, audio: { source: "camera", tempo: 1 }, sfx: [{ kind: "ding", frame: f3 }] },
      { id: "s5-cta", beat: "cta", kind: "comment_to_dm_card", startFrame: f4, endFrame: f5, props: { keyword: cta.keyword || "", prompt: cta.prompt || "", dmText: cta.dmText || "", handle: cta.handle || "" }, audio: { source: "camera", tempo: 1 }, sfx: [{ kind: "notification", frame: f4 }] },
  ];

  const timeline = {
    version: 1,
    id: `reel-${basename(video).replace(/\.[^.]+$/, "").replace(/[^a-z0-9-]/gi, "-").toLowerCase()}-${Date.now()}`,
    title: plan
      ? (plan.scenes[0].headline || "Untitled reel")
      : simple
        ? (String(simpleScriptText).split("\n").map((l) => l.trim()).find(Boolean) || "Untitled reel")
        : (product.title || hook.headline || "Untitled reel"),
    fps,
    width: 1080,
    height: 1920,
    styleDNAId: styleDNA.name,
    durationFrames,
    // The raw video this timeline was built from (ffprobe). durationSec
    // is the FULL video length; the timeline is capped at 27s. The
    // component reads this for video_clip trims; the server also copies
    // the file to public/ as timeline.videoFile.
    video: { durationSec: videoDuration, sourceFps, width: vStream.width, height: vStream.height, hasAudio: Boolean(aStream) },
    scenes: plan ? planScenes : simple ? simpleScenes : fixedScenes,
    captions,
    exports: [{ aspect: "9:16", width: 1080, height: 1920, codec: "h264", pixelFormat: "yuv420p" }],
  };

  writeFileSync(out, JSON.stringify(timeline, null, 2) + "\n");
  const meta = {
    generatedAt: new Date().toISOString(),
    planner: plan ? "gemini" : simple ? "simple" : "fixed",
    video: { path: resolve(video), durationSec: videoDuration, sourceFps, width: vStream.width, height: vStream.height, hasAudio: Boolean(aStream) },
    stylePreset: styleDNA.name,
    transcriptionSource,
    estimated,
    durationFrames,
    note: estimated
      ? "Captions are evenly-spaced estimates from the script/elements text, NOT word timestamps from the audio. Install faster-whisper for real captions."
      : "Captions are real faster-whisper word timestamps.",
  };
  writeFileSync(`${out}.meta.json`, JSON.stringify(meta, null, 2) + "\n");
  console.log(`[build-timeline] Wrote ${out} (${durationFrames} frames, ${targetSec.toFixed(1)}s, ${captions.length} caption cues, estimated=${estimated})`);
  console.log(`[build-timeline] Meta: ${out}.meta.json`);
}

main();
