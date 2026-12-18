import { z } from "zod";

export const ThemePaletteSchema = z.object({
  id: z.string(),
  name: z.string(),
  bgTop: z.string(),
  bgBottom: z.string(),
  surface: z.string(),
  ink: z.string(),
  inkMuted: z.string(),
  accent: z.string(),
  secondaryAccent: z.string(),
  isDark: z.boolean(),
});

export const ActiveCropSchema = z.object({
  topRatio: z.number().min(0).max(0.8).default(0),
  heightRatio: z.number().min(0.15).max(1).default(1),
  leftRatio: z.number().min(0).max(0.6).default(0),
  widthRatio: z.number().min(0.25).max(1).default(1),
});

export const MicroCardSchema = z.object({
  title: z.string(),
  subtitle: z.string(),
  icon: z.string().default("•"),
  tone: z.enum(["neutral", "red", "green", "blue"]).default("neutral"),
  rotateDeg: z.number().default(0),
  delayFrames: z.number().default(14),
  position: z.enum(["above", "below"]).default("above"),
  width: z.number().optional(),
});

export const TogglePillSchema = z.object({
  offLabel: z.string(),
  onLabel: z.string(),
  switchDelaySec: z.number().default(1.8),
});

export const TargetReticleSchema = z.object({
  xPercent: z.number().min(5).max(95),
  yPercent: z.number().min(5).max(95),
  label: z.string().optional(),
});

export const SpeechSegmentSchema = z.object({
  id: z.string(),
  sourceStartSec: z.number(),
  sourceEndSec: z.number(),
  timelineStartSec: z.number(),
  timelineEndSec: z.number(),
  zoom: z.number().default(1),
  zoomTo: z.number().nullish(),
  originX: z.string().nullish(),
  originY: z.string().nullish(),
  stageKind: z
    .enum(["auto", "speaker-card", "browser-showcase", "studio-blend", "full-stage"])
    .nullish(),
  activeCrop: ActiveCropSchema.nullish(),
});

export const CaptionPhraseSchema = z.object({
  id: z.string(),
  startSec: z.number(),
  endSec: z.number(),
  text: z.string(),
  highlightWord: z.string().optional(),
});

export const BeatOverlaySchema = z.object({
  id: z.string(),
  startSec: z.number(),
  endSec: z.number(),
  kind: z.enum([
    "kinetic-title",
    "glass-plate",
    "chart-card",
    "image-card",
    "studio-hook",
    "studio-toggle",
    "studio-step",
    "studio-cta",
  ]),
  badge: z.string(),
  lead: z.string(),
  hero: z.string(),
  sub: z.string().nullish(),
  eyebrow: z.string().nullish(),
  topPillLabel: z.string().nullish(),
  topPillDot: z.string().nullish(),
  topPillTag: z.string().nullish(),
  secondaryColor: z.enum(["blue", "green", "red", "dark", "accent"]).nullish(),
  condensedHero: z.boolean().nullish(),
  stepNumber: z.string().nullish(),
  stepSide: z.enum(["left", "right"]).nullish(),
  stageKind: z
    .enum(["speaker-card", "browser-showcase", "studio-blend", "full-stage"])
    .nullish(),
  cardBadgeText: z.string().nullish(),
  cardBadgeTone: z.enum(["blue", "green", "red"]).nullish(),
  microCards: z.array(MicroCardSchema).nullish(),
  togglePill: TogglePillSchema.nullish(),
  targetReticle: TargetReticleSchema.nullish(),
  saveSticker: z.boolean().nullish(),
  speakerSettle: z.boolean().nullish(),
  altHero: z.string().nullish(),
  altLead: z.string().nullish(),
  altHeroDelaySec: z.number().nullish(),
  visualStyle: z
    .enum(["default", "cards-split", "ring-progress", "checklist", "comparison", "photo-feature"])
    .nullish(),
  checklistItems: z.array(z.string()).nullish(),
  zoomFrom: z.number().nullish(),
  zoomTo: z.number().nullish(),
  zoomOriginX: z.string().nullish(),
  zoomOriginY: z.string().nullish(),
  activeCrop: ActiveCropSchema.nullish(),
  imageSrc: z.string().nullish(),
  metricValue: z.string().nullish(),
  chartBars: z.array(z.number()).nullish(),
  layout: z.enum(["above-head", "full-stage"]).default("above-head"),
  sfx: z
    .enum([
      "none",
      "whoosh",
      "pop",
      "chime",
      "impact",
      "switch",
      "mouse-click",
      "ding",
      "click-soft",
    ])
    .default("pop"),
});

export const DynamicReelProjectSchema = z.object({
  title: z.string(),
  videoSrc: z.string(),
  fps: z.number().default(30),
  width: z.number().default(1080),
  height: z.number().default(1920),
  durationInFrames: z.number().min(30),
  archetype: z
    .enum([
      "layercut",
      "layercut-halftone",
      "studio-card-explainer",
      "studio-director",
      "studio-minimal-zoom",
      "kinetic-video-overlay",
    ])
    .default("studio-director"),
  framingMode: z
    .enum(["studio-blend", "studio-card", "full-overlay", "split-broll"])
    .default("studio-card"),
  transitionStyle: z
    .enum(["whip-streak", "halftone-dots", "flash-cut", "none"])
    .default("flash-cut"),
  hasHalftoneRing: z.boolean().default(false),
  showTopProgress: z.boolean().default(false),
  captionStyle: z
    .enum(["floating-mixed", "kinetic-word-pop", "light-pill", "dark-pill"])
    .default("light-pill"),
  captionPlacement: z.enum(["above-head", "bottom"]).default("bottom"),
  captionTheme: z
    .enum(["dark-pill", "light-pill", "floating"])
    .default("light-pill"),
  headTopRatio: z.number().min(0.1).max(0.7).default(0.3),
  showCaptions: z.boolean().default(true),
  captionFontSize: z.number().min(28).max(60).default(34),
  captionBottomPx: z.number().min(90).max(420).default(112),
  bgmVolume: z.number().min(0).max(0.5).default(0),
  theme: ThemePaletteSchema,
  segments: z.array(SpeechSegmentSchema),
  captions: z.array(CaptionPhraseSchema),
  beats: z.array(BeatOverlaySchema),
});

