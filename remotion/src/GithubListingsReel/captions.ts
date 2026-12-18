export type CaptionCue = {
  readonly startFrame: number;
  readonly endFrame: number;
  readonly text: string;
  readonly highlight?: string;
};

// Local frame timings aligned to 25ms RMS speech bursts in hook.mp4 (312 frames @ 30fps)
export const HOOK_CAPTIONS: readonly CaptionCue[] = [
  { startFrame: 2, endFrame: 24, text: "Socho aapne" },
  { startFrame: 24, endFrame: 52, text: "product launch kiya,", highlight: "launch" },
  { startFrame: 60, endFrame: 92, text: "aur ab aap usko" },
  { startFrame: 92, endFrame: 122, text: "kahan-kahan" },
  { startFrame: 122, endFrame: 152, text: "list karoge", highlight: "list" },
  { startFrame: 162, endFrame: 196, text: "ki aapke paas" },
  { startFrame: 196, endFrame: 224, text: "pehle kuch customers", highlight: "customers" },
  { startFrame: 224, endFrame: 247, text: "aa jaayein?" },
  { startFrame: 249, endFrame: 268, text: "Toh maine apne" },
  { startFrame: 268, endFrame: 288, text: "product ko kaise" },
  { startFrame: 288, endFrame: 311, text: "market kiya — look.", highlight: "market" },
];

// Local frame timings aligned to demo_audio.wav (522 frames @ 30fps)
export const DEMO_CAPTIONS: readonly CaptionCue[] = [
  { startFrame: 3, endFrame: 40, text: "This is my product," },
  { startFrame: 46, endFrame: 98, text: "typingtestexpert.com", highlight: "typingtestexpert.com" },
  { startFrame: 104, endFrame: 145, text: "Isko launch karne ke baad" },
  { startFrame: 146, endFrame: 184, text: "maine Muse ko", highlight: "Muse" },
  { startFrame: 190, endFrame: 230, text: "GitHub repository", highlight: "GitHub" },
  { startFrame: 230, endFrame: 268, text: "ka link diya" },
  { startFrame: 270, endFrame: 300, text: "aur uske baad" },
  { startFrame: 300, endFrame: 332, text: "yeh saare platforms pe" },
  { startFrame: 334, endFrame: 362, text: "apne aap isko", highlight: "apne aap" },
  { startFrame: 362, endFrame: 392, text: "list kar raha hai." },
  { startFrame: 395, endFrame: 438, text: "Isne just abhi" },
  { startFrame: 444, endFrame: 482, text: "4 out of 22 links", highlight: "4 out of 22" },
  { startFrame: 482, endFrame: 520, text: "submit kar diye hain." },
];

// Local frame timings aligned to slowed cloned_bridge.wav (128 frames @ 30fps)
export const BRIDGE_CAPTIONS: readonly CaptionCue[] = [
  { startFrame: 6, endFrame: 30, text: "Just use this" },
  { startFrame: 30, endFrame: 62, text: "GitHub repo,", highlight: "GitHub" },
  { startFrame: 62, endFrame: 92, text: "and submit your product", highlight: "submit" },
  { startFrame: 92, endFrame: 118, text: "on 200+ websites.", highlight: "200+" },
];

// Local frame timings aligned to cta.mp4 (232 frames @ 30fps)
export const CTA_CAPTIONS: readonly CaptionCue[] = [
  { startFrame: 2, endFrame: 34, text: "Toh guys" },
  { startFrame: 34, endFrame: 62, text: "agar aapko bhi" },
  { startFrame: 62, endFrame: 92, text: "is GitHub repo ka", highlight: "GitHub" },
  { startFrame: 94, endFrame: 132, text: "link chahiye," },
  { startFrame: 134, endFrame: 164, text: "toh comment mein likho" },
  { startFrame: 164, endFrame: 196, text: '"GitHub"', highlight: '"GitHub"' },
  { startFrame: 197, endFrame: 230, text: "direct link in your DM.", highlight: "DM." },
];
