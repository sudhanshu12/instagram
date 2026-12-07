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
//
// --plan <json>: scenes come from a Gemini plan (Slice 1) —
// { script, scenes: [{ kind: speaker|image_card, headline, subhead?,
//   imageQuery?, imageSrc? }] }. Captions come from plan.script; frames
// split evenly. The server passes --plan when the planner succeeded,
// --simple otherwise; an invalid plan file exits non-zero.
//
// Transcription — HONESTY RULE:
//   * If faster-whisper is installed, it is used and word timestamps are real.
//   * Otherwise the --script text (or the elements hook text) is spread
//     EVENLY across the timeline. Those captions are ESTIMATES, not a
//     transcript. The CLI prints a clear warning, and writes a sidecar
//     <out>.meta.json with { transcriptionSource, estimated: true }.
//     Never present estimated captions as a real transcript.
// Phase 0 does NOT do: voice cloning, multi-reference merge, cloud render.
// The raw video's audio is NOT wired into the render yet (see README).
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
function buildSimpleScenes(scriptText, durationFrames) {
  const segments = splitPromptLines(scriptText);
  const lines = segments.length ? segments : [String(scriptText || "").trim() || "Untitled reel"];
  const n = lines.length;
  const scenes = lines.map((line, i) => ({
    id: `s${i + 1}-simple`,
    beat: "custom",
    kind: "speaker",
    startFrame: Math.round((i * durationFrames) / n),
    endFrame: Math.round(((i + 1) * durationFrames) / n),
    props: { headline: line, subhead: "" },
    audio: { source: "camera", tempo: 1 },
    sfx: [{ kind: "pop", frame: Math.round((i * durationFrames) / n) }],
  }));
  scenes[scenes.length - 1].endFrame = durationFrames; // exact end
  return scenes;
}

// --plan: scenes from a Gemini plan. 1–5 scenes, speaker or image_card,
// each with a headline; image_card may carry imageSrc (a file in
// Remotion's public/, set by the server after downloading the photo).
// Frames split evenly; title = first scene's headline.
function buildPlanScenes(plan, durationFrames) {
  const n = plan.scenes.length;
  const scenes = plan.scenes.map((s, i) => ({
    id: `s${i + 1}-plan`,
    beat: "custom",
    kind: s.kind,
    startFrame: Math.round((i * durationFrames) / n),
    endFrame: Math.round(((i + 1) * durationFrames) / n),
    props: { headline: s.headline, subhead: s.subhead || "", ...(s.imageSrc ? { imageSrc: s.imageSrc } : {}) },
    audio: { source: "camera", tempo: 1 },
    sfx: [{ kind: "pop", frame: Math.round((i * durationFrames) / n) }],
  }));
  scenes[scenes.length - 1].endFrame = durationFrames; // exact end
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
        && (s.kind === "speaker" || s.kind === "image_card")
        && typeof s.headline === "string" && s.headline.trim() && s.headline.length <= 200
        && (s.subhead === undefined || typeof s.subhead === "string")
        && (s.kind !== "image_card" || typeof s.imageQuery === "string")
        && (s.imageSrc === undefined || typeof s.imageSrc === "string"));
    if (!ok) {
      console.error(`Invalid plan shape in ${planPath}: need { script (non-empty), scenes[1..5] of { kind: speaker|image_card, headline (non-empty), subhead?, imageQuery? (image_card), imageSrc? } }`);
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
  const simpleScenes = simple ? buildSimpleScenes(simpleScriptText, durationFrames) : null;
  const planScenes = plan ? buildPlanScenes(plan, durationFrames) : null;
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
