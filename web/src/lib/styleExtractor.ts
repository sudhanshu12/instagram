import type {
  EditRhythm,
  MergeConfig,
  StyleDNA,
  StyleReferenceItem,
  TokenGroupKey,
} from "../types/reel";
import { STYLE_PRESETS } from "../data/presets";

const HEX6 = /^#[0-9a-fA-F]{6}$/;
const SAFE_FONTS = new Set([
  "Inter",
  "Georgia",
  "Courier New",
  "Arial",
  "JetBrains Mono",
  "Space Grotesk",
  "system-ui",
  "sans-serif",
  "serif",
  "monospace",
]);

function isHex(v: unknown): v is string {
  return typeof v === "string" && HEX6.test(v);
}

function clampNum(v: unknown, lo: number, hi: number, dflt: number): number {
  const n = typeof v === "number" && Number.isFinite(v) ? v : dflt;
  return Math.min(hi, Math.max(lo, n));
}

function clampInt(v: unknown, lo: number, hi: number, dflt: number): number {
  return Math.round(clampNum(v, lo, hi, dflt));
}

function sanitizeFont(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const v = value.trim();
  if (SAFE_FONTS.has(v)) return v;
  const lower = v.toLowerCase();
  if (lower.includes("mono") || lower.includes("courier") || lower.includes("jetbrains")) {
    return "JetBrains Mono";
  }
  if (lower.includes("serif") || lower.includes("georgia")) return "Georgia";
  if (lower.includes("grotesk")) return "Space Grotesk";
  return fallback;
}

