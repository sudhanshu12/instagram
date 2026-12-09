export type Beat = "hook" | "product" | "workflow" | "bridge" | "cta" | "custom";

export type SceneKind =
  | "speaker"
  | "image_card"
  | "video_clip"
  | "kinetic"
  | "browser_product_card"
  | "terminal_command_card"
  | "checklist_progress_card"
  | "showcase_grid_card"
  | "comment_to_dm_card"
  | "custom_card";

export type AspectRatioKey = "9:16" | "4:5" | "16:9";

export interface StyleDNA {
  version: 1;
  name: string;
  source?: {
    kind: "preset" | "reference_url" | "reference_upload" | "manual";
    referenceUrl?: string;
    extractedAt?: string;
    notes?: string;
    preferredMiddleKind?: "kinetic" | "speaker";
  };
  palette: {
    background: string;
    surface: string;
    text: string;
    mutedText: string;
    accent: string;
    accentGradient: [string, string] | [string, string, string];
    hairline: string;
    highlight: string;
    danger?: string;
  };
  typography: {
    headlineFont: string;
    bodyFont: string;
    monoFont: string;
    headlineWeight?: number;
    bodyWeight?: number;
    letterSpacing?: number;
  };
  captionStyle: {
    position: "bottom" | "middle" | "top";
    wordHighlight: string;
    maxWordsPerLine: number;
    fontSize?: number;
    scrim?: boolean;
    safeZonePx: { top: number; bottom: number; left: number; right: number };
  };
  speakerFraming: {
    kind: "rounded_card" | "cutout" | "split_screen" | "overlay";
    borderRadius: number;
    borderWidth?: number;
    rimLight: boolean;
  };
  backgroundEngine: {
    kind: "radial_glow_dither" | "grain" | "torn_paper" | "flat";
    glowColor?: string;
    glowOpacity?: number;
    dither?: number;
    grain?: number;
  };
  motionProfile: {
    springDamping: number;
    springStiffness: number;
    avgShotSeconds: number;
    specularSweep?: boolean;
    underlineReveal?: boolean;
  };
  sfxVibe?: "tech" | "soft" | "editorial" | "none";
}

export interface CaptionCue {
  word: string;
  startFrame: number;
  endFrame: number;
  emphasis?: boolean;
}

export interface SfxTrigger {
  kind: "whoosh" | "pop" | "typing" | "click" | "notification" | "ding";
  frame: number;
}

export interface SceneAudio {
  source: "camera" | "voice_patch" | "none";
  src?: string;
  trimStartSec?: number;
  trimEndSec?: number;
  tempo?: number;
}

export interface Scene {
  id: string;
  beat: Beat;
  kind: SceneKind;
  startFrame: number;
  endFrame: number;
  props: Record<string, any>;
  audio?: SceneAudio;
  sfx?: SfxTrigger[];
  redactions?: string[];
}

export interface VoicePatch {
  id: string;
  sceneId: string;
  text: string;
  startFrame: number;
  audioSrc?: string;
  tempo?: number;
}

export interface EditRhythm {
  cutFractions: number[];
  cutCount: number;
  avgShotSeconds: number;
}

export interface ProjectTimeline {
  version: 1;
  id: string;
  title: string;
  fps: 30 | 60;
  width: 1080 | 1920 | 720;
  height: 1920 | 1080 | 1350 | 1280;
  styleDNAId: string;
  scenes: Scene[];
  captions: CaptionCue[];
  audioFile?: string;
  videoFile?: string;
  editRhythm?: EditRhythm;
  video?: {
    durationSec: number;
    sourceFps: number;
    width?: number;
    height?: number;
    hasAudio: boolean;
  };
  voicePatches?: VoicePatch[];
  exports?: {
    aspect: AspectRatioKey;
    width: number;
    height: number;
    codec: "h264";
    pixelFormat: "yuv420p";
  }[];
  durationFrames?: number;
}

export interface ReelInputProps {
  styleDNA: StyleDNA;
  timeline: ProjectTimeline;
  /** Optional browser-only blob URLs mapped by asset id / role so @remotion/player plays local files instantaneously. */
  mediaUrls?: {
    rawVideoUrl?: string;
    voiceoverUrl?: string;
    imagesByKey?: Record<string, string>;
    showSafeZones?: boolean;
    isPlaying?: boolean;
  };
}

export interface UploadedAsset {
  id: string;
  name: string;
  kind: "video" | "audio" | "image";
  size: number;
  url: string;
  file?: File;
  durationSec?: number;
  width?: number;
  height?: number;
}

export interface StyleReferenceItem {
  id: string;
  name: string;
  kind: "video" | "image" | "url";
  url?: string;
  sourceUrl?: string;
  durationSec?: number;
  width?: number;
  height?: number;
  contactSheet: string[]; // data URLs of sampled frames
  dna: StyleDNA;
  summary: string;
  method: "gemini" | "pixel" | "preset";
  editRhythm?: EditRhythm | null;
  preferredMiddleKind?: "kinetic" | "speaker";
}

export type TokenGroupKey = "palette" | "typography" | "framing" | "pacing" | "motion";

export interface MergeConfig {
  primaryId: string | null;
  picks: Record<TokenGroupKey, string | null>;
  locks: Record<TokenGroupKey, boolean>;
}

export interface RevisionEntry {
  id: string;
  prompt: string;
  summary: string;
  timestamp: string;
  source: "local" | "gemini";
}
