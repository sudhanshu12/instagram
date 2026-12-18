export const SHREYA_REEL_FPS = 30;
export const SHREYA_REEL_DURATION = 306; // 10.20s — exact match to reference length
export const SPEECH_FRAME_COUNT = 274; // fg_000.png .. fg_273.png

export type CaptionChunk = {
  readonly id: string;
  readonly startFrame: number;
  readonly endFrame: number;
  readonly words: readonly {
    readonly text: string;
    readonly startFrame: number;
    readonly highlight?: boolean;
  }[];
};

// Synchronized directly from spliced speech.wav timeline_map.json
export const SHREYA_CAPTIONS: readonly CaptionChunk[] = [
  {
    id: "intro",
    startFrame: 0,
    endFrame: 58,
    words: [
      { text: "Hello", startFrame: 0 },
      { text: "everyone,", startFrame: 12 },
      { text: "this is", startFrame: 32 },
      { text: "Shreya", startFrame: 42, highlight: true },
    ],
  },
  {
    id: "today",
    startFrame: 58,
    endFrame: 104,
    words: [
      { text: "and", startFrame: 58 },
      { text: "today", startFrame: 69, highlight: true },
      { text: "I will", startFrame: 75 },
      { text: "tell you", startFrame: 83 },
      { text: "about", startFrame: 95 },
    ],
  },
  {
    id: "absent_q",
    startFrame: 105,
    endFrame: 147,
    words: [
      { text: "what is", startFrame: 106 },
      { text: "ABSENT", startFrame: 117, highlight: true },
      { text: "father", startFrame: 132, highlight: true },
    ],
  },
  {
    id: "present_q",
    startFrame: 147,
    endFrame: 188,
    words: [
      { text: "and what is", startFrame: 147 },
      { text: "PRESENT", startFrame: 164, highlight: true },
      { text: "father.", startFrame: 173, highlight: true },
    ],
  },
  {
    id: "def_start",
    startFrame: 189,
    endFrame: 242,
    words: [
      { text: "Absent", startFrame: 189, highlight: true },
      { text: "father", startFrame: 205, highlight: true },
      { text: "is", startFrame: 218 },
      { text: "ONE", startFrame: 224, highlight: true },
    ],
  },
  {
    id: "def_end",
    startFrame: 242,
    endFrame: 306,
    words: [
      { text: "who is", startFrame: 242 },
      { text: "NOT", startFrame: 256, highlight: true },
      { text: "AVAILABLE.", startFrame: 263, highlight: true },
    ],
  },
];

export type SfxCue = {
  readonly file: string;
  readonly frame: number;
  readonly volume: number;
};

export const SFX_CUES: readonly SfxCue[] = [
  { file: "sfx/whoosh-short.mp3", frame: 2, volume: 0.28 },
  { file: "sfx/pop.mp3", frame: 40, volume: 0.32 },
  { file: "sfx/click-soft.mp3", frame: 66, volume: 0.28 },
  { file: "sfx/whoosh.wav", frame: 98, volume: 0.26 },
  { file: "sfx/pop.mp3", frame: 117, volume: 0.30 },
  { file: "sfx/whoosh-short.mp3", frame: 148, volume: 0.28 },
  { file: "sfx/chime.mp3", frame: 166, volume: 0.16 },
  { file: "sfx/whoosh-cinematic.mp3", frame: 188, volume: 0.25 },
  { file: "sfx/impact-bass-1.mp3", frame: 255, volume: 0.34 },
  { file: "sfx/sparkle.mp3", frame: 276, volume: 0.20 },
];
