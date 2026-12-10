import type {
  AspectRatioKey,
  Beat,
  CaptionCue,
  EditRhythm,
  ProjectTimeline,
  Scene,
  SceneKind,
  StyleDNA,
} from "../types/reel";
import { ASPECT_DIMENSIONS, STYLE_PRESETS } from "../data/presets";

export function splitPromptLines(scriptText: string): string[] {
  const segments: string[] = [];
  for (const line of String(scriptText || "").split("\n")) {
    for (const part of line.split(/(?<=[.!?])\s+/)) {
      const s = part.trim();
      if (s) segments.push(s);
      if (segments.length >= 6) return segments;
    }
  }
  return segments;
}

export function buildCaptionsFromScript(
  scriptText: string,
  durationFrames: number,
  preserveEmphasisWords?: Set<string>
): CaptionCue[] {
  const words = String(scriptText || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return [];
  const total = Math.max(30, durationFrames);
  const per = total / words.length;
  return words.map((word, i) => {
    const startFrame = Math.floor(i * per);
    const endFrame = Math.max(startFrame + 1, Math.min(total, Math.floor((i + 1) * per)));
    const emphasis = preserveEmphasisWords
      ? preserveEmphasisWords.has(`${i}:${word}`)
      : i % 4 === 3;
    return { word, startFrame, endFrame, emphasis };
  });
}

export function parseSrtOrWhisper(raw: string, fps = 30): CaptionCue[] | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Whisper JSON: { segments: [{ words: [{ word, start, end }] }] } or CaptionCue[]
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        const cues = parsed
          .filter((c) => c && typeof c.word === "string" && typeof c.startFrame === "number")
          .map((c) => ({
            word: String(c.word).trim(),
            startFrame: Math.max(0, Math.round(c.startFrame)),
            endFrame: Math.max(1, Math.round(c.endFrame ?? c.startFrame + 12)),
            emphasis: Boolean(c.emphasis),
          }));
        return cues.length ? cues : null;
      }
      const words: CaptionCue[] = [];
      for (const seg of parsed.segments || []) {
        for (const w of seg.words || []) {
          const word = String(w.word || "").trim();
          if (!word) continue;
          const startFrame = Math.max(0, Math.round(Number(w.start || 0) * fps));
          const endFrame = Math.max(startFrame + 1, Math.round(Number(w.end || 0.4) * fps));
          words.push({ word, startFrame, endFrame, emphasis: words.length % 4 === 3 });
        }
      }
      return words.length ? words : null;
    } catch {
      return null;
    }
  }

  // SRT format
  const blocks = trimmed.split(/\r?\n\r?\n+/);
  const cues: CaptionCue[] = [];
  const toSec = (ts: string) => {
    const m = ts.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
    if (!m) return 0;
    return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000;
  };
  for (const b of blocks) {
    const lines = b.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const tsLine = lines.find((l) => l.includes("-->"));
    if (!tsLine) continue;
    const [a, c] = tsLine.split("-->");
    const s = toSec(a);
    const e = Math.max(s + 0.2, toSec(c));
    const text = lines.slice(lines.indexOf(tsLine) + 1).join(" ");
    const words = text.split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    const per = ((e - s) * fps) / words.length;
    words.forEach((w, idx) => {
      const startFrame = Math.round(s * fps + idx * per);
      const endFrame = Math.max(startFrame + 1, Math.round(s * fps + (idx + 1) * per));
      cues.push({ word: w, startFrame, endFrame, emphasis: cues.length % 4 === 3 });
    });
  }
  return cues.length ? cues : null;
}

export function recalibrateSceneFrames(scenes: Scene[], totalFrames: number): Scene[] {
  if (scenes.length === 0) return [];
  const currentTotal = scenes.reduce((acc, s) => acc + Math.max(15, s.endFrame - s.startFrame), 0);
  let cursor = 0;
  return scenes.map((s, idx) => {
    const len = Math.max(15, s.endFrame - s.startFrame);
    const scaled =
      idx === scenes.length - 1
        ? totalFrames - cursor
        : Math.max(15, Math.round((len / currentTotal) * totalFrames));
    const next: Scene = {
      ...s,
      startFrame: cursor,
      endFrame: cursor + scaled,
    };
    cursor += scaled;
    return next;
  });
}

