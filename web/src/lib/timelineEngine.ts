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
  const lines = splitPromptLines(params.prompt);
  const safeLines = lines.length ? lines : ["Stop scrolling.", "Watch how this works.", "Comment LINK below."];
  const dim = ASPECT_DIMENSIONS[params.aspect];

  let scenes: Scene[] = [];

  if (params.hasRawVideo) {
    const hookEnd = Math.round(durationFrames * 0.2);
    const outroStart = Math.round(durationFrames * 0.85);
    const transcriptLines = params.transcriptText ? splitPromptLines(params.transcriptText) : [];
    let middleLines =
      transcriptLines.length >= 2
        ? transcriptLines.slice(0, 3)
        : safeLines.length >= 3
          ? safeLines.slice(1, -1)
          : [safeLines[0]];
    if (!params.enforceKineticMiddles && middleLines.length < 2) {
      const sourceText = (params.transcriptText && params.transcriptText.trim()) || params.prompt;
      const clauses = sourceText
        .split(/[.,;!?\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (clauses.length >= 2) {
        middleLines = clauses.slice(0, 3);
      } else {
        const allWords = sourceText.split(/\s+/).filter(Boolean);
        if (allWords.length >= 8) {
          const third = Math.ceil(allWords.length / 3);
          middleLines = [
            allWords.slice(0, third).join(" "),
            allWords.slice(third, third * 2).join(" "),
            allWords.slice(third * 2).join(" "),
          ].filter(Boolean);
        } else {
          middleLines = ["Core Message", "Visual Engagement", "Key Takeaway"];
        }
      }
    }
    const m = middleLines.length;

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

    middleLines.forEach((line, i) => {
      const startFrame = Math.round(hookEnd + ((outroStart - hookEnd) * i) / m);
      const endFrame = Math.round(hookEnd + ((outroStart - hookEnd) * (i + 1)) / m);
      const words = line.split(/\s+/).filter(Boolean);
      const splitAt = Math.min(4, Math.max(2, Math.ceil(words.length / 2)));
      const shortHeadline = words.slice(0, splitAt).join(" ");
      const subhead = words.length > splitAt ? words.slice(splitAt).join(" ") : "";
      scenes.push({
        id: `s${i + 2}-${params.enforceKineticMiddles ? "kinetic" : "card"}-${Date.now()}`,
        beat: i === 0 ? "workflow" : "bridge",
        kind: params.enforceKineticMiddles ? "kinetic" : "speaker",
        startFrame,
        endFrame,
        props: {
          headline: shortHeadline,
          subhead,
          videoStartSec: +(0.2 * targetSec + (startFrame - hookEnd) / fps).toFixed(2),
          videoEndSec: +(0.2 * targetSec + (endFrame - hookEnd) / fps).toFixed(2),
        },
        audio: { source: "camera", tempo: 1 },
        sfx: [{ kind: "pop", frame: startFrame }],
      });
    });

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

  const spokenText = (params.transcriptText && params.transcriptText.trim()) || params.prompt;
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
            : 'Every middle scene (2 to 3 scenes) MUST be kind "speaker" (a clean centered card with a punchy 2-4 word "headline" AND a 2-5 word "subhead" summarizing the key takeaway — matching the reference cards). Never use "kinetic" or "video_clip" in the middle.'
        }`
      : 'No raw video was uploaded: NEVER use "video_clip" or "kinetic". Use speaker, browser_product_card, terminal_command_card, checklist_progress_card, showcase_grid_card, and comment_to_dm_card.',
    `Style summary: ${params.styleDNA.name} (${params.styleDNA.source?.notes || ""})`,
    params.transcriptText
      ? `Spoken transcript from the raw video audio (keep script faithful to what the speaker says and build visual beat cards summarizing their key points): ${params.transcriptText}`
      : null,
    `User prompt: ${params.prompt}`,
  ]
    .filter(Boolean)
    .join("\n");

  for (const model of ["gemini-3.5-flash-lite", "gemini-2.5-flash", "gemini-2.0-flash"]) {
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
        if (kind === "video_clip" || kind === "kinetic") {
          props.videoStartSec = +(
            typeof s.videoStartSec === "number" ? s.videoStartSec : (startFrame / fps)
          ).toFixed(2);
          props.videoEndSec = +(
            typeof s.videoEndSec === "number" ? s.videoEndSec : (endFrame / fps)
          ).toFixed(2);
        }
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

    for (const model of ["gemini-3.5-flash-lite", "gemini-2.5-flash", "gemini-2.0-flash"]) {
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