export function rgbToHex(rgb: [number, number, number]): string {
  return (
    "#" +
    rgb
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

function snap4(v: number): number {
  return Math.round(v / 4) * 4;
}

function snapRgb(rgb: [number, number, number]): [number, number, number] {
  return [snap4(rgb[0]), snap4(rgb[1]), snap4(rgb[2])];
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function lumaOf([r, g, b]: [number, number, number]): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function satOf([r, g, b]: [number, number, number]): number {
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  return mx === 0 ? 0 : (mx - mn) / mx;
}

function hueOf([r, g, b]: [number, number, number]): number {
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  if (mx === mn) return 0;
  const d = mx - mn;
  let h = 0;
  if (mx === r) h = ((g - b) / d) % 6;
  else if (mx === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  return h < 0 ? h + 360 : h;
}

function hueName(h: number): string {
  if (h < 15 || h >= 345) return "red";
  if (h < 45) return "orange";
  if (h < 70) return "yellow";
  if (h < 160) return "green";
  if (h < 200) return "teal";
  if (h < 250) return "blue";
  if (h < 290) return "purple";
  return "pink";
}

export function validateStyleDNA(obj: any): { dna: StyleDNA; summary: string | null } | null {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;
  const raw = obj.dna ?? obj;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const summary =
    typeof obj.summary === "string" && obj.summary.trim() ? obj.summary.trim().slice(0, 300) : null;

  const p = raw.palette;
  if (!p || typeof p !== "object") return null;
  for (const k of ["background", "text", "mutedText", "accent", "hairline"]) {
    if (!isHex(p[k])) return null;
  }
  const grad: [string, string] =
    Array.isArray(p.accentGradient) && p.accentGradient.length >= 2 && p.accentGradient.every(isHex)
      ? [p.accentGradient[0], p.accentGradient[1]]
      : [p.accent, isHex(p.highlight) ? p.highlight : p.accent];

  const t = raw.typography ?? {};
  const c = raw.captionStyle ?? {};
  const sf = raw.speakerFraming ?? {};
  const be = raw.backgroundEngine ?? {};
  const mp = raw.motionProfile ?? {};

  const position = ["bottom", "middle", "top"].includes(c.position) ? c.position : "bottom";
  const framingKind = ["rounded_card", "cutout", "split_screen", "overlay"].includes(sf.kind)
    ? sf.kind
    : "rounded_card";
  const bgKind = ["radial_glow_dither", "grain", "torn_paper", "flat"].includes(be.kind)
    ? be.kind
    : "radial_glow_dither";

  const dna: StyleDNA = {
    version: 1,
    name: typeof raw.name === "string" && raw.name.trim() ? raw.name.trim().slice(0, 80) : "Reference Style",
    palette: {
      background: p.background,
      surface: isHex(p.surface) ? p.surface : p.background,
      text: p.text,
      mutedText: p.mutedText,
      accent: p.accent,
      accentGradient: grad,
      hairline: p.hairline,
      highlight: isHex(p.highlight) ? p.highlight : p.accent,
      danger: isHex(p.danger) ? p.danger : "#FF5555",
    },
    typography: {
      headlineFont: sanitizeFont(t.headlineFont, "Inter"),
      bodyFont: sanitizeFont(t.bodyFont, "Inter"),
      monoFont: sanitizeFont(t.monoFont, "JetBrains Mono"),
      headlineWeight: clampInt(t.headlineWeight, 400, 900, 800),
      bodyWeight: clampInt(t.bodyWeight, 400, 700, 500),
      letterSpacing: clampNum(t.letterSpacing, -0.1, 0.1, -0.02),
    },
    captionStyle: {
      position,
      fontSize: clampInt(c.fontSize, 24, 96, 56),
      safeZonePx: {
        top: clampInt(c.safeZonePx?.top, 0, 400, 80),
        bottom: clampInt(c.safeZonePx?.bottom, 0, 400, 140),
        left: clampInt(c.safeZonePx?.left, 0, 400, 48),
        right: clampInt(c.safeZonePx?.right, 0, 400, 48),
      },
      scrim: typeof c.scrim === "boolean" ? c.scrim : true,
      wordHighlight: isHex(c.wordHighlight) ? c.wordHighlight : p.accent,
      maxWordsPerLine: clampInt(c.maxWordsPerLine, 1, 6, 3),
    },
    speakerFraming: {
      kind: framingKind,
      borderRadius: clampInt(sf.borderRadius, 0, 64, 28),
      borderWidth: clampInt(sf.borderWidth, 0, 4, 1),
      rimLight: typeof sf.rimLight === "boolean" ? sf.rimLight : true,
    },
    backgroundEngine: {
      kind: bgKind,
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
      notes: summary || "Extracted from reference media.",
    },
  };
  return { dna, summary };
}

interface FrameStyleHints {
  borderColor?: [number, number, number];
  cardSurfaceColor?: [number, number, number];
  captionAccentColor?: [number, number, number];
  preferredMiddleKind?: "kinetic" | "speaker";
  detectedCaptionPosition?: "top" | "bottom";
  detectedLightText?: boolean;
}

function dominantFromPixels(pts: [number, number, number][]): [number, number, number] | undefined {
  if (!pts.length) return undefined;
  const clusters = new Map<string, { count: number; sr: number; sg: number; sb: number }>();
  for (const [r, g, b] of pts) {
    const key = `${r >> 4},${g >> 4},${b >> 4}`;
    let c = clusters.get(key);
    if (!c) {
      c = { count: 0, sr: 0, sg: 0, sb: 0 };
      clusters.set(key, c);
    }
    c.count++;
    c.sr += r;
    c.sg += g;
    c.sb += b;
  }
  const top = [...clusters.values()].sort((a, b) => b.count - a.count)[0];
  if (!top) return undefined;
  return snapRgb([top.sr / top.count, top.sg / top.count, top.sb / top.count]);
}

function analyzePixelsToDNA(
  pixels: [number, number, number][],
  durationSec: number,
  cutFractions: number[],
  name: string,
  hints: FrameStyleHints = {}
): { dna: StyleDNA; summary: string; preferredMiddleKind: "kinetic" | "speaker" } {
  const n = Math.max(1, pixels.length);
  const clusters = new Map<string, { count: number; sr: number; sg: number; sb: number }>();

  for (const [r, g, b] of pixels) {
    const key = `${r >> 5},${g >> 5},${b >> 5}`;
    let c = clusters.get(key);
    if (!c) {
      c = { count: 0, sr: 0, sg: 0, sb: 0 };
      clusters.set(key, c);
    }
    c.count++;
    c.sr += r;
    c.sg += g;
    c.sb += b;
  }

  const list = [...clusters.values()].map((c) => ({
    count: c.count,
    mean: [c.sr / c.count, c.sg / c.count, c.sb / c.count] as [number, number, number],
  }));
  const frequent = list.filter((c) => c.count >= n * 0.003);
  const poolList = frequent.length ? frequent : list;
  const byCount = [...poolList].sort((a, b) => b.count - a.count);

  const background = hints.borderColor ?? snapRgb(byCount[0]?.mean ?? [11, 11, 16]);
  const bgLuma = lumaOf(background);
  // Only treat genuinely bright paper/cream backdrops (>165) as light editorial;
  // mid-tone slate (#757C82) and dark backdrops use crisp white captions.
  const isLight = bgLuma > 165 && !hints.detectedLightText;

  const neutral = poolList.filter((c) => satOf(c.mean) < 0.35);
  const textPool = neutral.length ? neutral : poolList;
  const text: [number, number, number] = isLight
    ? snapRgb([...textPool].sort((a, b) => lumaOf(a.mean) - lumaOf(b.mean))[0]?.mean ?? [24, 24, 27])
    : hints.detectedLightText || bgLuma >= 85
      ? [255, 255, 255]
      : snapRgb([...textPool].sort((a, b) => lumaOf(b.mean) - lumaOf(a.mean))[0]?.mean ?? [245, 245, 247]);

  let accent: [number, number, number] | null = null;
  let highlight: [number, number, number] | null = null;

  const boostContrast = (rgb: [number, number, number]): [number, number, number] => {
    const l = lumaOf(rgb);
    if (!isLight && l < 115) {
      const t = Math.min(0.65, (145 - l) / Math.max(1, 255 - l));
      return snapRgb(mixRgb(rgb, [255, 255, 255], t));
    }
    if (isLight && l > 155) {
      const t = Math.min(0.55, (l - 125) / Math.max(1, l));
      return snapRgb(mixRgb(rgb, [0, 0, 0], t));
    }
    return rgb;
  };

  for (const minSat of [0.55, 0.4, 0.25]) {
    const satClusters = poolList
      .filter((c) => {
        const l = lumaOf(c.mean);
        const s = satOf(c.mean);
        return s > minSat && (isLight ? l >= 30 && l <= 185 : l >= 70 && l <= 235);
      })
      .sort((a, b) => {
        const scoreA = Math.pow(satOf(a.mean), 2) * Math.abs(lumaOf(a.mean) - bgLuma) * Math.log(a.count + 2);
        const scoreB = Math.pow(satOf(b.mean), 2) * Math.abs(lumaOf(b.mean) - bgLuma) * Math.log(b.count + 2);
        return scoreB - scoreA;
      });
    if (satClusters.length > 0) {
      accent = boostContrast(snapRgb(satClusters[0].mean));
      const second = satClusters.find((c) => {
        const dh = Math.abs(hueOf(c.mean) - hueOf(accent!));
        return dh > 35 && dh < 325 && Math.abs(lumaOf(c.mean) - bgLuma) >= 65;
      });
      if (second) highlight = boostContrast(snapRgb(second.mean));
      break;
    }
  }

  if (hints.captionAccentColor) {
    accent = hints.captionAccentColor;
    highlight = hints.captionAccentColor;
  }

  if (!accent) {
    accent = boostContrast(
      snapRgb([...poolList].sort((a, b) => satOf(b.mean) - satOf(a.mean))[0]?.mean ?? [124, 92, 255])
    );
  }
  const accentDist = Math.hypot(
    accent[0] - background[0],
    accent[1] - background[1],
    accent[2] - background[2]
  );
  if (accentDist < 55) {
    accent = isLight ? [180, 83, 9] : [124, 92, 255];
  }
  if (!highlight) {
    highlight = isLight
      ? snapRgb(mixRgb(accent, [20, 20, 20], 0.25))
      : snapRgb(mixRgb(accent, [255, 224, 110], 0.55));
  }

  const cutsPerSec = cutFractions.length / Math.max(1, durationSec);
  const pace = cutsPerSec < 0.22 ? "slow" : cutsPerSec <= 0.75 ? "medium" : "fast";
  const avgShotSeconds = Number(
    Math.min(10, Math.max(0.5, durationSec / Math.max(cutFractions.length + 1, 1))).toFixed(2)
  );

  const surface = hints.cardSurfaceColor ?? snapRgb(mixRgb(background, isLight ? [255, 255, 255] : [16, 16, 22], hints.preferredMiddleKind === "speaker" ? 0.85 : 0.25));
  const mutedText = snapRgb(mixRgb(text, surface, 0.38));
  const hairline = snapRgb(mixRgb(background, text, 0.16));

  const accentLuma = lumaOf(accent);
  const accentSat = satOf(accent);
  const accentDesc =
    accentSat < 0.15
      ? "neutral"
      : `${accentLuma < 90 ? "deep " : accentLuma > 160 ? "bright " : ""}${hueName(hueOf(accent))}`;
  const bgDesc =
    bgLuma > 220 ? "near-white" : bgLuma > 180 ? "light" : bgLuma < 70 ? "dark" : "mid-tone";
  const paceWord = pace === "slow" ? "calm" : pace === "fast" ? "fast-cut" : "studio";
  const brightWord = bgLuma > 200 ? "Bright" : bgLuma < 70 ? "Dark" : "Balanced";
  const middleMode = hints.preferredMiddleKind ?? "kinetic";
  const capPos = hints.detectedCaptionPosition ?? (pace === "fast" ? "middle" : "bottom");

  const summary = `${brightWord} ${paceWord} look — ${bgDesc} background, ${accentDesc} accents, ${
    isLight ? "dark" : "light"
  } ${capPos} captions, ${middleMode === "speaker" ? "card middles" : "kinetic footage"} (${cutFractions.length} cuts, ~${avgShotSeconds}s avg shot).`;

  const dna: StyleDNA = {
    version: 1,
    name,
    source: {
      kind: "reference_upload",
      extractedAt: new Date().toISOString(),
      notes: summary,
      preferredMiddleKind: middleMode,
    },
    palette: {
      background: rgbToHex(background),
      surface: rgbToHex(surface),
      text: rgbToHex(text),
      mutedText: rgbToHex(mutedText),
      accent: rgbToHex(accent),
      accentGradient: [rgbToHex(accent), rgbToHex(highlight)],
      hairline: rgbToHex(hairline),
      highlight: rgbToHex(highlight),
      danger: "#FF5555",
    },
    typography: {
      headlineFont: isLight ? "Georgia" : "Inter",
      bodyFont: isLight ? "Georgia" : "Inter",
      monoFont: "JetBrains Mono",
      headlineWeight: isLight ? 700 : 800,
      bodyWeight: isLight ? 400 : 500,
      letterSpacing: -0.02,
    },
    captionStyle: {
      position: capPos,
      fontSize: capPos === "top" ? 42 : 56,
      safeZonePx: {
        top: capPos === "top" ? 5 : 80,
        bottom: 140,
        left: 48,
        right: 48,
      },
      scrim: !isLight && middleMode !== "speaker",
      wordHighlight: hints.captionAccentColor
        ? rgbToHex(hints.captionAccentColor)
        : !isLight && accentLuma < 175
          ? rgbToHex(highlight)
          : rgbToHex(accent),
      maxWordsPerLine: capPos === "top" ? 1 : 3,
    },
    speakerFraming: {
      kind: middleMode === "speaker" ? "rounded_card" : pace === "fast" ? "overlay" : "rounded_card",
      borderRadius: pace === "fast" ? 20 : 28,
      borderWidth: middleMode === "speaker" ? 0 : 1,
      rimLight: middleMode !== "speaker" && !isLight,
    },
    backgroundEngine: {
      kind: isLight ? "grain" : middleMode === "speaker" ? "flat" : "radial_glow_dither",
      glowColor: rgbToHex(accent),
      glowOpacity: isLight ? 0.25 : 0.45,
      dither: 0.05,
      grain: isLight ? 0.03 : 0,
    },
    motionProfile: {
      springDamping: pace === "fast" ? 80 : 110,
      springStiffness: pace === "fast" ? 300 : pace === "medium" ? 210 : 150,
      avgShotSeconds,
      specularSweep: middleMode !== "speaker",
      underlineReveal: middleMode !== "speaker",
    },
    sfxVibe: isLight ? "editorial" : "tech",
  };

  return { dna, summary, preferredMiddleKind: middleMode };
}

function seekVideo(video: HTMLVideoElement, timeSec: number): Promise<void> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      cleanup();
      resolve();
    }, 1500);
    const onSeeked = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      resolve();
    };
    const cleanup = () => {
      window.clearTimeout(timer);
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onError);
    };
    video.addEventListener("seeked", onSeeked);
    video.addEventListener("error", onError);
    try {
      video.currentTime = Math.max(0, timeSec);
    } catch {
      cleanup();
      resolve();
    }
  });
}