export function defaultPropsForKind(kind: SceneKind): Record<string, any> {
  switch (kind) {
    case "speaker":
      return { headline: "Stop paying to launch.", subhead: "One prompt. Full workflow." };
    case "video_clip":
      return { headline: "Opening hook", subhead: "", videoStartSec: 0, videoEndSec: 5 };
    case "kinetic":
      return { headline: "Giant kinetic captions over your footage", subhead: "", videoStartSec: 5, videoEndSec: 18 };
    case "image_card":
      return { headline: "Show the real proof", subhead: "High-impact visual frame", imageSrc: "" };
    case "browser_product_card":
      return {
        url: "yourproduct.com",
        title: "Your Product Name",
        statPills: [
          { label: "faster", value: "10x" },
          { label: "setup", value: "2 min" },
        ],
        ctaLabel: "Try it free",
        cursor: { x: 540, y: 980, clickFrame: 60 },
      };
    case "terminal_command_card":
      return {
        prompt: "npx create-reel --style reference.mp4",
        badges: ["zero timeline", "30fps H.264"],
        logLines: ["✓ Extracted StyleDNA", "✓ Synced word captions", "✓ Ready to export"],
      };
    case "checklist_progress_card":
      return {
        title: "Launch Checklist",
        progressPct: 100,
        rows: [
          { label: "Match reference style", done: true, count: 1 },
          { label: "Sync word captions", done: true, count: 24 },
          { label: "Check IG safe zones", done: true },
        ],
      };
    case "showcase_grid_card":
      return {
        title: "Results Verified",
        stats: [
          { label: "Total Sites", value: 237, suffix: "" },
          { label: "Time Saved", value: 14, suffix: "h" },
        ],
        tags: ["no watermark", "9:16 ready"],
      };
    case "comment_to_dm_card":
      return {
        keyword: "REEL",
        prompt: "Comment below and I'll send you the exact setup.",
        dmText: "Sent! Check your DMs for the link.",
        handle: "@yourhandle",
      };
    default:
      return { headline: "Custom Beat", subhead: "" };
  }
}

const META_PROMPT_RE =
  /^(make|create|build|generate|edit|match|use)\b.*\b(reel|style\s*reference|reference\s*reel|style|template|antigravity)\b/i;

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "your", "yours", "have", "has",
  "had", "will", "what", "when", "where", "how", "why", "who", "most", "more", "very", "just",
  "take", "look", "make", "reel", "style", "reference", "video", "using", "about", "there",
  "their", "they", "them", "been", "were", "was", "are", "you", "here", "name", "mine",
  "should", "would", "could", "used", "keep", "stay", "sure", "many", "some", "all", "not",
  "but", "also", "too", "like", "really", "then", "than", "out", "now", "get", "got", "one",
  "two", "each", "only", "much", "such", "own", "any", "can", "may", "our", "its", "her", "his",
]);

function isMetaInstruction(line: string): boolean {
  const s = line.trim();
  if (!s) return true;
  if (META_PROMPT_RE.test(s)) return true;
  if (/\bmatch(ing)?\s+(the\s+)?style\s+reference\b/i.test(s)) return true;
  return false;
}

function toTitleCase(s: string): string {
  return s.replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

function cleanCardPhrase(raw: string, fallback: string): string {
  const trimmed = raw
    .replace(/^(this is|here is|and|so|but|well)\s+(the\s+)?/i, "")
    .replace(/[.!?,;:]+$/, "")
    .trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  while (words.length > 2 && STOP_WORDS.has(words[words.length - 1].toLowerCase())) {
    words.pop();
  }
  const candidate = words.slice(0, 5).join(" ");
  return candidate.split(/\s+/).length >= 2 ? toTitleCase(candidate) : fallback;
}

function extractDomainKeywordTags(text: string): string[] {
  const words = text
    .replace(/[^\w\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w.toLowerCase()));
  const unique: string[] = [];
  for (const w of words) {
    if (!unique.some((u) => u.toLowerCase() === w.toLowerCase())) {
      unique.push(w.toUpperCase() === w ? w : toTitleCase(w));
    }
    if (unique.length >= 6) break;
  }
  return unique;
}

function extractNumericStats(text: string, fallbackTags: string[]): { label: string; value: number; suffix?: string }[] {
  const found: { label: string; value: number; suffix?: string }[] = [];
  const regex = /(\d+(?:\.\d+)?)\s*(%|x|k|m|h|s|\+)?\s+([A-Za-z][A-Za-z-]{2,18})/gi;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null && found.length < 4) {
    const num = Math.round(Number(m[1]));
    if (!Number.isFinite(num) || num <= 0) continue;
    found.push({
      value: num,
      suffix: m[2] || "",
      label: toTitleCase(m[3]),
    });
  }
  if (found.length >= 2) return found;

  const t1 = fallbackTags[0] || "Organic";
  return [
    { value: 3, suffix: "x", label: "Higher Retention" },
    { value: 100, suffix: "%", label: `${t1} Signal` },
    { value: 30, suffix: "fps", label: "Sharp Motion" },
    { value: 5, suffix: "x", label: "Visual Clarity" },
  ];
}

