// phase0/interface/server.mjs
// Simple web UI for Reel SaaS Phase 0 ("Reel Studio"). Node built-ins only
// — no express, no new npm dependencies. Serves interface/public/ and
// proxies the Phase 0 CLI (build-timeline.mjs / remotion render / qa.mjs)
// behind HTTP APIs. One page: upload files → style reference → prompt →
// Generate (build + render) → play / download.
//   node interface/server.mjs   →  http://localhost:3001
// Local only: binds 127.0.0.1, no auth, no billing, no cloud. Do not expose.
import http from "node:http";
import { spawn, execFile } from "node:child_process";
import {
  copyFileSync,
  createReadStream,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PHASE0 = resolve(HERE, "..");
const PUBLIC = join(HERE, "public");
const REMOTION_PUBLIC = join(PHASE0, "public"); // Remotion static dir (silence.mp3 lives here) — NOT the UI's public/ above.
const PRESETS_DIR = join(PHASE0, "presets");
const OUT_DIR = join(PHASE0, "out");
const UPLOADS_DIR = join(PHASE0, "uploads");
const PORT = 3001;
const HOST = "127.0.0.1";
const MAX_BODY = 2 * 1024 * 1024 * 1024; // 2 GB — raw video uploads

// --- Gemini planner key (Slice 1) ------------------------------------------
// Key source: GEMINI_API_KEY env var, else phase0/.env (KEY=VALUE lines).
// .env is gitignored — the key must never be pushed, logged, or returned
// in a response. The planner is best-effort: any failure falls back to
// the --simple path, and the build never fails because of the planner.
function readDotEnv() {
  const out = {};
  try {
    for (const raw of readFileSync(join(PHASE0, ".env"), "utf8").split("\n")) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
      if (!m) continue;
      let v = m[2].trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      out[m[1]] = v;
    }
  } catch { /* no .env — fine, the planner just stays off */ }
  return out;
}
const DOTENV = readDotEnv();
// Slice 6 (BYOK) — key source, in priority order: the key sent with this
// build (the user pastes their own key in the app; it is saved in their
// browser and sent with each Generate), else GEMINI_API_KEY env var, else
// phase0/.env. A request key is accepted as-is when it looks like a key
// (20-200 chars, no spaces) — Google is the judge of whether it is valid,
// and a rejected key just falls back gracefully. The key is never stored
// on disk, never logged, and never returned in a response — only its
// source is reported.
function resolveGeminiKey(requestKey = null) {
  const req = typeof requestKey === "string" ? requestKey.trim() : "";
  if (/^\S{20,200}$/.test(req)) return { key: req, source: "request" };
  const serverKey = process.env.GEMINI_API_KEY || DOTENV.GEMINI_API_KEY || null;
  if (serverKey) return { key: serverKey, source: "server" };
  return { key: null, source: null };
}

// Strict validation of a Gemini plan. Returns a cleaned plan or null.
// hasVideo: a raw video was uploaded, so video_clip scenes are allowed
// — and required first + last (the reel opens and closes on the user's
// real footage). Without a raw video they are rejected.
function validatePlan(obj, durationSec, hasVideo) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;
  if (typeof obj.script !== "string" || !obj.script.trim() || obj.script.length > 5000) return null;
  if (!Array.isArray(obj.scenes) || obj.scenes.length < 1 || obj.scenes.length > 5) return null;
  const scenes = [];
  const n = obj.scenes.length;
  for (let i = 0; i < n; i++) {
    const s = obj.scenes[i];
    if (!s || typeof s !== "object") return null;
    if (s.kind !== "speaker" && s.kind !== "image_card" && s.kind !== "video_clip" && s.kind !== "kinetic") return null;
    // Slice 9 — hard constraint: when a raw video exists, EVERY middle
    // scene is kinetic. A prompt tweak is not enough — Gemini still
    // returned speaker middles (live build gr7t: a kinetic scene then
    // a flat speaker card that hid the video). A speaker/image_card
    // middle is converted here, with trims from the even split
    // (build-timeline normalizes them to exactly the scene length).
    // Image-only builds keep speaker/image_card middles unchanged.
    let kind = s.kind;
    const isMiddle = i > 0 && i < n - 1;
    if (hasVideo && isMiddle && (kind === "speaker" || kind === "image_card")) kind = "kinetic";
    if ((kind === "video_clip" || kind === "kinetic") && !hasVideo) return null;
    if (typeof s.headline !== "string" || !s.headline.trim() || s.headline.length > 200) return null;
    const scene = { kind, headline: s.headline.trim() };
    if (typeof s.subhead === "string" && s.subhead.trim()) scene.subhead = s.subhead.trim().slice(0, 200);
    if (kind === "image_card") {
      if (typeof s.imageQuery !== "string" || !s.imageQuery.trim()) return null;
      scene.imageQuery = s.imageQuery.trim().slice(0, 80);
    }
    if (kind === "video_clip" || kind === "kinetic") {
      // Converted middles may not carry trims: fall back to the even
      // split of the raw video (build-timeline normalizes to exactly
      // the scene length, so an approximate trim is fine).
      const start = typeof s.videoStartSec === "number" ? s.videoStartSec : (i * durationSec) / n;
      const end = typeof s.videoEndSec === "number" ? s.videoEndSec : ((i + 1) * durationSec) / n;
      if (!(start >= 0 && end > start && end <= durationSec)) return null;
      scene.videoStartSec = start;
      scene.videoEndSec = end;
    }
    scenes.push(scene);
  }
  if (hasVideo && (scenes[0].kind !== "video_clip" || scenes[scenes.length - 1].kind !== "video_clip")) return null;
  return { script: obj.script.trim(), scenes };
}

