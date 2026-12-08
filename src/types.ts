// reel-saas-engine/src/types.ts
// Single source of truth. Mirrors schema/*.schema.json (v1).
// Rule: components may read StyleDNA + ProjectTimeline ONLY via inputProps.
// No hard-coded copy, colours, fonts, timings, or caption text in components.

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

export interface StyleDNA {
  version: 1;
  name: string;
  source?: {
    kind: "preset" | "reference_url" | "reference_upload" | "manual";
    referenceUrl?: string;
    extractedAt?: string;
    notes?: string;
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
    /** SVG dither-noise opacity. Raise to kill 8-bit gradient banding. */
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

/** Word-level caption cue. Frames are absolute in the composition. */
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
  /** atempo slider, 0.85–1.10. */
  tempo?: number;
}

/** Card-specific props. No colours/fonts here — those come from StyleDNA.
 *  Slice 4: video_clip scenes carry frameDir/frameCount/audioSrc
 *  (ffmpeg-extracted frames + clip audio) instead of playing the raw
 *  video — see phase0/interface/server.mjs extractClipFrames.
 *  Slice 7: kinetic scenes reuse exactly the same props (they play the
 *  raw video full-bleed with giant kinetic captions over it).
 *  Slice 8: kinetic scenes cut at the reference's rhythm also carry
 *  cutFrames — scene-local frame indices where each segment starts
 *  ([0, ...]); the composition restarts its punch-in zoom there. */
export type SceneProps =
  | { headline?: string; subhead?: string; speakerSrc?: string; imageSrc?: string; videoSrc?: string; videoStartSec?: number; videoEndSec?: number; frameDir?: string; frameCount?: number; audioSrc?: string; cutFrames?: number[] }
  | {
      url: string;
      title: string;
      statPills?: { label: string; value: string }[];
      cursor?: { x: number; y: number; clickFrame: number };
      ctaLabel?: string;
    }
  | { prompt: string; badges?: string[]; logLines?: string[] }
  | {
      title: string;
      rows: { label: string; done: boolean; count?: number }[];
      progressPct: number;
    }
  | {
      title: string;
      stats: { label: string; value: number; suffix?: string }[];
      tags?: string[];
    }
  | { prompt: string; keyword: string; dmText?: string; handle?: string }
  | Record<string, unknown>;

export interface Scene {
  id: string;
  beat: Beat;
  kind: SceneKind;
  startFrame: number;
  endFrame: number;
  props: SceneProps;
  audio?: SceneAudio;
  sfx?: SfxTrigger[];
  /** Sensitive strings to hide/blur. Never rendered. */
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

export interface ProjectTimeline {
  version: 1;
  id: string;
  title: string;
  fps: 30 | 60;
  width: 1080 | 1920 | 720;
  height: 1920 | 1080 | 1280;
  styleDNAId: string;
  scenes: Scene[];
  captions: CaptionCue[];
  /** Uploaded voiceover file (public/voiceover-<id>.mp3) when one was
   *  supplied; unset means the render uses the silence placeholder. */
  audioFile?: string;
  /** Copy of the user's raw video in Remotion's public/ (public/raw-<id>.<ext>),
   *  the file video_clip scenes play. Unset for image-only input. */
  videoFile?: string;
  /** Slice 8: the uploaded reference's cut rhythm, measured with ffmpeg
   *  scene detection at build time. cutFractions are fractions of the
   *  reference duration; kinetic scenes are cut at those fractions
   *  (scaled to the scene length) — see server.mjs extractEditRhythm
   *  and extractRhythmSegments. Absent/empty → continuous footage. */
  editRhythm?: { cutFractions: number[]; cutCount: number; avgShotSeconds: number };
  /** The raw video the timeline was built from (ffprobe at build time).
   *  durationSec is the FULL video length; the timeline itself is capped
   *  at 27s (durationFrames). sourceFps is the camera frame rate. */
  video?: { durationSec: number; sourceFps: number; width?: number; height?: number; hasAudio: boolean };
  voicePatches?: VoicePatch[];
  exports?: {
    aspect: "9:16" | "16:9" | "4:5";
    width: number;
    height: number;
    codec: "h264";
    pixelFormat: "yuv420p";
  }[];
  durationFrames?: number;
}

/** The entire Remotion inputProps. Nothing else is read. */
export interface ReelInputProps {
  styleDNA: StyleDNA;
  timeline: ProjectTimeline;
}

/** Revision chat = a JSON patch to the timeline. Examples:
 *  "slow down the bridge voice"  -> scenes[bridge].audio.tempo 1.0 -> 0.88
 *  "fix the background banding"   -> styleDNA.backgroundEngine.dither 0.04 -> 0.08
 *  "align cursor click to button" -> scenes[].props.cursor {x,y,clickFrame}
 */
export type TimelinePatch = Partial<ProjectTimeline> & { styleDNA?: Partial<StyleDNA> };