function buildDistilledMiddleScenes(params: {
  prompt: string;
  transcriptText?: string | null;
  hasImage?: boolean;
  firstImageUrl?: string;
  enforceKineticMiddles: boolean;
  hookEnd: number;
  outroStart: number;
  targetSec: number;
  fps: number;
}): Scene[] {
  const {
    prompt,
    transcriptText,
    hasImage,
    firstImageUrl,
    enforceKineticMiddles,
    hookEnd,
    outroStart,
    targetSec,
    fps,
  } = params;

  const promptLines = splitPromptLines(prompt).filter((l) => !isMetaInstruction(l));
  const speechLines = transcriptText ? splitPromptLines(transcriptText).filter((l) => l.split(/\s+/).length >= 3) : [];
  const usableLines = promptLines.length > 0 ? promptLines : speechLines;
  const combinedSource = [...promptLines, ...speechLines].join(" ");
  const tags = extractDomainKeywordTags(combinedSource);
  const urlMatch = combinedSource.match(/((?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z]{2,})+(?:\/[^\s,]+)?)/i);

  const primaryTag = tags[0] || "Growth";
  const secondaryTag = tags[1] || "Retention";
  const headlineClean =
    promptLines[0]
      ? cleanCardPhrase(promptLines[0], `${primaryTag} Playbook`)
      : tags.length >= 2
        ? `${primaryTag} & ${secondaryTag}`
        : `Core ${primaryTag} Lever`;
  const isTechOrWorkflow = /\b(seo|ai|agent|prompt|code|repo|app|tool|workflow|hack|site|saas|script|build|api|traffic)\b/i.test(
    combinedSource
  );
  const commentMatch = combinedSource.match(/comment\s+["“]?([A-Z0-9_-]{2,16})["”]?/i);
  const stats = extractNumericStats(combinedSource, tags);

  const count = enforceKineticMiddles ? Math.min(3, Math.max(2, usableLines.length || 2)) : 3;
  const now = Date.now();
  const out: Scene[] = [];

  for (let i = 0; i < count; i++) {
    const startFrame = Math.round(hookEnd + ((outroStart - hookEnd) * i) / count);
    const endFrame = Math.round(hookEnd + ((outroStart - hookEnd) * (i + 1)) / count);
    const clipTime = {
      videoStartSec: +(0.2 * targetSec + (startFrame - hookEnd) / fps).toFixed(2),
      videoEndSec: +(0.2 * targetSec + (endFrame - hookEnd) / fps).toFixed(2),
    };

    if (enforceKineticMiddles) {
      const line = usableLines[i] || headlineClean;
      out.push({
        id: `s${i + 2}-kinetic-${now}`,
        beat: i === 0 ? "workflow" : "bridge",
        kind: "kinetic",
        startFrame,
        endFrame,
        props: { headline: line, subhead: "", ...clipTime },
        audio: { source: "camera", tempo: 1 },
        sfx: [{ kind: "pop", frame: startFrame }],
      });
      continue;
    }

    if (i === 0) {
      if (urlMatch) {
        out.push({
          id: `s2-product-${now}`,
          beat: "product",
          kind: "browser_product_card",
          startFrame,
          endFrame,
          props: {
            url: urlMatch[1].replace(/^https?:\/\//i, ""),
            title: headlineClean,
            statPills: stats.slice(0, 3).map((s) => ({ label: s.label, value: `${s.value}${s.suffix ?? ""}` })),
            ctaLabel: "Live Workflow",
            ...clipTime,
          },
          audio: { source: "camera", tempo: 1 },
          sfx: [{ kind: "pop", frame: startFrame }],
        });
      } else {
        const subWords =
          promptLines[1]
            ? cleanCardPhrase(promptLines[1], "What most creators miss")
            : tags.length >= 2
              ? `${tags[0]} · ${tags[1]} Strategy`
              : "Why this drives stronger results";
        out.push({
          id: `s2-core-${now}`,
          beat: "workflow",
          kind: "speaker",
          startFrame,
          endFrame,
          props: {
            headline: headlineClean,
            subhead: subWords,
            ...clipTime,
          },
          audio: { source: "camera", tempo: 1 },
          sfx: [{ kind: "pop", frame: startFrame }],
        });
      }
    } else if (i === 1) {
      if (hasImage && firstImageUrl) {
        out.push({
          id: `s3-visual-${now}`,
          beat: "workflow",
          kind: "image_card",
          startFrame,
          endFrame,
          props: {
            headline: tags[0] ? `${tags[0]} Proof` : "Visual Proof",
            subhead: tags.slice(0, 3).join(" · ") || "Key takeaway",
            imageDataUrl: firstImageUrl,
            ...clipTime,
          },
          audio: { source: "camera", tempo: 1 },
          sfx: [{ kind: "pop", frame: startFrame }],
        });
      } else if (isTechOrWorkflow && promptLines.length >= 2) {
        const stepLines = promptLines.slice(0, 3).map((l) => `✓ ${cleanCardPhrase(l, "Step Verified")}`);
        out.push({
          id: `s3-terminal-${now}`,
          beat: "workflow",
          kind: "terminal_command_card",
          startFrame,
          endFrame,
          props: {
            prompt: headlineClean.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
            badges: tags.slice(0, 2).length ? tags.slice(0, 2) : ["Automated", "Verified"],
            logLines: stepLines.length >= 2 ? stepLines : ["✓ Pattern identified", "✓ Executed cleanly", "✓ Ready to scale"],
            ...clipTime,
          },
          audio: { source: "camera", tempo: 1 },
          sfx: [{ kind: "typing", frame: startFrame }],
        });
      } else {
        const rows = [
          {
            label: promptLines[0]
              ? cleanCardPhrase(promptLines[0], "Capture Attention Early")
              : `${tags[0] || "Hook"} Signal Locked`,
            done: true,
            count: stats[0]?.value,
          },
          {
            label: promptLines[1]
              ? cleanCardPhrase(promptLines[1], "Compound Core Results")
              : `${tags[1] || "Traffic"} Optimization`,
            done: true,
          },
          {
            label: promptLines[2]
              ? cleanCardPhrase(promptLines[2], "Keep Retention High")
              : "Watch Till The End",
            done: true,
          },
        ];
        out.push({
          id: `s3-checklist-${now}`,
          beat: "workflow",
          kind: "checklist_progress_card",
          startFrame,
          endFrame,
          props: {
            title: `${primaryTag} Playbook`,
            progressPct: 100,
            rows,
            ...clipTime,
          },
          audio: { source: "camera", tempo: 1 },
          sfx: [{ kind: "pop", frame: startFrame }],
        });
      }
    } else {
      if (commentMatch) {
        out.push({
          id: `s4-dm-${now}`,
          beat: "bridge",
          kind: "comment_to_dm_card",
          startFrame,
          endFrame,
          props: {
            keyword: commentMatch[1].toUpperCase(),
            prompt: "Comment below for the full breakdown.",
            dmText: "Sent to your DMs!",
            handle: "@creator",
            ...clipTime,
          },
          audio: { source: "camera", tempo: 1 },
          sfx: [{ kind: "ding", frame: startFrame }],
        });
      } else {
        const cleanTags = tags.slice(0, 3);
        out.push({
          id: `s4-showcase-${now}`,
          beat: "bridge",
          kind: "showcase_grid_card",
          startFrame,
          endFrame,
          props: {
            title: `${primaryTag} Impact`,
            stats: stats.slice(0, 4),
            tags: cleanTags.length >= 2 ? cleanTags : ["High Signal", "Fast Execution", "Proven"],
            ...clipTime,
          },
          audio: { source: "camera", tempo: 1 },
          sfx: [{ kind: "ding", frame: startFrame }],
        });
      }
    }
  }
  return out;
}