// Ask Gemini 2.5 Flash to plan the video from the prompt. Returns a
// validated plan or null on ANY failure (no key, network, non-200, bad
// JSON, bad shape) — the caller falls back to --simple. Never throws,
// never logs the key.
async function planWithGemini(prompt, durationSec, hasVideo, styleNote = null, key = null) {
  if (!key) return null;
  const instruction = [
    "You plan short vertical videos (9:16). Return STRICT JSON only, no markdown, no explanation.",
    "Shape: { \"script\": \"full caption text, plain sentences\", \"scenes\": [ { \"kind\": \"speaker\" | \"image_card\" | \"video_clip\" | \"kinetic\", \"headline\": \"short line, max 8 words\", \"subhead\": \"optional short line\", \"imageQuery\": \"2-5 word photo search, only for image_card\", \"videoStartSec\": number, \"videoEndSec\": number } ] }",
    `The video is ${durationSec.toFixed(1)} seconds long; plan 1-5 scenes that split the time evenly.`,
    hasVideo
      ? `The user uploaded their own raw video, and the reel MUST open and close on their real footage: the FIRST scene is kind video_clip (a trim from the start of the raw video, 0 to about 15-20% of the length) and the LAST scene is kind video_clip (a trim ending at the full video length, about the last 15%). Middle scenes are kind kinetic ONLY — never speaker, never image_card: every middle scene plays the raw video full-bleed with giant kinetic captions in the reference's colours, and a flat card that hides the video is not allowed. kinetic scenes need videoStartSec and videoEndSec in seconds, inside [0, ${durationSec.toFixed(1)}], covering the middle of the raw video between the hook and outro trims.`
      : "There is no raw video: use only speaker and image_card kinds — never video_clip or kinetic.",
    hasVideo
      ? "Middle scenes are kinetic only — do not use speaker or image_card kinds at all when a raw video is available."
      : "Use 1-3 image_card scenes when a photo would help the message; the rest speaker. imageQuery must describe a real photo (e.g. \"parent reading to child\").",
    "The script is what the video says, word for word — write it in the user's voice, matching their prompt. Headlines are the on-screen lines, short and punchy.",
    "A reference video/URL, if any, is style reference only — do not extract style, colours or fonts from it.",
    styleNote ? `Style reference summary — the reel should follow this look and rhythm: ${styleNote}` : null,
    `User prompt: ${prompt}`,
  ].filter(Boolean).join("\n");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 60000);
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        generationConfig: { responseMimeType: "application/json", temperature: 0.7 },
        contents: [{ role: "user", parts: [{ text: instruction }] }],
      }),
      signal: ctrl.signal,
    });
    if (!r.ok) { console.warn(`[planner] Gemini HTTP ${r.status} — falling back to simple plan`); return null; }
    const data = await r.json();
    const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
    if (!text.trim()) { console.warn("[planner] Gemini returned empty text — falling back to simple plan"); return null; }
    let parsed;
    try { parsed = JSON.parse(text); } catch {
      console.warn("[planner] Gemini returned non-JSON — falling back to simple plan"); return null;
    }
    const plan = validatePlan(parsed, durationSec, hasVideo);
    if (!plan) { console.warn("[planner] Gemini plan failed validation — falling back to simple plan"); return null; }
    return plan;
  } catch (e) {
    console.warn(`[planner] Gemini call failed (${e.name === "AbortError" ? "timeout" : String(e.message).split("\n")[0]}) — falling back to simple plan`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}


// --- Slice 3: style extraction from an uploaded reference video --------
// Style only, never copy: TOKENS (colours, fonts, caption look, pacing)
// are extracted from 6 sampled frames via Gemini vision; the reference's
// footage, logos, faces and music are never reused. A pasted URL is never
// downloaded or analysed. Any failure falls back to the preset — the
// build never fails because extraction failed.
// Test hook: REEL_STYLE_SHIM=<path to a {dna, summary} JSON file> skips
// the Gemini call and validates the canned response instead, so the full
// server path can be tested without a key. Off unless the env var is set.
// Gemini model for planner + style extraction. The 2.5 Flash model was
// retired for new keys (404 NOT_FOUND, 2026-12-08); 3.5-flash-lite is
// Google's recommended replacement and is verified live for both calls.
const GEMINI_MODEL = "gemini-3.5-flash-lite";
const SAFE_FONTS = new Set(["Inter", "Georgia", "Courier New", "Arial", "JetBrains Mono", "system-ui", "sans-serif", "serif", "monospace"]);
function sanitizeFont(value, fallback) {
  if (typeof value !== "string") return fallback;
  const v = value.trim();
  if (SAFE_FONTS.has(v)) return v;
  const lower = v.toLowerCase();
  if (lower.includes("mono") || lower.includes("courier") || lower.includes("jetbrains")) return "Courier New";
  if (lower.includes("serif") || lower.includes("georgia")) return "Georgia";
  return fallback;
}
const HEX6 = /^#[0-9a-fA-F]{6}$/;
function isHex(v) { return typeof v === "string" && HEX6.test(v); }
function clampNum(v, lo, hi, dflt) {
  const n = typeof v === "number" && Number.isFinite(v) ? v : dflt;
  return Math.min(hi, Math.max(lo, n));
}
function clampInt(v, lo, hi, dflt) { return Math.round(clampNum(v, lo, hi, dflt)); }

// Strict validation + sanitization of an extracted StyleDNA. Accepts
// { dna, summary } or a bare DNA object. Required groups must be present
// and structurally sound; individual values are clamped / defaulted.
// Returns { dna, summary } or null.
function validateStyleDNA(obj) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;
  const raw = obj.dna ?? obj;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const summary = typeof obj.summary === "string" && obj.summary.trim()
    ? obj.summary.trim().slice(0, 300)
    : null;
  // Palette — every required colour must be a valid #RRGGBB.
  const p = raw.palette;
  if (!p || typeof p !== "object") return null;
  for (const k of ["background", "text", "mutedText", "accent", "hairline"]) {
    if (!isHex(p[k])) return null;
  }
  if (!Array.isArray(p.accentGradient) || p.accentGradient.length < 2 || p.accentGradient.length > 3 || !p.accentGradient.every(isHex)) return null;
  // Typography — fonts must come from the safe list the renderer can use.
  const t = raw.typography;
  if (!t || typeof t !== "object") return null;
  // Caption style.
  const c = raw.captionStyle;
  if (!c || typeof c !== "object") return null;
  if (!["bottom", "middle", "top"].includes(c.position)) return null;
  if (!isHex(c.wordHighlight)) return null;
  // Speaker framing.
  const sf = raw.speakerFraming;
  if (!sf || typeof sf !== "object") return null;
  if (!["rounded_card", "cutout", "split_screen", "overlay"].includes(sf.kind)) return null;
  // Background engine.
  const be = raw.backgroundEngine;
  if (!be || typeof be !== "object") return null;
  if (!["radial_glow_dither", "grain", "torn_paper", "flat"].includes(be.kind)) return null;
  if (be.glowColor !== undefined && !isHex(be.glowColor)) return null;
  // Motion profile.
  const mp = raw.motionProfile;
  if (!mp || typeof mp !== "object") return null;
  const dna = {
    version: 1,
    name: typeof raw.name === "string" && raw.name.trim() ? raw.name.trim().slice(0, 80) : "Reference Style",
    palette: {
      background: p.background,
      surface: isHex(p.surface) ? p.surface : p.background,
      text: p.text,
      mutedText: p.mutedText,
      accent: p.accent,
      accentGradient: p.accentGradient,
      hairline: p.hairline,
      highlight: isHex(p.highlight) ? p.highlight : p.accent,
      danger: isHex(p.danger) ? p.danger : "#FF5555",
    },
    typography: {
      headlineFont: sanitizeFont(t.headlineFont, "Inter"),
      bodyFont: sanitizeFont(t.bodyFont, "Inter"),
      monoFont: sanitizeFont(t.monoFont, "Courier New"),
      headlineWeight: clampInt(t.headlineWeight, 400, 900, 800),
      bodyWeight: clampInt(t.bodyWeight, 400, 700, 500),
      letterSpacing: clampNum(t.letterSpacing, -0.1, 0.1, -0.02),
    },
    captionStyle: {
      position: c.position,
      fontSize: clampInt(c.fontSize, 24, 96, 56),
      safeZonePx: {
        top: clampInt(c.safeZonePx?.top, 0, 400, 80),
        bottom: clampInt(c.safeZonePx?.bottom, 0, 400, 140),
        left: clampInt(c.safeZonePx?.left, 0, 400, 48),
        right: clampInt(c.safeZonePx?.right, 0, 400, 48),
      },
      scrim: typeof c.scrim === "boolean" ? c.scrim : true,
      wordHighlight: c.wordHighlight,
      maxWordsPerLine: clampInt(c.maxWordsPerLine, 1, 6, 3),
    },
    speakerFraming: {
      kind: sf.kind,
      borderRadius: clampInt(sf.borderRadius, 0, 64, 28),
      borderWidth: clampInt(sf.borderWidth, 0, 4, 1),
      rimLight: typeof sf.rimLight === "boolean" ? sf.rimLight : true,
    },
    backgroundEngine: {
      kind: be.kind,
      glowColor: isHex(be.glowColor) ? be.glowColor : p.accent,
      glowOpacity: clampNum(be.glowOpacity, 0, 1, 0.55),
      dither: clampNum(be.dither, 0, 0.2, 0.04),
      grain: clampNum(be.grain, 0, 0.2, 0),
    },
    motionProfile: {
      springDamping: clampNum(mp.springDamping, 5, 200, 100),
      springStiffness: clampNum(mp.springStiffness, 50, 500, 200),
      avgShotSeconds: clampNum(mp.avgShotSeconds, 0.5, 10, 2.4),
      specularSweep: typeof mp.specularSweep === "boolean" ? mp.specularSweep : true,
      underlineReveal: typeof mp.underlineReveal === "boolean" ? mp.underlineReveal : true,
    },
    sfxVibe: ["tech", "soft", "editorial", "none"].includes(raw.sfxVibe) ? raw.sfxVibe : "tech",
    source: {
      kind: "reference_upload",
      extractedAt: new Date().toISOString(),
      notes: summary || "Extracted from an uploaded reference video.",
    },
  };
  return { dna, summary };
}

// Sample 6 frames from the reference video and ask Gemini vision to
// describe ONLY its visual style as StyleDNA JSON. Returns
// { dna, summary } or null on ANY failure — the caller falls back to
// the preset. Never throws, never logs the key.
async function extractStyleFromReference(refPath, key = null) {
  if (!key && !process.env.REEL_STYLE_SHIM) return null;
  const probe = await runCmd("ffprobe", ["-v", "quiet", "-print_format", "json", "-show_format", refPath]);
  let durationSec = 0;
  try { durationSec = parseFloat(JSON.parse(probe.stdout).format?.duration || 0); } catch { /* fall through */ }
  if (!(durationSec > 0)) {
    console.warn("[style] could not probe reference duration — using preset");
    return null;
  }
  const tmpDir = mkdtempSync(join(tmpdir(), "reel-style-"));
  try {
    const frames = [];
    for (let i = 0; i < 6; i++) {
      const t = durationSec * (i + 0.5) / 6;
      const out = join(tmpDir, `frame-${i}.jpg`);
      const r = await runCmd("ffmpeg", ["-y", "-ss", t.toFixed(2), "-i", refPath, "-frames:v", "1", "-vf", "scale=640:-1", "-q:v", "3", out]);
      if (r.code !== 0 || !existsSync(out)) {
        console.warn(`[style] frame ${i} sampling failed — using preset`);
        return null;
      }
      frames.push(readFileSync(out).toString("base64"));
    }
    // Test hook: canned extraction, validated through the same path.
    if (process.env.REEL_STYLE_SHIM) {
      try {
        const shim = JSON.parse(readFileSync(process.env.REEL_STYLE_SHIM, "utf8"));
        const validated = validateStyleDNA(shim);
        if (!validated) { console.warn("[style] shimmed DNA failed validation — using preset"); return null; }
        console.warn("[style] using shimmed extraction (test only)");
        return validated;
      } catch (e) {
        console.warn(`[style] could not read shim (${e.message}) — using preset`);
        return null;
      }
    }
    const instruction = [
      "You analyse the visual STYLE of a video from 6 sampled frames. Return STRICT JSON only, no markdown, no explanation.",
      "Describe ONLY the visual style — colours, fonts, caption treatment, background treatment, pacing. Do NOT describe people, faces, logos, brands, or content.",
      "Shape: { \"dna\": { \"version\": 1, \"name\": \"short style name\", \"palette\": { \"background\": \"#RRGGBB\", \"surface\": \"#RRGGBB\", \"text\": \"#RRGGBB\", \"mutedText\": \"#RRGGBB\", \"accent\": \"#RRGGBB\", \"accentGradient\": [\"#RRGGBB\", \"#RRGGBB\"], \"hairline\": \"#RRGGBB\", \"highlight\": \"#RRGGBB\" }, \"typography\": { \"headlineFont\": \"font name\", \"bodyFont\": \"font name\", \"monoFont\": \"font name\", \"headlineWeight\": 800, \"bodyWeight\": 500 }, \"captionStyle\": { \"position\": \"bottom\" | \"middle\" | \"top\", \"fontSize\": 56, \"safeZonePx\": { \"top\": 80, \"bottom\": 140, \"left\": 48, \"right\": 48 }, \"scrim\": true, \"wordHighlight\": \"#RRGGBB\", \"maxWordsPerLine\": 3 }, \"speakerFraming\": { \"kind\": \"rounded_card\" | \"cutout\" | \"split_screen\" | \"overlay\", \"borderRadius\": 28, \"rimLight\": true }, \"backgroundEngine\": { \"kind\": \"radial_glow_dither\" | \"grain\" | \"torn_paper\" | \"flat\", \"glowColor\": \"#RRGGBB\" }, \"motionProfile\": { \"springDamping\": 100, \"springStiffness\": 200, \"avgShotSeconds\": 2.4 } }, \"summary\": \"2-3 line summary: dominant colours, caption look (pill vs plain text and its colours), and pacing (avg shot length, cut style)\" }",
      "Fonts must come from this safe list only: Inter, Georgia, Courier New, Arial, JetBrains Mono. Pick the closest feel — e.g. bold condensed headlines → Inter, editorial serif → Georgia, terminal/mono → Courier New.",
      "Colours must be exact #RRGGBB values sampled from the frames. accent is the single most distinctive colour; background is the dominant backdrop colour.",
    ].join("\n");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 90000);
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(key)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
          contents: [{ role: "user", parts: [{ text: instruction }, ...frames.map((b64) => ({ inlineData: { mimeType: "image/jpeg", data: b64 } }))] }],
        }),
        signal: ctrl.signal,
      });
      if (!r.ok) { console.warn(`[style] Gemini HTTP ${r.status} — using preset`); return null; }
      const data = await r.json();
      const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
      if (!text.trim()) { console.warn("[style] Gemini returned empty text — using preset"); return null; }
      let parsed;
      try { parsed = JSON.parse(text); } catch {
        console.warn("[style] Gemini returned non-JSON — using preset"); return null;
      }
      const validated = validateStyleDNA(parsed);
      if (!validated) { console.warn("[style] extracted DNA failed validation — using preset"); return null; }
      return validated;
    } catch (e) {
      console.warn(`[style] Gemini call failed (${e.name === "AbortError" ? "timeout" : String(e.message).split("\n")[0]}) — using preset`);
      return null;
    } finally {
      clearTimeout(timer);
    }
  } finally {
    try { rmSync(tmpDir, { recursive: true, force: true }); } catch { /* best effort */ }
  }
}