export type ActiveCrop = z.infer<typeof ActiveCropSchema>;
export type MicroCardItem = z.infer<typeof MicroCardSchema>;
export type TogglePillItem = z.infer<typeof TogglePillSchema>;
export type TargetReticleItem = z.infer<typeof TargetReticleSchema>;

export type ThemePalette = z.infer<typeof ThemePaletteSchema>;
export type SpeechSegment = z.infer<typeof SpeechSegmentSchema>;
export type CaptionPhrase = z.infer<typeof CaptionPhraseSchema>;
export type BeatOverlay = z.infer<typeof BeatOverlaySchema>;
export type DynamicReelProject = z.infer<typeof DynamicReelProjectSchema>;

export const BUILTIN_PRESETS: Record<string, ThemePalette> = {
  "layercut-silver": {
    id: "layercut-silver",
    name: "Layercut Silver",
    bgTop: "#F8F8FA",
    bgBottom: "#E3E5EA",
    surface: "rgba(22, 23, 28, 0.90)",
    ink: "#121318",
    inkMuted: "#555966",
    accent: "#4B4BFF",
    secondaryAccent: "#D4D7E2",
    isDark: false,
  },
  "layercut-gold": {
    id: "layercut-gold",
    name: "Layercut Gold",
    bgTop: "#FAF8F2",
    bgBottom: "#E7E1D3",
    surface: "rgba(20, 20, 22, 0.92)",
    ink: "#141416",
    inkMuted: "#5C584F",
    accent: "#FACC15",
    secondaryAccent: "#F59E0B",
    isDark: false,
  },
  "layercut-blue": {
    id: "layercut-blue",
    name: "Layercut Blue",
    bgTop: "#0B0E17",
    bgBottom: "#141B2D",
    surface: "rgba(255, 255, 255, 0.10)",
    ink: "#F8FAFC",
    inkMuted: "#94A3B8",
    accent: "#38BDF8",
    secondaryAccent: "#4B4BFF",
    isDark: true,
  },
  "viral-crimson": {
    id: "viral-crimson",
    name: "Viral Crimson",
    bgTop: "#FAFAFA",
    bgBottom: "#E7E7E7",
    surface: "rgba(22, 22, 24, 0.90)",
    ink: "#141414",
    inkMuted: "#555555",
    accent: "#D81921",
    secondaryAccent: "#EC2B88",
    isDark: false,
  },
};

export const DEFAULT_DYNAMIC_PROJECT: DynamicReelProject = {
  title: "Layercut Demo Reel",
  videoSrc: "parenting-father/father.m4v",
  fps: 30,
  width: 1080,
  height: 1920,
  durationInFrames: 300,
  archetype: "layercut-halftone",
  framingMode: "studio-blend",
  transitionStyle: "halftone-dots",
  hasHalftoneRing: true,
  showTopProgress: false,
  captionStyle: "floating-mixed",
  captionPlacement: "bottom",
  captionTheme: "floating",
  headTopRatio: 0.3,
  showCaptions: true,
  captionFontSize: 42,
  captionBottomPx: 150,
  bgmVolume: 0,
  theme: BUILTIN_PRESETS["layercut-gold"],
  segments: [
    {
      id: "seg-1",
      sourceStartSec: 0,
      sourceEndSec: 10,
      timelineStartSec: 0,
      timelineEndSec: 10,
      zoom: 1.0,
    },
  ],
  captions: [
    {
      id: "cap-1",
      startSec: 0,
      endSec: 3.4,
      text: "3 signs that you are an emotionally present father.",
      highlightWord: "present",
    },
    {
      id: "cap-2",
      startSec: 3.4,
      endSec: 7.2,
      text: "Papa aap mere saath rehte toh ho, par hote kam ho.",
      highlightWord: "saath",
    },
    {
      id: "cap-3",
      startSec: 7.2,
      endSec: 10,
      text: "Yeh sawal aksar bachcha poochhna chahta hoga.",
      highlightWord: "sawal",
    },
  ],
  beats: [
    {
      id: "beat-1",
      startSec: 0,
      endSec: 4.5,
      kind: "kinetic-title",
      badge: "01 // PRESENT FATHER",
      lead: "Emotionally Present",
      hero: "3 SIGNS",
      sub: "Auto-edited in Remotion",
      layout: "above-head",
      sfx: "whoosh",
    },
    {
      id: "beat-2",
      startSec: 4.5,
      endSec: 10,
      kind: "chart-card",
      badge: "IMPACT SIGNAL",
      lead: "Daily Presence vs Gifts",
      hero: "92% MEMORY",
      metricValue: "+3.4x",
      chartBars: [28, 45, 62, 88, 96],
      layout: "above-head",
      sfx: "chime",
    },
  ],
};