export function buildDeterministicStoryboard(params: {
  prompt: string;
  rawDurationSec?: number;
  hasRawVideo: boolean;
  hasImage?: boolean;
  firstImageUrl?: string;
  enforceKineticMiddles: boolean;
  styleDNA: StyleDNA;
  editRhythm?: EditRhythm | null;
  aspect: AspectRatioKey;
  transcribedCaptions?: CaptionCue[] | null;
  transcriptText?: string | null;
}): { timeline: ProjectTimeline; planner: "simple" } {
  const fps = 30 as const;
  const targetSec = params.hasRawVideo
    ? Math.min(Math.max(8, params.rawDurationSec || 20), 27)
    : 18;
  const durationFrames = Math.round(targetSec * fps);
  const rawPromptLines = splitPromptLines(params.prompt).filter((l) => !isMetaInstruction(l));
  const speechLines = params.transcriptText ? splitPromptLines(params.transcriptText) : [];
  const lines = rawPromptLines.length > 0 ? rawPromptLines : speechLines;
  const safeLines = lines.length ? lines : ["Watch this workflow.", "See the breakdown.", "Follow for more."];
  const dim = ASPECT_DIMENSIONS[params.aspect];

  let scenes: Scene[] = [];

  if (params.hasRawVideo) {
    const hookEnd = Math.round(durationFrames * 0.2);
    const outroStart = Math.round(durationFrames * 0.85);

    scenes.push({
      id: `s1-hook-${Date.now()}`,
      beat: "hook",
      kind: "video_clip",
      startFrame: 0,
      endFrame: hookEnd,
      props: {
        headline: safeLines[0],
        subhead: "",
        videoStartSec: 0,
        videoEndSec: +(0.2 * targetSec).toFixed(2),
      },
      audio: { source: "camera", tempo: 1 },
      sfx: [{ kind: "whoosh", frame: 0 }],
    });

    scenes.push(
      ...buildDistilledMiddleScenes({
        prompt: params.prompt,
        transcriptText: params.transcriptText,
        hasImage: params.hasImage,
        firstImageUrl: params.firstImageUrl,
        enforceKineticMiddles: params.enforceKineticMiddles,
        hookEnd,
        outroStart,
        targetSec,
        fps,
      })
    );

    scenes.push({
      id: `s-outro-${Date.now()}`,
      beat: "cta",
      kind: "video_clip",
      startFrame: outroStart,
      endFrame: durationFrames,
      props: {
        headline: safeLines[safeLines.length - 1],
        subhead: "",
        videoStartSec: +(0.85 * targetSec).toFixed(2),
        videoEndSec: +targetSec.toFixed(2),
      },
      audio: { source: "camera", tempo: 1 },
      sfx: [{ kind: "notification", frame: outroStart }],
    });
  } else {
    const n = Math.min(5, Math.max(2, safeLines.length));
    const beats: Beat[] = ["hook", "product", "workflow", "bridge", "cta"];
    for (let i = 0; i < n; i++) {
      const startFrame = Math.round((i * durationFrames) / n);
      const endFrame = i === n - 1 ? durationFrames : Math.round(((i + 1) * durationFrames) / n);
      const line = safeLines[i] || safeLines[safeLines.length - 1];
      let kind: SceneKind = "speaker";
      let props: Record<string, any> = { headline: line, subhead: "" };

      if (i === 1 && params.hasImage && params.firstImageUrl) {
        kind = "image_card";
        props = { headline: line, subhead: "", imageDataUrl: params.firstImageUrl };
      } else if (i === n - 1 && n >= 3) {
        kind = "comment_to_dm_card";
        props = {
          keyword: "LINK",
          prompt: line,
          dmText: "Sent to your DMs!",
          handle: "@creator",
        };
      }

      scenes.push({
        id: `s${i + 1}-${Date.now()}`,
        beat: beats[Math.min(i, beats.length - 1)],
        kind,
        startFrame,
        endFrame,
        props,
        audio: { source: "camera", tempo: 1 },
        sfx: [{ kind: "pop", frame: startFrame }],
      });
    }
  }

  const spokenText =
    (params.transcriptText && params.transcriptText.trim()) ||
    (rawPromptLines.length > 0 ? rawPromptLines.join(" ") : safeLines.join(" "));
  const captions =
    params.transcribedCaptions && params.transcribedCaptions.length > 0
      ? params.transcribedCaptions
      : buildCaptionsFromScript(spokenText, durationFrames);

  const timeline: ProjectTimeline = {
    version: 1,
    id: `reel-${Date.now()}`,
    title: safeLines[0].slice(0, 80),
    fps,
    width: dim.width as any,
    height: dim.height as any,
    styleDNAId: params.styleDNA.name,
    durationFrames,
    scenes,
    captions,
    editRhythm: params.editRhythm ?? undefined,
    exports: [
      { aspect: params.aspect, width: dim.width, height: dim.height, codec: "h264", pixelFormat: "yuv420p" },
    ],
  };

  return { timeline, planner: "simple" };
}