export async function extractStyleFromVideoFile(
  file: File,
  geminiKey?: string | null
): Promise<StyleReferenceItem> {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.src = url;
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";

  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(`Timed out reading video metadata for ${file.name}`));
    }, 8000);
    video.onloadedmetadata = () => {
      window.clearTimeout(timer);
      resolve();
    };
    video.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error(`Browser cannot decode ${file.name} (try H.264 MP4/M4V)`));
    };
  });

  const durationSec = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 10;
  const vw = video.videoWidth || 1080;
  const vh = video.videoHeight || 1920;

  // Sample 12 evenly spaced frames at 96x96 (~2-3s total) so small caption words are captured
  const sampleCount = 12;
  const GRID = 96;
  const smallCanvas = document.createElement("canvas");
  smallCanvas.width = GRID;
  smallCanvas.height = GRID;
  const smallCtx = smallCanvas.getContext("2d", { willReadFrequently: true })!;

  const thumbW = 180;
  const thumbH = Math.max(100, Math.round((180 * vh) / Math.max(1, vw)));
  const thumbCanvas = document.createElement("canvas");
  thumbCanvas.width = thumbW;
  thumbCanvas.height = thumbH;
  const thumbCtx = thumbCanvas.getContext("2d")!;

  const contactSheet: string[] = [];
  const pixels: [number, number, number][] = [];
  const borderPixels: [number, number, number][] = [];
  const cardSurfacePixels: [number, number, number][] = [];
  const captionAccentPixels: [number, number, number][] = [];
  let cardFrameCount = 0;
  let topBrightScore = 0;
  let bottomBrightScore = 0;
  let prevSample: Uint8ClampedArray | null = null;
  const rawCuts: number[] = [];

  const contactIndices = new Set(
    Array.from({ length: 6 }, (_, i) => Math.min(sampleCount - 1, Math.round((i * (sampleCount - 1)) / 5)))
  );

  for (let i = 0; i < sampleCount; i++) {
    const t = (durationSec * (i + 0.5)) / sampleCount;
    try {
      await seekVideo(video, t);
    } catch {
      continue;
    }

    smallCtx.drawImage(video, 0, 0, GRID, GRID);
    const data = smallCtx.getImageData(0, 0, GRID, GRID).data;

    // Collect outer border samples + check if frame is a centered card on a flat backdrop
    const frameBorder: [number, number, number][] = [];
    const frameInnerBg: [number, number, number][] = [];
    const frameCardCorner: [number, number, number][] = [];
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        const idx = (y * GRID + x) * 4;
        const rgb: [number, number, number] = [data[idx], data[idx + 1], data[idx + 2]];
        const isBorder = x < 4 || x >= GRID - 4 || y >= GRID - 4;
        if (isBorder) {
          frameBorder.push(rgb);
          borderPixels.push(rgb);
        }
        // Region inside the 1080x1920 inner frame above the centered card
        if (x >= 20 && x <= 76 && y >= 16 && y <= 30) {
          frameInnerBg.push(rgb);
        }
        // Card padding corners inside centered card (avoids centered white headline text)
        if (
          ((x >= 26 && x <= 32) || (x >= 62 && x <= 68)) &&
          ((y >= 40 && y <= 44) || (y >= 52 && y <= 56))
        ) {
          frameCardCorner.push(rgb);
        }
      }
    }
    if (frameBorder.length > 0 && frameInnerBg.length > 0 && frameCardCorner.length > 0) {
      const meanOf = (pts: [number, number, number][]): [number, number, number] =>
        pts.reduce((a, c) => [a[0] + c[0], a[1] + c[1], a[2] + c[2]], [0, 0, 0]).map((v) => v / pts.length) as [number, number, number];
      const varOf = (pts: [number, number, number][], m: [number, number, number]) =>
        pts.reduce((acc, c) => acc + Math.abs(c[0] - m[0]) + Math.abs(c[1] - m[1]) + Math.abs(c[2] - m[2]), 0) / (pts.length * 3);

      const bMean = meanOf(frameBorder);
      const innerMean = meanOf(frameInnerBg);
      const innerVar = varOf(frameInnerBg, innerMean);
      const cardMean = meanOf(frameCardCorner);
      const innerToBorderDiff = Math.hypot(innerMean[0] - bMean[0], innerMean[1] - bMean[1], innerMean[2] - bMean[2]);
      const cardToBgDiff = Math.hypot(cardMean[0] - bMean[0], cardMean[1] - bMean[1], cardMean[2] - bMean[2]);

      // Flat solid backdrop above card (innerVar < 8, matches outer border) + contrasting centered card
      if (innerVar < 8 && innerToBorderDiff < 25 && cardToBgDiff > 45) {
        cardFrameCount++;
        cardSurfacePixels.push(...frameCardCorner);
      }

      // Check top 6% center vs bottom 10% center for white or vivid caption pixels
      const bLuma = lumaOf(bMean);
      for (let y = 0; y <= 5; y++) {
        for (let x = 30; x <= 66; x++) {
          const idx = (y * GRID + x) * 4;
          const rgb: [number, number, number] = [data[idx], data[idx + 1], data[idx + 2]];
          const lum = lumaOf(rgb);
          if (lum > 205 && lum - bLuma > 55) topBrightScore++;
          if (satOf(rgb) > 0.55 && lum >= 65) captionAccentPixels.push(rgb);
        }
      }
      for (let y = 82; y <= 91; y++) {
        for (let x = 30; x <= 66; x++) {
          const idx = (y * GRID + x) * 4;
          const rgb: [number, number, number] = [data[idx], data[idx + 1], data[idx + 2]];
          const lum = lumaOf(rgb);
          if (lum > 205 && lum - bLuma > 55) bottomBrightScore++;
          if (satOf(rgb) > 0.55 && lum >= 65) captionAccentPixels.push(rgb);
        }
      }
    }

    // Collect pixels from 6 key frames for color clustering (downsample stride 4 for speed)
    if (contactIndices.has(i)) {
      for (let p = 0; p < data.length; p += 8) {
        pixels.push([data[p], data[p + 1], data[p + 2]]);
      }
      thumbCtx.drawImage(video, 0, 0, thumbW, thumbH);
      contactSheet.push(thumbCanvas.toDataURL("image/jpeg", 0.78));
    }

    if (prevSample) {
      let diff = 0;
      for (let p = 0; p < data.length; p += 4) {
        diff +=
          Math.abs(data[p] - prevSample[p]) +
          Math.abs(data[p + 1] - prevSample[p + 1]) +
          Math.abs(data[p + 2] - prevSample[p + 2]);
      }
      const meanDiff = diff / (GRID * GRID * 3 * 255);
      if (meanDiff > 0.22 && t >= 0.3 && t <= durationSec - 0.3) {
        rawCuts.push(t);
      }
    }
    prevSample = new Uint8ClampedArray(data);
  }

  // Merge cuts closer than 0.8s and cap at 12
  const filteredCuts: number[] = [];
  for (const t of rawCuts) {
    if (filteredCuts.length === 0 || t - filteredCuts[filteredCuts.length - 1] >= 0.8) {
      filteredCuts.push(t);
    }
  }
  const cappedCuts = filteredCuts.slice(0, 12);
  const cutFractions = cappedCuts.map((t) => Number((t / durationSec).toFixed(4)));
  const avgShotSeconds = Number((durationSec / Math.max(1, cappedCuts.length + 1)).toFixed(2));
  const editRhythm: EditRhythm = {
    cutFractions,
    cutCount: cappedCuts.length,
    avgShotSeconds,
  };

  const baseName = file.name.replace(/\.[^.]+$/, "").slice(0, 40) || "Reference Video";
  const hints: FrameStyleHints = {
    borderColor: dominantFromPixels(borderPixels),
    cardSurfaceColor: dominantFromPixels(cardSurfacePixels),
    captionAccentColor: dominantFromPixels(captionAccentPixels),
    preferredMiddleKind: cardFrameCount >= 1 ? "speaker" : "kinetic",
    detectedCaptionPosition: topBrightScore > bottomBrightScore + 2 ? "top" : undefined,
    detectedLightText: topBrightScore >= 4 || bottomBrightScore >= 4,
  };
  const pixelResult = analyzePixelsToDNA(pixels, durationSec, cutFractions, `${baseName} Style`, hints);

  if (geminiKey && geminiKey.trim().length >= 20 && contactSheet.length >= 2) {
    const geminiResult = await extractStyleWithGemini(contactSheet, geminiKey.trim(), baseName);
    if (geminiResult) {
      geminiResult.dna.motionProfile.avgShotSeconds = avgShotSeconds;
      if (hints.preferredMiddleKind === "speaker") {
        if (hints.borderColor) geminiResult.dna.palette.background = rgbToHex(hints.borderColor);
        geminiResult.dna.backgroundEngine.kind = "flat";
        geminiResult.dna.motionProfile.underlineReveal = false;
        geminiResult.dna.motionProfile.specularSweep = false;
        geminiResult.dna.speakerFraming.borderWidth = 0;
        geminiResult.dna.speakerFraming.rimLight = false;
      }
      if (hints.cardSurfaceColor) {
        geminiResult.dna.palette.surface = rgbToHex(hints.cardSurfaceColor);
        if (lumaOf(hints.cardSurfaceColor) < 100) {
          geminiResult.dna.palette.mutedText = "#A3A8B0";
        }
      }
      if (hints.captionAccentColor) {
        const hex = rgbToHex(hints.captionAccentColor);
        geminiResult.dna.palette.accent = hex;
        geminiResult.dna.palette.highlight = hex;
        geminiResult.dna.captionStyle.wordHighlight = hex;
      }
      if (hints.detectedLightText) {
        geminiResult.dna.palette.text = "#FFFFFF";
      }
      if (hints.detectedCaptionPosition === "top") {
        geminiResult.dna.captionStyle.position = "top";
        geminiResult.dna.captionStyle.fontSize = 42;
        geminiResult.dna.captionStyle.maxWordsPerLine = 1;
        geminiResult.dna.captionStyle.scrim = false;
        geminiResult.dna.captionStyle.safeZonePx = {
          ...geminiResult.dna.captionStyle.safeZonePx,
          top: 5,
        };
      }
      geminiResult.dna.source = {
        ...geminiResult.dna.source,
        kind: geminiResult.dna.source?.kind ?? "reference_upload",
        preferredMiddleKind: hints.preferredMiddleKind,
      };
      return {
        id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        kind: "video",
        url,
        durationSec,
        width: vw,
        height: vh,
        contactSheet,
        dna: geminiResult.dna,
        summary: geminiResult.summary || pixelResult.summary,
        method: "gemini",
        editRhythm,
        preferredMiddleKind: hints.preferredMiddleKind,
      };
    }
  }

  return {
    id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: file.name,
    kind: "video",
    url,
    durationSec,
    width: vw,
    height: vh,
    contactSheet,
    dna: pixelResult.dna,
    summary: pixelResult.summary,
    method: "pixel",
    editRhythm,
    preferredMiddleKind: pixelResult.preferredMiddleKind,
  };
}