// --- Slice 5: key-free style fingerprint (ffmpeg only) ----------------------
// Same goal as Slice 3 (StyleDNA from an uploaded reference video) but
// with no model call and no key: ffmpeg samples 6 frames, Node analyses
// the raw pixels (dominant colours, saturation, brightness, shot changes)
// and maps the measurements into a StyleDNA. Used when Gemini extraction
// produces nothing (usually: no key), so the reference actually shapes
// the reel instead of silently falling back to the preset. Style only,
// never copy: only colour/pace tokens are kept; the reference's footage,
// faces, logos and music are never reused. A pasted URL is never
// downloaded or analysed. Any failure falls back to the preset — the
// build never fails because extraction failed.
function rgbToHex(rgb) {
  const c = rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
}
function snap4(v) { return Math.round(v / 4) * 4; }
function snapRgb(rgb) { return rgb.map(snap4); }
function mixRgb(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function lumaOf([r, g, b]) { return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
function satOf([r, g, b]) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  return mx === 0 ? 0 : (mx - mn) / mx;
}
function hueOf([r, g, b]) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (mx === mn) return 0;
  const d = mx - mn;
  let h;
  if (mx === r) h = ((g - b) / d) % 6;
  else if (mx === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  return h < 0 ? h + 360 : h;
}
function hueName(h) {
  if (h < 15 || h >= 345) return "red";
  if (h < 45) return "orange";
  if (h < 70) return "yellow";
  if (h < 160) return "green";
  if (h < 200) return "teal";
  if (h < 250) return "blue";
  if (h < 290) return "purple";
  return "pink";
}

async function extractStyleFromReferenceFfmpeg(refPath) {
  let durationSec = 0;
  try {
    const probe = await runCmd("ffprobe", ["-v", "quiet", "-print_format", "json", "-show_format", refPath]);
    if (probe.code !== 0) throw new Error(`ffprobe exited ${probe.code}`);
    durationSec = parseFloat(JSON.parse(probe.stdout).format?.duration || 0);
  } catch (e) {
    console.warn(`[style-ffmpeg] could not probe reference (${e.message}) — using preset`);
    return null;
  }
  if (!(durationSec > 0)) {
    console.warn("[style-ffmpeg] could not probe reference duration — using preset");
    return null;
  }
  const tmpDir = mkdtempSync(join(tmpdir(), "reel-style-ff-"));
  try {
    // Sample 6 frames at 48x48 RGB24 — small enough to analyse in Node,
    // big enough for dominant colours. -map 0:v:0 so an MJPEG cover
    // stream is never picked as the video stream. NOTE: -pix_fmt rgb24
    // is required — without it ffmpeg outputs yuv420p bytes, which are
    // not RGB and corrupt every measurement.
    const pixels = [];
    let sampled = 0;
    for (let i = 0; i < 6; i++) {
      const t = durationSec * (i + 0.5) / 6;
      const out = join(tmpDir, `frame-${i}.rgb`);
      const r = await runCmd("ffmpeg", ["-y", "-ss", t.toFixed(2), "-i", refPath, "-map", "0:v:0", "-frames:v", "1", "-vf", "scale=48:48", "-pix_fmt", "rgb24", "-f", "rawvideo", out]);
      if (r.code !== 0 || !existsSync(out)) continue;
      const buf = readFileSync(out);
      if (buf.length !== 48 * 48 * 3) continue;
      sampled++;
      for (let p = 0; p < buf.length; p += 3) pixels.push([buf[p], buf[p + 1], buf[p + 2]]);
    }
    if (sampled < 4 || pixels.length === 0) {
      console.warn(`[style-ffmpeg] only ${sampled}/6 frames sampled — using preset`);
      return null;
    }
    const n = pixels.length;
    // Dominant colour clusters (32-step buckets, mean + count).
    const clusters = new Map();
    for (const [r, g, b] of pixels) {
      const key = `${r >> 5},${g >> 5},${b >> 5}`;
      let c = clusters.get(key);
      if (!c) { c = { count: 0, sr: 0, sg: 0, sb: 0 }; clusters.set(key, c); }
      c.count++; c.sr += r; c.sg += g; c.sb += b;
    }
    const list = [...clusters.values()].map((c) => ({
      count: c.count,
      mean: [c.sr / c.count, c.sg / c.count, c.sb / c.count],
    }));
    const frequent = list.filter((c) => c.count >= n * 0.003);
    if (!frequent.length) {
      console.warn("[style-ffmpeg] no frequent colour cluster — using preset");
      return null;
    }
    const byCount = [...frequent].sort((a, b) => b.count - a.count);
    const background = snapRgb(byCount[0].mean);
    const bgLuma = lumaOf(background);
    const isLight = bgLuma > 128;
    // Text: the darkest (light bg) or lightest (dark bg) frequent colour
    // that is near-neutral, so coloured objects (hair, clothing) are not
    // mistaken for type. Falls back to the darkest/lightest overall.
    const neutral = frequent.filter((c) => satOf(c.mean) < 0.35);
    let text;
    if (isLight) {
      const pool = neutral.length ? neutral : frequent;
      text = snapRgb([...pool].sort((a, b) => lumaOf(a.mean) - lumaOf(b.mean))[0].mean);
    } else {
      const pool = neutral.length ? neutral : frequent;
      text = snapRgb([...pool].sort((a, b) => lumaOf(b.mean) - lumaOf(a.mean))[0].mean);
    }
    // Accent: the mean of strongly saturated mid-bright pixels (the
    // reference's punchy colour — e.g. red accent words). Tiered
    // relaxation if the reference has little saturated colour.
    let accent = null;
    for (const minSat of [0.6, 0.45, 0.3]) {
      let sr = 0, sg = 0, sb = 0, cnt = 0;
      for (const [r, g, b] of pixels) {
        const mx = Math.max(r, g, b);
        const l = lumaOf([r, g, b]);
        if (satOf([r, g, b]) > minSat && l >= 30 && l <= 210 && mx >= 80) {
          sr += r; sg += g; sb += b; cnt++;
        }
      }
      if (cnt >= 20) { accent = snapRgb([sr / cnt, sg / cnt, sb / cnt]); break; }
    }
    if (!accent) {
      // No saturated colour at all (e.g. a greyscale reference): use the
      // most saturated frequent cluster, even if it is grey.
      accent = snapRgb([...frequent].sort((a, b) => satOf(b.mean) - satOf(a.mean))[0].mean);
    }
    // A greyscale reference can land the accent on the background
    // itself (invisible accent). If the accent is nearly the background,
    // use the type colour instead — it contrasts by construction.
    const accentDist = Math.hypot(accent[0] - background[0], accent[1] - background[1], accent[2] - background[2]);
    if (accentDist < 40) accent = [...text];
    // Pacing: shot changes via scene detection (count showinfo frame
    // lines — "n: ... pts: ..." — not the config lines, which would
    // inflate the count).
    let cuts = 0;
    try {
      const scene = await runCmd("ffmpeg", ["-i", refPath, "-map", "0:v:0", "-vf", "select='gt(scene,0.35)',showinfo", "-f", "null", "-"]);
      cuts = (scene.stderr.match(/Parsed_showinfo.* n: /g) || []).length;
    } catch { cuts = 0; }
    const cutsPerSec = cuts / durationSec;
    const pace = cutsPerSec < 0.25 ? "slow" : cutsPerSec <= 0.8 ? "medium" : "fast";
    const avgShotSeconds = Math.min(10, Math.max(0.5, durationSec / Math.max(cuts, 1)));
    // Map measurements into the StyleDNA shape (same shape Gemini
    // produces, so validateStyleDNA accepts it as-is).
    const surface = snapRgb(mixRgb(background, text, 0.12));
    const mutedText = snapRgb(mixRgb(text, background, 0.4));
    const hairline = snapRgb(mixRgb(background, text, 0.15));
    const accentLight = snapRgb(mixRgb(accent, [255, 255, 255], 0.3));
    const accentLuma = lumaOf(accent);
    const accentSat = satOf(accent);
    const accentDesc = accentSat < 0.15
      ? "neutral"
      : `${accentLuma < 90 ? "deep " : accentLuma > 160 ? "bright " : ""}${hueName(hueOf(accent))}`;
    const bgDesc = bgLuma > 220 ? "near-white" : bgLuma > 180 ? "light" : bgLuma < 70 ? "dark" : "mid-tone";
    const paceWord = pace === "slow" ? "calm" : pace === "fast" ? "fast-cut" : "studio";
    const brightWord = bgLuma > 200 ? "Bright" : bgLuma < 70 ? "Dark" : "Balanced";
    const summary = `${brightWord} ${paceWord} look — ${bgDesc} background, ${accentDesc} accents, ${isLight ? "dark" : "light"} bold type.`;
    const dna = {
      version: 1,
      name: "Reference Style (ffmpeg)",
      palette: {
        background: rgbToHex(background),
        surface: rgbToHex(surface),
        text: rgbToHex(text),
        mutedText: rgbToHex(mutedText),
        accent: rgbToHex(accent),
        accentGradient: [rgbToHex(accent), rgbToHex(accentLight)],
        hairline: rgbToHex(hairline),
        highlight: rgbToHex(accent),
      },
      typography: {
        headlineFont: "Inter",
        bodyFont: "Inter",
        monoFont: "Courier New",
        headlineWeight: 800,
        bodyWeight: 500,
        letterSpacing: -0.02,
      },
      captionStyle: {
        position: "bottom",
        fontSize: 56,
        safeZonePx: { top: 80, bottom: 140, left: 48, right: 48 },
        scrim: true,
        wordHighlight: rgbToHex(accent),
        maxWordsPerLine: 3,
      },
      speakerFraming: { kind: "rounded_card", borderRadius: 28, rimLight: true },
      backgroundEngine: { kind: "flat", glowColor: rgbToHex(accent), glowOpacity: 0.15 },
      motionProfile: {
        springDamping: 100,
        springStiffness: pace === "fast" ? 300 : pace === "medium" ? 200 : 150,
        avgShotSeconds,
      },
      sfxVibe: pace === "fast" ? "tech" : "soft",
    };
    const validated = validateStyleDNA({ dna, summary });
    if (!validated) {
      console.warn("[style-ffmpeg] measured DNA failed validation — using preset");
      return null;
    }
    return validated;
  } catch (e) {
    console.warn(`[style-ffmpeg] extraction failed (${String(e.message).split("\n")[0]}) — using preset`);
    return null;
  } finally {
    try { rmSync(tmpDir, { recursive: true, force: true }); } catch { /* best effort */ }
  }
}

// --- Slice 8: watch the reference's cut rhythm ---------------------------
// Key-free ffmpeg scene detection on the UPLOADED reference video (same
// select/showinfo mechanism the Slice 5 fingerprint uses for its pace,
// but keeping the cut TIMESTAMPS, not just a count): cut timestamps
// become fractions of the reference duration (cap 12 cuts, segments
// shorter than ~0.8s merged into their neighbour). The fractions are
// stored on the timeline as editRhythm and applied to kinetic scenes
// at frame-extraction time (see extractClipFrames): each kinetic scene
// is cut at the reference's rhythm and its punch-in zoom restarts at
// every cut. URL-only or no reference → no rhythm (continuous).
// Never fails the build — any error returns null (continuous).
async function extractEditRhythm(refPath) {
  let durationSec = 0;
  try {
    const probe = await runCmd("ffprobe", ["-v", "quiet", "-print_format", "json", "-show_format", refPath]);
    if (probe.code !== 0) throw new Error(`ffprobe exited ${probe.code}`);
    durationSec = parseFloat(JSON.parse(probe.stdout).format?.duration || 0);
  } catch (e) {
    console.warn(`[rhythm] could not probe reference (${e.message}) — continuous`);
    return null;
  }
  if (!(durationSec > 0)) {
    console.warn("[rhythm] no reference duration — continuous");
    return null;
  }
  let cutTimes = [];
  try {
    const scene = await runCmd("ffmpeg", ["-i", refPath, "-map", "0:v:0", "-vf", "select='gt(scene,0.35)',showinfo", "-f", "null", "-"]);
    for (const line of String(scene.stderr || "").split("\n")) {
      if (!line.includes("Parsed_showinfo")) continue;
      const m = line.match(/pts_time:\s*([0-9.]+)/);
      if (m) cutTimes.push(parseFloat(m[1]));
    }
  } catch { cutTimes = []; }
  // Drop the t≈0 selection (first frame) and anything past the end.
  cutTimes = cutTimes.filter((t) => t >= 0.1 && t < durationSec - 0.1).sort((a, b) => a - b);
  // Merge segments shorter than ~0.8s: drop the cut that ends a short
  // interior segment (its footage joins the next segment) or, for a
  // short final segment, the last cut (it joins the previous one).
  // Repeat until every segment is long enough or no cuts remain.
  let changed = true;
  while (changed && cutTimes.length > 0) {
    changed = false;
    const bounds = [0, ...cutTimes, durationSec];
    for (let i = 1; i < bounds.length; i++) {
      if (bounds[i] - bounds[i - 1] < 0.8) {
        if (i < bounds.length - 1) cutTimes.splice(i - 1, 1);
        else cutTimes.splice(cutTimes.length - 1, 1);
        changed = true;
        break;
      }
    }
  }
  // Cap at 12 cuts: keep 12 evenly spaced across the list.
  if (cutTimes.length > 12) {
    const kept = [];
    for (let i = 0; i < 12; i++) kept.push(cutTimes[Math.round((i * (cutTimes.length - 1)) / 11)]);
    cutTimes = [...new Set(kept)].sort((a, b) => a - b);
  }
  const cutFractions = cutTimes.map((t) => +(t / durationSec).toFixed(4));
  const avgShotSeconds = +(durationSec / (cutTimes.length + 1)).toFixed(2);
  console.log(`[rhythm] ${cutTimes.length} cuts, avg shot ${avgShotSeconds}s`);
  return { cutFractions, cutCount: cutTimes.length, avgShotSeconds };
}

// Openverse (Creative Commons, no key needed): first usable direct image
// for a query, downloaded to destBase + extension (.jpg/.png by magic
// bytes). Returns { file, source } or null. JPEG preferred, PNG accepted;
// magic bytes + size (>5 KB) are checked. Pexels (no attribution needed)
// is the later swap and needs a Pexels API key — not built here.
async function fetchSceneImage(query, destBase) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  try {
    const r = await fetch(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=3&license_type=commercial`, {
      headers: { "user-agent": "ReelStudio-Phase0/1.0 (local dev tool)" },
      signal: ctrl.signal,
    });
    if (!r.ok) return null;
    const data = await r.json();
    for (const item of data.results || []) {
      const url = item?.url;
      if (typeof url !== "string" || !/^https?:\/\//.test(url)) continue;
      try {
        const ir = await fetch(url, {
          headers: { "user-agent": "ReelStudio-Phase0/1.0 (local dev tool)" },
          signal: ctrl.signal,
        });
        if (!ir.ok) continue;
        const buf = Buffer.from(await ir.arrayBuffer());
        if (buf.length < 5 * 1024) continue;
        const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
        const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
        if (!isJpeg && !isPng) continue;
        const dest = `${destBase}${isJpeg ? ".jpg" : ".png"}`;
        writeFileSync(dest, buf);
        return { file: basename(dest), source: { url: item.foreign_landing_url || url, creator: item.creator || null, license: item.license || null } };
      } catch { continue; }
    }
    return null;
  } catch { return null; } finally { clearTimeout(timer); }
}

for (const d of [OUT_DIR, UPLOADS_DIR]) mkdirSync(d, { recursive: true });

// --- Slice 4: ffmpeg frame extraction (no <OffthreadVideo>) --------------
// Remotion's compositor binary needs glibc 2.35; the VPS has 2.34, so
// any render containing a video element dies at frame 0/1 (EPIPE, then
// the explicit GLIBC_2.35 error). video_clip AND kinetic scenes therefore
// never play the raw video: at build time each clip's frames are extracted
// with ffmpeg into public/frames-<id>-<scene>/frame-%06d.jpg (1080x1920,
// 30fps) and, when no voiceover exists, the clip's audio into
// public/clip-audio-<id>-<scene>.mp3. The composition renders <Img>
// frames + <Audio> instead. -map 0:v:0 picks the real video stream even
// when the file carries an MJPEG cover stream. A scene whose frames
// fail to extract downgrades to a speaker card (headline kept) — the
// build never fails over it. Frames + clip audio are deleted after the
// render job finishes (cleanupClipFrames); the raw video and voiceover
// are never deleted.
// Slice 8: a kinetic scene with a measured edit rhythm
// (timeline.editRhythm.cutFractions) is extracted in one segment per
// rhythm cut (see extractRhythmSegments) so its frame sequence carries
// the reference's cut boundaries in p.cutFrames; the composition
// restarts its punch-in zoom at every cut. The footage itself is one
// continuous take, so the "cut" is the zoom reset — exactly how a
// punch-in edit works. Any segment failure falls back to one
// continuous extraction; the audio is always the whole trim (the
// speaker's words continue across the visual cuts).
// Extract one trim's frames into outDir (frame-%06d.jpg, 1080x1920,
// 30fps, JPEG q3). Returns the number of JPEGs written, or -1 when
// ffmpeg itself failed.
async function extractTrimFrames(videoPath, startSec, durSec, wantFrames, outDir) {
  mkdirSync(outDir, { recursive: true });
  const r = await runCmd("ffmpeg", [
    "-ss", startSec.toFixed(3), "-i", videoPath,
    "-t", durSec.toFixed(3), "-map", "0:v:0",
    "-vf", "fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920",
    "-frames:v", String(wantFrames), "-q:v", "3",
    join(outDir, "frame-%06d.jpg"),
  ]);
  if (r.code !== 0) return -1;
  try { return readdirSync(outDir).filter((f) => f.endsWith(".jpg")).length; } catch { return -1; }
}

// Slice 8 — extract one kinetic scene's trim in one segment per rhythm
// cut. Boundaries are the rhythm fractions scaled to the scene length;
// segments shorter than 3 frames are merged away. Each segment is
// extracted separately (its own ffmpeg call) into a temp dir, padded
// with copies of its last frame if it came up short, then moved into
// frameDir with continuous numbering. Returns the cutFrames array
// (scene-local frame index where each segment starts, [0, ...]) or
// null when any segment failed (caller falls back to continuous).
async function extractRhythmSegments(videoPath, startSec, durSec, sceneFrames, rhythm, frameDirPath, timelineId, si) {
  let bounds = [0, ...rhythm.map((f) => f * durSec), durSec];
  let merged = true;
  while (merged && bounds.length > 2) {
    merged = false;
    for (let i = 1; i < bounds.length; i++) {
      if ((bounds[i] - bounds[i - 1]) * 30 < 3) {
        bounds.splice(i, 1);
        merged = true;
        break;
      }
    }
  }
  if (bounds.length < 2) return null;
  // Frame counts per segment; the last takes the remainder so the
  // total is exactly sceneFrames.
  const counts = bounds.slice(0, -1).map((b, i) => Math.round((bounds[i + 1] - b) * 30));
  counts[counts.length - 1] += sceneFrames - counts.reduce((a, b) => a + b, 0);
  if (counts.some((n) => n < 1)) return null;
  const cutFrames = [0];
  let global = 0;
  for (let i = 0; i < counts.length; i++) {
    const segStart = startSec + bounds[i];
    const segDur = bounds[i + 1] - bounds[i];
    const tmpDir = join(REMOTION_PUBLIC, `frames-${timelineId}-${si}-seg${i}`);
    const got = await extractTrimFrames(videoPath, segStart, segDur, counts[i], tmpDir);
    if (got < 1) {
      try { rmSync(tmpDir, { recursive: true, force: true }); } catch { /* best effort */ }
      return null;
    }
    let files = [];
    try { files = readdirSync(tmpDir).filter((f) => f.endsWith(".jpg")).sort(); } catch { return null; }
    // Pad with copies of the last frame if short; drop extras if long.
    while (files.length < counts[i]) {
      const pad = `frame-${String(files.length + 1).padStart(6, "0")}.jpg`;
      try { copyFileSync(join(tmpDir, files[files.length - 1]), join(tmpDir, pad)); } catch { return null; }
      files.push(pad);
    }
    files = files.slice(0, counts[i]);
    for (const f of files) {
      global += 1;
      try { renameSync(join(tmpDir, f), join(frameDirPath, `frame-${String(global).padStart(6, "0")}.jpg`)); } catch { return null; }
    }
    try { rmSync(tmpDir, { recursive: true, force: true }); } catch { /* best effort */ }
    if (i < counts.length - 1) cutFrames.push(global);
  }
  if (global !== sceneFrames) return null;
  return cutFrames.length > 1 ? cutFrames : [0];
}

async function extractClipFrames(timeline, timelineId) {
  if (!timeline.videoFile || !Array.isArray(timeline.scenes)) return;
  const videoPath = join(REMOTION_PUBLIC, timeline.videoFile);
  const hasVoiceover = Boolean(timeline.audioFile);
  // Slice 8 rhythm: fractions of the reference duration, measured at
  // build time; empty/absent → continuous (Slice 7 behaviour).
  const rhythm = timeline.editRhythm && Array.isArray(timeline.editRhythm.cutFractions)
    ? timeline.editRhythm.cutFractions.filter((f) => typeof f === "number" && f > 0 && f < 1)
    : [];
  for (let si = 0; si < timeline.scenes.length; si++) {
    const scene = timeline.scenes[si];
    if (scene.kind !== "video_clip" && scene.kind !== "kinetic") continue;
    const p = scene.props || {};
    const sceneFrames = (scene.endFrame ?? 0) - (scene.startFrame ?? 0);
    const startSec = typeof p.videoStartSec === "number" ? p.videoStartSec : 0;
    const downgrade = (why) => {
      console.warn(`[frames] scene ${si}: ${why} — downgrading to speaker`);
      scene.kind = "speaker";
      delete p.videoSrc;
      delete p.videoStartSec;
      delete p.videoEndSec;
      delete p.cutFrames;
    };
    if (!(sceneFrames > 0) || !(startSec >= 0)) { downgrade("bad scene length / trim"); continue; }
    const frameDir = `frames-${timelineId}-${si}`;
    const frameDirPath = join(REMOTION_PUBLIC, frameDir);
    mkdirSync(frameDirPath, { recursive: true });
    const durSec = sceneFrames / 30;
    let cutFrames = null;
    if (scene.kind === "kinetic" && rhythm.length > 0) {
      cutFrames = await extractRhythmSegments(videoPath, startSec, durSec, sceneFrames, rhythm, frameDirPath, timelineId, si);
      if (!cutFrames) {
        // Segment extraction failed — wipe the partial dir and fall
        // back to one continuous extraction below.
        try { rmSync(frameDirPath, { recursive: true, force: true }); } catch { /* best effort */ }
        mkdirSync(frameDirPath, { recursive: true });
      }
    }
    if (!cutFrames) {
      const count = await extractTrimFrames(videoPath, startSec, durSec, sceneFrames, frameDirPath);
      if (count !== sceneFrames) {
        try { rmSync(frameDirPath, { recursive: true, force: true }); } catch { /* best effort */ }
        downgrade(`frame extraction failed (${count}/${sceneFrames} frames)`);
        continue;
      }
    }
    p.frameDir = frameDir;
    p.frameCount = sceneFrames;
    if (cutFrames) p.cutFrames = cutFrames;
    if (!hasVoiceover) {
      const audioName = `clip-audio-${timelineId}-${si}.mp3`;
      const ar = await runCmd("ffmpeg", [
        "-ss", startSec.toFixed(3), "-i", videoPath,
        "-t", durSec.toFixed(3), "-map", "0:a:0", "-vn",
        "-c:a", "libmp3lame", "-q:a", "4", join(REMOTION_PUBLIC, audioName),
      ]);
      if (ar.code === 0 && existsSync(join(REMOTION_PUBLIC, audioName))) {
        p.audioSrc = audioName;
      } else {
        console.warn(`[frames] scene ${si}: clip audio extraction failed — clip will be silent`);
      }
    }
  }
}

// Best-effort delete of one job's extracted frames + clip audio after
// its render finishes (success or failure). Never throws, never fails
// the job. The raw video (raw-<id>.*) and voiceover are left alone.
function cleanupClipFrames(timelineId) {
  try {
    const timeline = JSON.parse(readFileSync(join(OUT_DIR, `${timelineId}.timeline.json`), "utf8"));
    for (const scene of timeline.scenes || []) {
      const p = scene.props || {};
      if (typeof p.frameDir === "string" && p.frameDir.startsWith("frames-")) {
        try { rmSync(join(REMOTION_PUBLIC, p.frameDir), { recursive: true, force: true }); } catch (e) { console.warn(`[frames] cleanup failed for ${p.frameDir}: ${e.message}`); }
      }
      if (typeof p.audioSrc === "string" && p.audioSrc.startsWith("clip-audio-")) {
        try { rmSync(join(REMOTION_PUBLIC, p.audioSrc), { force: true }); } catch (e) { console.warn(`[frames] cleanup failed for ${p.audioSrc}: ${e.message}`); }
      }
    }
  } catch (e) {
    console.warn(`[frames] cleanup failed for ${timelineId}: ${e.message}`);
  }
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp4": "video/mp4",
  ".mp3": "audio/mpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".log": "text/plain; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(body);
}
function sendText(res, status, text, type = "text/plain; charset=utf-8") {
  res.writeHead(status, { "content-type": type });
  res.end(text);
}
// Resolve `file` under `base` or return null (blocks path traversal).
function safeUnder(base, file) {
  const resolved = resolve(base, file);
  return resolved === base || resolved.startsWith(base + sep) ? resolved : null;
}
function safeName(name) {
  return String(name || "upload").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^\.+/, "").slice(0, 120) || "upload";
}
function timelineIdFrom(input) {
  let id = String(input || "").trim();
  id = id.replace(/\.timeline\.json$/, "").replace(/\.json$/, "").replace(/\.mp4$/, "");
  // Only allow a single safe filename stem — no slashes, no "..".
  if (!/^[A-Za-z0-9._-]+$/.test(id) || id === "." || id === "..") return null;
  return id;
}

function loadPresets() {
  return readdirSync(PRESETS_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => {
      const dna = JSON.parse(readFileSync(join(PRESETS_DIR, f), "utf8"));
      return {
        id: f.replace(/\.json$/, ""),
        name: dna.name,
        palette: dna.palette,
        typography: dna.typography,
        backgroundEngine: dna.backgroundEngine,
        captionStyle: dna.captionStyle,
        speakerFraming: dna.speakerFraming,
        motionProfile: dna.motionProfile,
        sfxVibe: dna.sfxVibe,
      };
    });
}

// --- Minimal multipart/form-data parser (binary-safe) -----------------------
// Parses a Buffer body using the boundary from the Content-Type header.
// Returns { fields: Map<name, string>, files: Map<name, { filename, contentType, data: Buffer }>, fileList: [{ name, filename, contentType, data }] }.
// `files` keeps the first part per name; `fileList` keeps every file part
// in order, so repeated fields like "assets" are not lost.
function parseMultipart(body, boundary) {
  const fields = new Map();
  const files = new Map();
  const fileList = [];
  const delim = Buffer.from(`--${boundary}`);
  let pos = body.indexOf(delim);
  if (pos === -1) return { fields, files };
  while (true) {
    const next = body.indexOf(delim, pos + delim.length);
    if (next === -1) break;
    let part = body.subarray(pos + delim.length, next);
    // Part ends with \r\n before the next delimiter; the final delimiter
    // is followed by "--", which the trailing \r\n strip also handles.
    if (part.length >= 2 && part[part.length - 2] === 13 && part[part.length - 1] === 10) {
      part = part.subarray(0, part.length - 2);
    }
    if (part.length >= 2 && part[0] === 13 && part[1] === 10) part = part.subarray(2);
    const headerEnd = part.indexOf(Buffer.from("\r\n\r\n"));
    if (headerEnd !== -1) {
      const headers = part.subarray(0, headerEnd).toString("utf8");
      const data = part.subarray(headerEnd + 4);
      const nameMatch = headers.match(/name="([^"]*)"/);
      const fileMatch = headers.match(/filename="([^"]*)"/);
      const typeMatch = headers.match(/Content-Type:\s*([^\r\n]+)/i);
      if (nameMatch) {
        if (fileMatch && fileMatch[1]) {
          const file = {
            filename: fileMatch[1],
            contentType: (typeMatch && typeMatch[1].trim()) || "application/octet-stream",
            data: Buffer.from(data),
          };
          fileList.push({ name: nameMatch[1], ...file });
          if (!files.has(nameMatch[1])) files.set(nameMatch[1], file);
        } else {
          fields.set(nameMatch[1], data.toString("utf8"));
        }
      }
    }
    // Final delimiter is followed by "--"; stop after it.
    const after = body.subarray(next + delim.length, next + delim.length + 2).toString("utf8");
    pos = next;
    if (after === "--") break;
  }
  return { fields, files, fileList };
}

function readBody(req) {
  return new Promise((resolveBody, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (c) => {
      total += c.length;
      if (total > MAX_BODY) {
        reject(new Error("Body too large (max 2 GB)"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolveBody(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}
function readJsonBody(req) {
  return readBody(req).then((buf) => {
    if (!buf.length) return {};
    return JSON.parse(buf.toString("utf8"));
  });
}
function runNode(scriptArgs, cwd = PHASE0) {
  return new Promise((resolveRun) => {
    execFile("node", scriptArgs, { cwd, maxBuffer: 20 * 1024 * 1024, timeout: 15 * 60 * 1000 }, (err, stdout, stderr) => {
      resolveRun({ code: err ? (err.code ?? 1) : 0, stdout: String(stdout || ""), stderr: String(stderr || "") });
    });
  });
}
// Run an external binary (ffmpeg) and capture its output.
function runCmd(cmd, args, cwd = PHASE0) {
  return new Promise((resolveRun) => {
    execFile(cmd, args, { cwd, maxBuffer: 20 * 1024 * 1024, timeout: 10 * 60 * 1000 }, (err, stdout, stderr) => {
      resolveRun({ code: err ? (err.code ?? 1) : 0, stdout: String(stdout || ""), stderr: String(stderr || "") });
    });
  });
}

// Slice 4.1 — colour-range fix: the extracted JPEG frames are full-range,
// so a render can come out yuvj420p even with --pixel-format=yuv420p
// (local renders come out yuv420p, so this only bites on the VPS).
// After a successful render, probe the MP4's pix_fmt; if it is not already
// yuv420p, re-encode it to limited-range yuv420p via a temp file and swap
// it in atomically. Audio is copied untouched. Never fails the job: any
// probe/convert error just logs a warning and keeps the original file.
async function fixColorRange(mp4Path, pushLog) {
  let pixFmt = null;
  try {
    const probe = await runCmd("ffprobe", ["-v", "quiet", "-print_format", "json", "-show_streams", mp4Path]);
    if (probe.code !== 0) throw new Error(`ffprobe exited ${probe.code}`);
    const streams = JSON.parse(probe.stdout).streams || [];
    const v = streams.find((s) => s.codec_type === "video") || {};
    pixFmt = v.pix_fmt || null;
  } catch (e) {
    pushLog(`[range] could not probe pix_fmt, keeping render as-is: ${e.message}`);
    return;
  }
  if (pixFmt === "yuv420p") {
    pushLog(`[range] pix_fmt already yuv420p — skipping conversion`);
    return;
  }
  pushLog(`[range] pix_fmt is ${pixFmt}, converting to yuv420p (limited range)`);
  const tmpPath = `${mp4Path}.tmp.mp4`;
  try {
    const conv = await runCmd("ffmpeg", ["-y", "-i", mp4Path, "-vf", "scale=in_range=pc:out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-c:a", "copy", tmpPath]);
    if (conv.code !== 0) throw new Error(`ffmpeg exited ${conv.code}: ${(conv.stderr || "").split("\n").filter((l) => l.trim()).slice(-3).join(" ")}`);
    renameSync(tmpPath, mp4Path);
    pushLog(`[range] converted to yuv420p`);
  } catch (e) {
    try { rmSync(tmpPath, { force: true }); } catch { /* best effort */ }
    pushLog(`[range] conversion failed, keeping original render: ${e.message}`);
  }
}

// --- Render jobs (in-memory; local single-user tool) ------------------------
const jobs = new Map();
let jobSeq = 0;

async function startRenderJob(timelineId, style) {
  const jobId = `job-${Date.now()}-${++jobSeq}`;
  const timelinePath = join(OUT_DIR, `${timelineId}.timeline.json`);
  const propsPath = join(OUT_DIR, `${timelineId}-props.json`);
  const mp4Path = join(OUT_DIR, `${timelineId}.mp4`);
  const logPath = join(OUT_DIR, `${timelineId}.log`);
  const job = { jobId, timelineId, style, status: "queued", log: [], mp4Url: null, qa: null, error: null, startedAt: new Date().toISOString() };
  jobs.set(jobId, job);
  const pushLog = (line) => {
    for (const l of String(line).split("\n")) {
      if (l.trim()) job.log.push(l);
    }
    if (job.log.length > 400) job.log = job.log.slice(-400);
    try { writeFileSync(logPath, job.log.join("\n") + "\n"); } catch { /* best effort */ }
  };
  // Build the --props file: { styleDNA, timeline }. An extracted
  // reference StyleDNA (out/<id>.style-dna.json, Slice 3) wins over the
  // preset; if it is missing or unreadable, fall back to the preset.
  try {
    const timeline = JSON.parse(readFileSync(timelinePath, "utf8"));
    const extractedPath = join(OUT_DIR, `${timelineId}.style-dna.json`);
    let styleDNA = null;
    if (existsSync(extractedPath)) {
      try {
        styleDNA = JSON.parse(readFileSync(extractedPath, "utf8"));
        pushLog("[render] using extracted reference StyleDNA");
      } catch { styleDNA = null; }
    }
    if (!styleDNA) {
      const presetPath = join(PRESETS_DIR, `${style}.json`);
      if (!existsSync(presetPath)) throw new Error(`Unknown preset: ${style}`);
      styleDNA = JSON.parse(readFileSync(presetPath, "utf8"));
    }
    writeFileSync(propsPath, JSON.stringify({ styleDNA, timeline }));
  } catch (e) {
    job.status = "failed";
    job.error = e.message;
    pushLog(`ERROR: ${e.message}`);
    return job;
  }
  job.status = "running";
  // --pixel-format=yuv420p: the VPS render came out yuvj420p (full range)
  // and failed QA 6/7 — force limited-range yuv420p, the standard range.
  pushLog(`[render] npx remotion render GithubListingsReel out/${timelineId}.mp4 --props=out/${timelineId}-props.json --pixel-format=yuv420p`);
  const child = spawn("npx", ["remotion", "render", "GithubListingsReel", `out/${timelineId}.mp4`, `--props=${propsPath}`, "--pixel-format=yuv420p"], { cwd: PHASE0, env: process.env });
  child.stdout.on("data", (d) => pushLog(d.toString("utf8")));
  child.stderr.on("data", (d) => pushLog(d.toString("utf8")));
  child.on("error", (e) => {
    job.status = "failed";
    job.error = e.message;
    pushLog(`ERROR: ${e.message}`);
  });
  child.on("close", async (code) => {
    try {
      pushLog(`[render] exit code ${code}`);
      if (code !== 0) {
        job.status = "failed";
        job.error = `remotion render exited with code ${code}`;
        return;
      }
      job.mp4Url = `/out/${timelineId}.mp4`;
      // Slice 4.1 — fix colour range if needed (renders can come out
      // yuvj420p on the VPS); never fails the job, QA runs on the
      // final file.
      await fixColorRange(mp4Path, pushLog);
      // QA gate on the finished MP4.
      const qa = await runNode(["scripts/qa.mjs", mp4Path, "--timeline", timelinePath]);
      const lines = (qa.stdout + qa.stderr).split("\n").filter((l) => l.trim());
      for (const l of lines) pushLog(l);
      job.qa = { pass: qa.code === 0, lines };
      job.status = "done";
    } finally {
      // Slice 4 — delete this job's extracted frames + clip audio
      // (success or failure); raw video and voiceover are kept.
      cleanupClipFrames(timelineId);
    }
  });
  return job;
}

function serveStatic(req, res, urlPath) {
  const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\//, "");
  const file = safeUnder(PUBLIC, rel);
  if (!file || !existsSync(file) || !statSync(file).isFile()) {
    return sendText(res, 404, "Not found");
  }
  res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
}

function serveOut(req, res, fileName) {
  const file = safeUnder(OUT_DIR, fileName);
  if (!file || !existsSync(file) || !statSync(file).isFile()) {
    return sendText(res, 404, "Not found");
  }
  res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || "127.0.0.1:3001"}`);
    const path = url.pathname;

    if (req.method === "GET" && path === "/api/health") {
      return sendJson(res, 200, { ok: true });
    }
    if (req.method === "GET" && path === "/api/presets") {
      try {
        return sendJson(res, 200, { presets: loadPresets() });
      } catch (e) {
        return sendJson(res, 500, { error: `Could not load presets: ${e.message}` });
      }
    }
    if (req.method === "GET" && path.startsWith("/out/")) {
      return serveOut(req, res, decodeURIComponent(path.slice(5)));
    }
    if (req.method === "GET" && path.startsWith("/api/render/")) {
      const jobId = decodeURIComponent(path.slice("/api/render/".length));
      const job = jobs.get(jobId);
      if (!job) return sendJson(res, 404, { error: `Unknown job: ${jobId}` });
      return sendJson(res, 200, {
        jobId: job.jobId, status: job.status, timelineId: job.timelineId,
        log: job.log.slice(-80), mp4Url: job.mp4Url, qa: job.qa, error: job.error,
      });
    }
    if (req.method === "POST" && path === "/api/build") {
      const contentType = req.headers["content-type"] || "";
      const m = contentType.match(/multipart\/form-data;\s*boundary=(.+)/i);
      if (!m) return sendJson(res, 400, { error: "Expected multipart/form-data" });
      const body = await readBody(req);
      const { fields, files, fileList } = parseMultipart(body, m[1].trim());
      // Prompt is required — the video's words (captions) come from it.
      const prompt = String(fields.get("prompt") || "").trim().slice(0, 5000);
      if (!prompt) return sendJson(res, 400, { error: "Write a prompt — the video's words come from it" });
      const style = (fields.get("style") || "obsidian").trim();
      if (!/^[A-Za-z0-9-]+$/.test(style) || !existsSync(join(PRESETS_DIR, `${style}.json`))) {
        return sendJson(res, 400, { error: `Unknown preset: ${style}` });
      }
      // Slice 6 (BYOK) — the app may send the user's own Gemini key with
      // the build; it beats the server key, is used for this build only,
      // and is never saved anywhere.
      const { key: requestGeminiKey, source: aiKey } = resolveGeminiKey(fields.get("geminiKey"));
      // Assets: multiple files under "assets" (video / audio / image).
      // A legacy single "video" part is also accepted as one asset.
      const KIND_BY_EXT = {
        ".mp4": "video", ".m4v": "video", ".mov": "video", ".webm": "video", ".mkv": "video",
        ".mp3": "audio", ".wav": "audio", ".m4a": "audio", ".ogg": "audio",
        ".jpg": "image", ".jpeg": "image", ".png": "image", ".webp": "image",
      };
      const classifyAsset = (file) => {
        const ext = extname(file.filename || "").toLowerCase();
        if (KIND_BY_EXT[ext]) return KIND_BY_EXT[ext];
        const ct = String(file.contentType || "").toLowerCase();
        if (ct.startsWith("video/")) return "video";
        if (ct.startsWith("audio/")) return "audio";
        if (ct.startsWith("image/")) return "image";
        return null;
      };
      const rawAssets = [...fileList.filter((f) => f.name === "assets")];
      const legacyVideo = files.get("video");
      if (legacyVideo && legacyVideo.data.length) rawAssets.unshift({ name: "video", ...legacyVideo });
      const assets = [];
      for (const file of rawAssets) {
        if (!file.data.length) continue;
        const kind = classifyAsset(file);
        if (!kind) return sendJson(res, 400, { error: `Unsupported file type: ${file.filename} — upload a video (.mp4/.m4v/.mov/.webm/.mkv), audio (.mp3/.wav/.m4a/.ogg) or image (.jpg/.png/.webp)` });
        assets.push({ ...file, kind });
      }
      const firstVideo = assets.find((a) => a.kind === "video");
      const firstAudio = assets.find((a) => a.kind === "audio");
      const firstImage = assets.find((a) => a.kind === "image");
      if (!firstVideo && !firstImage) return sendJson(res, 400, { error: "Add a video or an image to generate" });
      const id = `reel-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}-${Math.random().toString(36).slice(2, 6)}`;
      const outPath = join(OUT_DIR, `${id}.timeline.json`);
      // Save every asset; only the first video / audio / image is USED —
      // the rest are listed in the response and not used in the render.
      const savedAssets = [];
      for (let i = 0; i < assets.length; i++) {
        const a = assets[i];
        const savedPath = join(UPLOADS_DIR, `${id}-asset-${i}-${safeName(a.filename)}`);
        writeFileSync(savedPath, a.data);
        const used = a === firstVideo ? "video" : a === firstAudio ? "audio" : a === firstImage ? "image" : null;
        savedAssets.push({ name: a.filename, kind: a.kind, size: a.data.length, used });
        a.savedPath = savedPath;
      }
      let videoPath;
      if (firstVideo) {
        videoPath = firstVideo.savedPath;
      } else {
        // Image only: build a 27s 1080x1920 30fps clip (slow zoom) from it.
        const clipPath = join(UPLOADS_DIR, `${id}-image-clip.mp4`);
        const clip = await runCmd("ffmpeg", [
          "-y", "-loop", "1", "-framerate", "30", "-i", firstImage.savedPath,
          "-vf", "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,zoompan=z='min(zoom+0.0005,1.12)':d=810:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1080x1920:fps=30",
          "-frames:v", "810", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "30", clipPath,
        ]);
        if (clip.code !== 0 || !existsSync(clipPath)) {
          return sendJson(res, 500, { error: "Could not make a video clip from the image", log: (clip.stdout + clip.stderr).slice(-2000) });
        }
        videoPath = clipPath;
      }
      // Slice 2 — make the raw video available to the renderer: copy it
      // into Remotion's public/ so video_clip scenes can play it via
      // staticFile. Image-only input has no raw video: no copy, and no
      // video_clip scene may be emitted (the planner + build-timeline
      // both enforce that).
      let videoFile = null;
      if (firstVideo) {
        const ext = extname(firstVideo.filename || "").toLowerCase();
        if (![".mp4", ".m4v", ".mov", ".webm", ".mkv"].includes(ext)) {
          return sendJson(res, 400, { error: `Video must be .mp4/.m4v/.mov/.webm/.mkv, got: ${firstVideo.filename}` });
        }
        videoFile = `raw-${id}${ext}`;
        copyFileSync(firstVideo.savedPath, join(REMOTION_PUBLIC, videoFile));
      }
      // Voiceover: first audio asset, converted to 48kHz stereo MP3 in
      // Remotion's public/ so staticFile() can play it in the render.
      let audioFile = null;
      if (firstAudio) {
        const voiceoverName = `voiceover-${id}.mp3`;
        const voiceoverPath = join(REMOTION_PUBLIC, voiceoverName);
        const conv = await runCmd("ffmpeg", [
          "-y", "-i", firstAudio.savedPath,
          "-ar", "48000", "-ac", "2", "-c:a", "libmp3lame", "-q:a", "4", voiceoverPath,
        ]);
        if (conv.code !== 0 || !existsSync(voiceoverPath)) {
          return sendJson(res, 500, { error: "Could not convert the voiceover audio", log: (conv.stdout + conv.stderr).slice(-2000) });
        }
        audioFile = voiceoverName;
      }
      // Box 2 style reference: an uploaded video file wins over a pasted URL.
      // A URL is only ever stored — never downloaded (ToS risk, see SAAS-SPEC).
      let reference = null;
      let refPath = null;
      const refFile = files.get("reference");
      if (refFile && refFile.data.length) {
        const ext = extname(refFile.filename || "").toLowerCase();
        if (![".mp4", ".m4v", ".mov", ".webm", ".mkv"].includes(ext)) {
          return sendJson(res, 400, { error: `Reference must be a video file (.mp4/.m4v/.mov/.webm/.mkv), got: ${refFile.filename}` });
        }
        refPath = join(UPLOADS_DIR, `${id}-reference-${safeName(refFile.filename)}`);
        writeFileSync(refPath, refFile.data);
        reference = { type: "file", filename: refFile.filename, savedAs: basename(refPath) };
      } else {
        const refUrl = String(fields.get("referenceUrl") || "").trim();
        if (refUrl) {
          if (!/^https?:\/\/\S{1,2000}$/.test(refUrl)) {
            return sendJson(res, 400, { error: `Reference URL must start with http:// or https://` });
          }
          reference = { type: "url", url: refUrl };
        }
      }
      // Slice 3 + Slice 5 — style extraction from an uploaded reference
      // video (best effort, never fails the build). Gemini first (only
      // when a key exists), then the ffmpeg-only fingerprint (no key
      // needed). Either way the reference shapes the reel; only if both
      // fail → preset. A pasted URL is stored only and never analysed;
      // no reference → preset. The extracted DNA is written to
      // out/<id>.style-dna.json after the timeline builds, and the
      // render prefers it over the preset.
      let styleMode = "preset";
      let styleSummary = null;
      let styleNote = null;
      let extractedDna = null;
      if (reference?.type === "file" && refPath) {
        const extracted = (await extractStyleFromReference(refPath, requestGeminiKey))
          || (await extractStyleFromReferenceFfmpeg(refPath));
        if (extracted) {
          styleMode = "reference";
          styleSummary = extracted.summary;
          extractedDna = extracted.dna;
        } else {
          styleNote = "The reference video could not be analysed — using the default style.";
        }
      } else if (reference?.type === "url") {
        styleNote = "Reference URL is stored only — its style was not analysed.";
      }
      // Slice 8 — watch the reference's cut rhythm (key-free ffmpeg
      // scene detection). Only for an uploaded reference file; URL-only
      // or no reference → no rhythm (continuous). Never fails the build.
      let editRhythm = null;
      if (reference?.type === "file" && refPath) {
        editRhythm = await extractEditRhythm(refPath);
      }
      // The new UI sends no elements: the build script gets an empty
      // elements object and the prompt as the script.
      const elementsPath = join(UPLOADS_DIR, `${id}-elements.json`);
      const scriptPath = join(UPLOADS_DIR, `${id}-script.txt`);
      writeFileSync(elementsPath, "{}\n");
      writeFileSync(scriptPath, prompt);
      // Slice 1 — Gemini planner (best effort, never fails the build):
      // plan the scenes + script from the prompt, then fetch a real
      // stock photo per image_card scene. Any failure → --simple path.
      let planner = "fallback";
      let plan = null;
      let images = [];
      try {
        const probe = await runCmd("ffprobe", ["-v", "quiet", "-print_format", "json", "-show_format", videoPath]);
        const durationSec = probe.code === 0 ? parseFloat(JSON.parse(probe.stdout).format?.duration || 0) : 0;
        if (durationSec > 0) plan = await planWithGemini(prompt, durationSec, Boolean(firstVideo), styleSummary, requestGeminiKey);
      } catch (e) {
        console.warn(`[planner] duration probe failed (${e.message}) — falling back to simple plan`);
      }
      const buildArgs = [
        "scripts/build-timeline.mjs",
        "--video", videoPath,
        "--elements", elementsPath,
        "--style", style,
        "--script", scriptPath,
      ];
      if (plan) {
        // Wire video_clip AND kinetic scenes to the public/ copy of the
        // raw video; a scene whose clip is missing downgrades to speaker
        // (headline kept) — never fails the build. Fetch photos for
        // image_card scenes; a scene whose photo fails downgrades the
        // same way.
        let imgN = 0;
        for (let si = 0; si < plan.scenes.length; si++) {
          const scene = plan.scenes[si];
          if (scene.kind === "video_clip" || scene.kind === "kinetic") {
            if (videoFile) scene.videoSrc = videoFile;
            else {
              scene.kind = "speaker";
              delete scene.videoStartSec;
              delete scene.videoEndSec;
            }
            continue;
          }
          if (scene.kind !== "image_card") continue;
          imgN += 1;
          const query = scene.imageQuery;
          const got = await fetchSceneImage(query, join(REMOTION_PUBLIC, `image-${id}-${imgN}`));
          if (got) {
            scene.imageSrc = got.file;
            images.push({ scene: si + 1, query, status: "ok", file: got.file, source: got.source });
          } else {
            scene.kind = "speaker";
            delete scene.imageQuery;
            images.push({ scene: si + 1, query, status: "downgraded", file: null, source: null });
          }
        }
        const planPath = join(UPLOADS_DIR, `${id}-plan.json`);
        writeFileSync(planPath, JSON.stringify(plan, null, 2));
        writeFileSync(scriptPath, plan.script);
        buildArgs.push("--plan", planPath);
        planner = "gemini";
      } else {
        buildArgs.push("--simple");
      }
      if (videoFile) buildArgs.push("--video-file", videoFile);
      buildArgs.push("--out", outPath);
      const result = await runNode(buildArgs);
      if (result.code !== 0 || !existsSync(outPath)) {
        return sendJson(res, 500, { error: "build-timeline failed", log: (result.stdout + result.stderr).slice(-4000) });
      }
      const timeline = JSON.parse(readFileSync(outPath, "utf8"));
      let meta = null;
      try { meta = JSON.parse(readFileSync(`${outPath}.meta.json`, "utf8")); } catch { /* meta is best effort */ }
      // Persist prompt + reference + audioFile + videoFile + assets +
      // planner + plan + images on the timeline itself, so the props
      // file built at render time carries them too.
      timeline.prompt = prompt;
      if (reference) timeline.reference = reference;
      if (audioFile) timeline.audioFile = audioFile;
      if (videoFile) timeline.videoFile = videoFile;
      if (styleMode === "reference" && extractedDna) {
        // Slice 8 — the measured cut rhythm rides along in the sidecar
        // (audit trail only; the composition reads cutFrames off the
        // timeline scenes, not this file).
        const sidecar = editRhythm ? { ...extractedDna, editRhythm } : extractedDna;
        writeFileSync(join(OUT_DIR, `${id}.style-dna.json`), JSON.stringify(sidecar, null, 2));
        timeline.styleDNAId = "reference";
      }
      if (editRhythm) timeline.editRhythm = editRhythm;
      timeline.assets = savedAssets.map(({ name, kind, size, used }) => ({ name, kind, size, used }));
      timeline.planner = planner;
      if (plan) timeline.plan = plan;
      if (images.length) timeline.images = images;
      // Slice 4 — extract video_clip + kinetic frames (+ clip audio)
      // before the render; a failed scene downgrades to speaker, never
      // fails build.
      await extractClipFrames(timeline, id);
      writeFileSync(outPath, JSON.stringify(timeline, null, 2));
      return sendJson(res, 200, {
        id, timeline, meta, prompt, reference, audioFile, videoFile,
        assets: timeline.assets,
        planner, plan, images,
        aiKey, style: styleMode, styleSummary, styleNote,
        timelineUrl: `/out/${id}.timeline.json`,
        log: (result.stdout + result.stderr).slice(-2000),
      });
    }
    if (req.method === "POST" && path === "/api/render") {
      let body;
      try { body = await readJsonBody(req); } catch { return sendJson(res, 400, { error: "Invalid JSON body" }); }
      const timelineId = timelineIdFrom(body.timelineId);
      if (!timelineId) return sendJson(res, 400, { error: "Missing/invalid timelineId" });
      if (!existsSync(join(OUT_DIR, `${timelineId}.timeline.json`))) {
        return sendJson(res, 404, { error: `Timeline not found: ${timelineId}.timeline.json — build it first.` });
      }
      const style = String(body.style || "obsidian");
      const job = await startRenderJob(timelineId, style);
      return sendJson(res, 200, { jobId: job.jobId, status: job.status });
    }
    if (req.method === "GET") return serveStatic(req, res, path);
    return sendText(res, 405, "Method not allowed");
  } catch (e) {
    console.error(e);
    if (!res.headersSent) sendJson(res, 500, { error: e.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Phase 0 interface: http://localhost:${PORT} (local only, 127.0.0.1)`);
  console.log(`Remotion Studio (live preview) is separate: run "npm start" in phase0/ → http://localhost:3000`);
});