export async function buildGeminiStoryboard(params: {
  apiKey: string;
  prompt: string;
  rawDurationSec: number;
  hasRawVideo: boolean;
  enforceKineticMiddles: boolean;
  styleDNA: StyleDNA;
  editRhythm?: EditRhythm | null;
  aspect: AspectRatioKey;
  transcribedCaptions?: CaptionCue[] | null;
  transcriptText?: string | null;
}): Promise<{ timeline: ProjectTimeline; planner: "gemini" } | null> {
  const fps = 30 as const;
  const targetSec = params.hasRawVideo ? Math.min(Math.max(8, params.rawDurationSec || 20), 27) : 18;
  const durationFrames = Math.round(targetSec * fps);
  const dim = ASPECT_DIMENSIONS[params.aspect];

  const instruction = [
    "You plan short vertical reels (9:16). Return STRICT JSON only.",
    'Shape: { "script": "spoken word-for-word script matching user prompt", "scenes": [ { "beat": "hook|product|workflow|bridge|cta", "kind": "video_clip|kinetic|speaker|browser_product_card|terminal_command_card|checklist_progress_card|showcase_grid_card|comment_to_dm_card", "headline": "short line max 8 words", "subhead": "optional short line", "videoStartSec": 0, "videoEndSec": 5, "props": {} } ] }',
    `Total reel length is ${targetSec.toFixed(1)}s. Plan 3 to 5 scenes splitting the time evenly.`,
    params.hasRawVideo
      ? `The user uploaded raw video (${targetSec.toFixed(1)}s). First and last scenes MUST be kind "video_clip". ${
          params.enforceKineticMiddles
            ? 'Every middle scene MUST be kind "kinetic" (full-bleed footage with giant kinetic captions).'
            : 'For middle scenes (2 to 3 scenes), build rich visual motion graphic cards matching the extracted StyleDNA palette — choose from "speaker", "checklist_progress_card", "showcase_grid_card", "terminal_command_card", "browser_product_card", or "comment_to_dm_card" with full structured props (stats/rows/logLines/headline/subhead) summarizing key points cleanly. NEVER copy broken transcript fragments verbatim onto cards, and NEVER output meta-instructions like "match style reference". Never use "kinetic" or "video_clip" in the middle.'
        }`
      : 'No raw video was uploaded: NEVER use "video_clip" or "kinetic". Use speaker, browser_product_card, terminal_command_card, checklist_progress_card, showcase_grid_card, and comment_to_dm_card.',
    `Style summary: ${params.styleDNA.name} (${params.styleDNA.source?.notes || ""})`,
    params.transcriptText
      ? `Spoken transcript from the raw video audio (keep script faithful to what the speaker says and build visual motion cards summarizing their key points): ${params.transcriptText}`
      : null,
    `User prompt: ${params.prompt}`,
  ]
    .filter(Boolean)
    .join("\n");

  for (const model of ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"]) {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 25000);
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          params.apiKey
        )}`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          signal: ctrl.signal,
          body: JSON.stringify({
            generationConfig: { responseMimeType: "application/json", temperature: 0.65 },
            contents: [{ role: "user", parts: [{ text: instruction }] }],
          }),
        }
      );
      if (!resp.ok) continue;
      const json = await resp.json();
      const text = (json.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || "").join("");
      if (!text.trim()) continue;
      const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
      const parsed = JSON.parse(cleaned);
      if (!parsed || typeof parsed.script !== "string" || !Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
        continue;
      }

      const n = Math.min(6, parsed.scenes.length);
      const scenes: Scene[] = parsed.scenes.slice(0, n).map((s: any, i: number) => {
        const startFrame = Math.round((i * durationFrames) / n);
        const endFrame = i === n - 1 ? durationFrames : Math.round(((i + 1) * durationFrames) / n);
        let kind: SceneKind = s.kind || "speaker";
        if (params.hasRawVideo) {
          if (i === 0 || i === n - 1) kind = "video_clip";
          else if (params.enforceKineticMiddles && (kind === "speaker" || kind === "image_card")) {
            kind = "kinetic";
          } else if (!params.enforceKineticMiddles && (kind === "kinetic" || kind === "video_clip")) {
            kind = "speaker";
          }
        } else if (kind === "video_clip" || kind === "kinetic") {
          kind = "speaker";
        }
        const defaults = defaultPropsForKind(kind);
        const rawProps = typeof s.props === "object" && s.props ? s.props : {};
        const props: Record<string, any> = {
          ...defaults,
          ...rawProps,
          headline: String(s.headline || defaults.headline || "Beat"),
          subhead: String(s.subhead || defaults.subhead || ""),
        };
        // Keep exact time offset in camera audio continuously across middle cards too
        props.videoStartSec = +(
          typeof s.videoStartSec === "number" ? s.videoStartSec : startFrame / fps
        ).toFixed(2);
        props.videoEndSec = +(
          typeof s.videoEndSec === "number" ? s.videoEndSec : endFrame / fps
        ).toFixed(2);
        return {
          id: `s${i + 1}-ai-${Date.now()}`,
          beat: ["hook", "product", "workflow", "bridge", "cta", "custom"].includes(s.beat)
            ? s.beat
            : i === 0
              ? "hook"
              : i === n - 1
                ? "cta"
                : "workflow",
          kind,
          startFrame,
          endFrame,
          props,
          audio: { source: "camera", tempo: 1 },
          sfx: [{ kind: "pop", frame: startFrame }],
        };
      });

      const captions =
        params.transcribedCaptions && params.transcribedCaptions.length > 0
          ? params.transcribedCaptions
          : buildCaptionsFromScript(params.transcriptText || parsed.script, durationFrames);
      const timeline: ProjectTimeline = {
        version: 1,
        id: `reel-${Date.now()}`,
        title: String(scenes[0]?.props?.headline || "AI Planned Reel").slice(0, 80),
        fps,
        width: dim.width as any,
        height: dim.height as any,
        styleDNAId: params.styleDNA.name,
        durationFrames,
        scenes,
        captions,
        editRhythm: params.editRhythm ?? undefined,
        exports: [
          { aspect: params.aspect, width: dim.width, height: dim.height, codec: "h264", pixelFormat: "yuv420p" },
        ],
      };
      return { timeline, planner: "gemini" };
    } catch {
      continue;
    } finally {
      window.clearTimeout(timer);
    }
  }
  return null;
}

export function applyAspectRatioToTimeline(
  timeline: ProjectTimeline,
  aspect: AspectRatioKey
): ProjectTimeline {
  const dim = ASPECT_DIMENSIONS[aspect];
  return {
    ...timeline,
    width: dim.width as any,
    height: dim.height as any,
    exports: [
      { aspect, width: dim.width, height: dim.height, codec: "h264", pixelFormat: "yuv420p" },
    ],
  };
}

export async function applyRevisionPatch(params: {
  instruction: string;
  styleDNA: StyleDNA;
  timeline: ProjectTimeline;
  geminiKey?: string | null;
}): Promise<{
  styleDNA: StyleDNA;
  timeline: ProjectTimeline;
  summary: string;
  source: "local" | "gemini";
}> {
  const text = params.instruction.trim();
  const lower = text.toLowerCase();
  const nextDna = structuredClone(params.styleDNA);
  const nextTimeline = structuredClone(params.timeline);
  const changes: string[] = [];

  // Deterministic instant JSON patches (SAAS-SPEC §12)
  if (lower.includes("banding") || lower.includes("dither")) {
    nextDna.backgroundEngine.kind = "radial_glow_dither";
    nextDna.backgroundEngine.dither = 0.08;
    changes.push("backgroundEngine.dither -> 0.08");
  }
  if (lower.includes("top") && lower.includes("caption")) {
    nextDna.captionStyle.position = "top";
    changes.push('captionStyle.position -> "top"');
  } else if (lower.includes("bottom") && lower.includes("caption")) {
    nextDna.captionStyle.position = "bottom";
    changes.push('captionStyle.position -> "bottom"');
  } else if (lower.includes("middle") && lower.includes("caption")) {
    nextDna.captionStyle.position = "middle";
    changes.push('captionStyle.position -> "middle"');
  }
  if (lower.includes("faster") || lower.includes("punchier") || lower.includes("snappier")) {
    nextDna.motionProfile.springStiffness = Math.min(450, nextDna.motionProfile.springStiffness + 70);
    nextDna.motionProfile.springDamping = Math.max(60, nextDna.motionProfile.springDamping - 15);
    nextDna.motionProfile.avgShotSeconds = Math.max(1.0, +(nextDna.motionProfile.avgShotSeconds * 0.8).toFixed(2));
    changes.push(`motionProfile.springStiffness -> ${nextDna.motionProfile.springStiffness}`);
  }
  if (lower.includes("slow") || lower.includes("calmer")) {
    nextDna.motionProfile.springStiffness = Math.max(80, nextDna.motionProfile.springStiffness - 45);
    nextDna.motionProfile.avgShotSeconds = Math.min(6.0, +(nextDna.motionProfile.avgShotSeconds * 1.2).toFixed(2));
    nextTimeline.scenes.forEach((s) => {
      if (s.beat === "bridge" || lower.includes("all")) {
        s.audio = { ...(s.audio ?? { source: "camera" }), tempo: 0.88 };
      }
    });
    changes.push("slowed bridge audio.tempo -> 0.88 & softened spring");
  }
  if (lower.includes("bigger caption") || lower.includes("larger caption")) {
    nextDna.captionStyle.fontSize = Math.min(92, (nextDna.captionStyle.fontSize ?? 56) + 10);
    changes.push(`captionStyle.fontSize -> ${nextDna.captionStyle.fontSize}px`);
  }
  if (lower.includes("smaller caption")) {
    nextDna.captionStyle.fontSize = Math.max(32, (nextDna.captionStyle.fontSize ?? 56) - 8);
    changes.push(`captionStyle.fontSize -> ${nextDna.captionStyle.fontSize}px`);
  }
  const hexMatch = text.match(/#[0-9a-fA-F]{6}/);
  if (hexMatch) {
    const hex = hexMatch[0].toUpperCase();
    nextDna.palette.accent = hex;
    nextDna.palette.accentGradient = [hex, nextDna.palette.highlight];
    nextDna.captionStyle.wordHighlight = hex;
    nextDna.backgroundEngine.glowColor = hex;
    changes.push(`palette.accent & wordHighlight -> ${hex}`);
  }
  for (const preset of STYLE_PRESETS) {
    if (lower.includes(preset.id.replace("-", " ")) || lower.includes(preset.dna.name.toLowerCase())) {
      const cloned = structuredClone(preset.dna);
      nextTimeline.styleDNAId = cloned.name;
      return {
        styleDNA: cloned,
        timeline: nextTimeline,
        summary: `Switched StyleDNA preset to ${cloned.name}`,
        source: "local",
      };
    }
  }

  if (changes.length > 0) {
    return {
      styleDNA: nextDna,
      timeline: nextTimeline,
      summary: changes.join(" · "),
      source: "local",
    };
  }

  // Fallback to Gemini JSON Patch when BYOK key is available
  if (params.geminiKey && params.geminiKey.trim().length >= 20) {
    const prompt = [
      "You are a JSON patch assistant for a Remotion reel engine. Return STRICT JSON only.",
      'Return: { "summary": "short 1-line explanation", "styleDNA": { partial StyleDNA fields to override }, "sceneUpdates": [ { "index": 0, "headline": "...", "subhead": "..." } ] }',
      `Current StyleDNA: ${JSON.stringify({
        palette: nextDna.palette,
        captionStyle: nextDna.captionStyle,
        speakerFraming: nextDna.speakerFraming,
        backgroundEngine: nextDna.backgroundEngine,
        motionProfile: nextDna.motionProfile,
      })}`,
      `Scenes: ${JSON.stringify(
        nextTimeline.scenes.map((s, index) => ({
          index,
          beat: s.beat,
          kind: s.kind,
          headline: s.props.headline,
          subhead: s.props.subhead,
        }))
      )}`,
      `User revision request: ${text}`,
    ].join("\n");

    for (const model of ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"]) {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 25000);
      try {
        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
            params.geminiKey.trim()
          )}`,
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            signal: ctrl.signal,
            body: JSON.stringify({
              generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
              contents: [{ role: "user", parts: [{ text: prompt }] }],
            }),
          }
        );
        if (!resp.ok) continue;
        const json = await resp.json();
        const rawText = (json.candidates?.[0]?.content?.parts || [])
          .map((p: any) => p.text || "")
          .join("");
        const cleaned = rawText.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
        const patch = JSON.parse(cleaned);
        if (patch.styleDNA) {
          if (patch.styleDNA.palette) Object.assign(nextDna.palette, patch.styleDNA.palette);
          if (patch.styleDNA.captionStyle) {
            Object.assign(nextDna.captionStyle, patch.styleDNA.captionStyle);
          }
          if (patch.styleDNA.speakerFraming) {
            Object.assign(nextDna.speakerFraming, patch.styleDNA.speakerFraming);
          }
          if (patch.styleDNA.backgroundEngine) {
            Object.assign(nextDna.backgroundEngine, patch.styleDNA.backgroundEngine);
          }
          if (patch.styleDNA.motionProfile) {
            Object.assign(nextDna.motionProfile, patch.styleDNA.motionProfile);
          }
        }
        if (Array.isArray(patch.sceneUpdates)) {
          for (const u of patch.sceneUpdates) {
            const sc = nextTimeline.scenes[u.index];
            if (sc) {
              if (typeof u.headline === "string") sc.props.headline = u.headline;
              if (typeof u.subhead === "string") sc.props.subhead = u.subhead;
            }
          }
        }
        return {
          styleDNA: nextDna,
          timeline: nextTimeline,
          summary: String(patch.summary || "Applied AI revision patch."),
          source: "gemini",
        };
      } catch {
        continue;
      } finally {
        window.clearTimeout(timer);
      }
    }
  }

  return {
    styleDNA: nextDna,
    timeline: nextTimeline,
    summary:
      'No built-in shortcut matched that phrasing — try "fix banding", "captions on top", "faster", "accent #FF3D8B", or add a Gemini key for open-ended AI patches.',
    source: "local",
  };
}