export async function extractStyleFromImageFile(
  file: File,
  geminiKey?: string | null
): Promise<StyleReferenceItem> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Unable to load image ${file.name}`));
  });

  const smallCanvas = document.createElement("canvas");
  smallCanvas.width = 48;
  smallCanvas.height = 48;
  const smallCtx = smallCanvas.getContext("2d", { willReadFrequently: true })!;
  smallCtx.drawImage(img, 0, 0, 48, 48);
  const data = smallCtx.getImageData(0, 0, 48, 48).data;
  const pixels: [number, number, number][] = [];
  for (let p = 0; p < data.length; p += 4) {
    pixels.push([data[p], data[p + 1], data[p + 2]]);
  }

  const thumbCanvas = document.createElement("canvas");
  thumbCanvas.width = 240;
  thumbCanvas.height = Math.max(120, Math.round((240 * img.height) / Math.max(1, img.width)));
  const thumbCtx = thumbCanvas.getContext("2d")!;
  thumbCtx.drawImage(img, 0, 0, thumbCanvas.width, thumbCanvas.height);
  const thumbDataUrl = thumbCanvas.toDataURL("image/jpeg", 0.82);

  const baseName = file.name.replace(/\.[^.]+$/, "").slice(0, 40) || "Reference Image";
  const pixelResult = analyzePixelsToDNA(pixels, 3, [], `${baseName} Style`);

  if (geminiKey && geminiKey.trim().length >= 20) {
    const geminiResult = await extractStyleWithGemini([thumbDataUrl], geminiKey.trim(), baseName);
    if (geminiResult) {
      return {
        id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        kind: "image",
        url,
        width: img.width,
        height: img.height,
        contactSheet: [thumbDataUrl],
        dna: geminiResult.dna,
        summary: geminiResult.summary || pixelResult.summary,
        method: "gemini",
        editRhythm: null,
      };
    }
  }

  return {
    id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: file.name,
    kind: "image",
    url,
    width: img.width,
    height: img.height,
    contactSheet: [thumbDataUrl],
    dna: pixelResult.dna,
    summary: pixelResult.summary,
    method: "pixel",
    editRhythm: null,
  };
}

async function extractStyleWithGemini(
  dataUrls: string[],
  apiKey: string,
  name: string
): Promise<{ dna: StyleDNA; summary: string | null } | null> {
  const instruction = [
    "You analyse the visual STYLE of a reference video from sampled frames. Return STRICT JSON only.",
    "Describe ONLY visual tokens — colours, fonts, caption treatment, background treatment, pacing. Never copy logos, brands, or faces.",
    "Sample `background` from the OUTER border/margin around cards or video clips, NOT from a bright room wall behind a speaker. Keep `text` bright (#FFFFFF) unless the outer backdrop is white/cream paper.",
    'Shape: { "dna": { "version": 1, "name": "short style name", "palette": { "background": "#RRGGBB", "surface": "#RRGGBB", "text": "#RRGGBB", "mutedText": "#RRGGBB", "accent": "#RRGGBB", "accentGradient": ["#RRGGBB", "#RRGGBB"], "hairline": "#RRGGBB", "highlight": "#RRGGBB" }, "typography": { "headlineFont": "Inter|Georgia|Courier New|JetBrains Mono|Space Grotesk", "bodyFont": "Inter|Georgia|Courier New|JetBrains Mono", "monoFont": "JetBrains Mono|Courier New", "headlineWeight": 800, "bodyWeight": 500 }, "captionStyle": { "position": "bottom|middle|top", "fontSize": 56, "safeZonePx": { "top": 80, "bottom": 140, "left": 48, "right": 48 }, "scrim": true, "wordHighlight": "#RRGGBB", "maxWordsPerLine": 3 }, "speakerFraming": { "kind": "rounded_card|cutout|split_screen|overlay", "borderRadius": 28, "rimLight": true }, "backgroundEngine": { "kind": "radial_glow_dither|grain|torn_paper|flat", "glowColor": "#RRGGBB" }, "motionProfile": { "springDamping": 100, "springStiffness": 200, "avgShotSeconds": 2.4 } }, "summary": "2-line summary of palette, captions, and pacing" }',
  ].join("\n");

  const parts: any[] = [{ text: instruction }];
  for (const dataUrl of dataUrls.slice(0, 6)) {
    const base64 = dataUrl.split(",")[1];
    if (base64) parts.push({ inlineData: { mimeType: "image/jpeg", data: base64 } });
  }

  for (const model of ["gemini-3.5-flash-lite", "gemini-2.5-flash", "gemini-2.0-flash"]) {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 25000);
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          signal: ctrl.signal,
          body: JSON.stringify({
            generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
            contents: [{ role: "user", parts }],
          }),
        }
      );
      if (!resp.ok) continue;
      const json = await resp.json();
      const text = (json.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || "").join("");
      if (!text.trim()) continue;
      const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
      const parsed = JSON.parse(cleaned);
      const validated = validateStyleDNA(parsed);
      if (validated) {
        if (!validated.dna.name || validated.dna.name === "Reference Style") {
          validated.dna.name = `${name} (AI)`;
        }
        return validated;
      }
    } catch {
      continue;
    } finally {
      window.clearTimeout(timer);
    }
  }
  return null;
}

export function hexBrightness(hex: string): number {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return 128;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return lumaOf([r, g, b]);
}

export function detectReferenceConflicts(refs: StyleReferenceItem[]): string[] {
  if (refs.length < 2) return [];
  const conflicts: string[] = [];
  const lights = refs.filter((r) => hexBrightness(r.dna.palette.background) > 128);
  const darks = refs.filter((r) => hexBrightness(r.dna.palette.background) <= 128);
  if (lights.length > 0 && darks.length > 0) {
    conflicts.push(
      `Light vs Dark backdrop conflict (${darks[0].name} is dark, ${lights[0].name} is light). Primary reference wins — never averaged.`
    );
  }
  const positions = new Set(refs.map((r) => r.dna.captionStyle.position));
  if (positions.size > 1) {
    conflicts.push(
      `Caption position conflict (${[...positions].join(" vs ")}). Pick which reference controls Typography/Captions.`
    );
  }
  return conflicts;
}

export function mergeStyleReferences(
  refs: StyleReferenceItem[],
  currentDna: StyleDNA,
  config: MergeConfig
): { dna: StyleDNA; editRhythm: EditRhythm | null } {
  if (refs.length === 0) {
    return { dna: currentDna, editRhythm: null };
  }
  const primary = refs.find((r) => r.id === config.primaryId) ?? refs[0];
  const pickRef = (group: TokenGroupKey): StyleReferenceItem => {
    const id = config.picks[group];
    return refs.find((r) => r.id === id) ?? primary;
  };

  const palSrc = config.locks.palette ? currentDna : pickRef("palette").dna;
  const typoSrc = config.locks.typography ? currentDna : pickRef("typography").dna;
  const frameSrc = config.locks.framing ? currentDna : pickRef("framing").dna;
  const motionSrc = config.locks.motion ? currentDna : pickRef("motion").dna;

  // Pacing is the only attribute averaged across refs (clamped 1.2s–4.5s) unless explicitly locked or overridden
  const pacingLocked = config.locks.pacing;
  const pacingOverrideId = config.picks.pacing;
  let avgShotSeconds = currentDna.motionProfile.avgShotSeconds;
  if (!pacingLocked) {
    if (pacingOverrideId) {
      avgShotSeconds = pickRef("pacing").dna.motionProfile.avgShotSeconds;
    } else {
      const avg =
        refs.reduce((acc, r) => acc + r.dna.motionProfile.avgShotSeconds, 0) / Math.max(1, refs.length);
      avgShotSeconds = Number(Math.min(4.5, Math.max(1.2, avg)).toFixed(2));
    }
  }

  const rhythmRef = pickRef("pacing");
  const editRhythm = rhythmRef.editRhythm ?? primary.editRhythm ?? null;

  const merged: StyleDNA = {
    version: 1,
    name:
      refs.length === 1
        ? primary.dna.name
        : `${primary.dna.name} + ${refs.length - 1} ref${refs.length > 2 ? "s" : ""}`,
    source: {
      kind: "reference_upload",
      extractedAt: new Date().toISOString(),
      notes: `Merged from ${refs.map((r) => r.name).join(", ")} (primary: ${primary.name}).`,
    },
    palette: { ...palSrc.palette },
    typography: { ...typoSrc.typography },
    captionStyle: {
      ...typoSrc.captionStyle,
      safeZonePx: { ...typoSrc.captionStyle.safeZonePx },
      wordHighlight: config.locks.palette
        ? currentDna.captionStyle.wordHighlight
        : palSrc.captionStyle.wordHighlight || palSrc.palette.accent,
    },
    speakerFraming: { ...frameSrc.speakerFraming },
    backgroundEngine: { ...palSrc.backgroundEngine },
    motionProfile: {
      ...motionSrc.motionProfile,
      avgShotSeconds,
    },
    sfxVibe: motionSrc.sfxVibe ?? primary.dna.sfxVibe ?? "tech",
  };

  return { dna: merged, editRhythm };
}

export function getPresetById(id: string): StyleDNA {
  return structuredClone((STYLE_PRESETS.find((p) => p.id === id) ?? STYLE_PRESETS[0]).dna);
}
