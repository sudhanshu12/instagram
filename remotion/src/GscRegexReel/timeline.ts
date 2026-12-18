export const GSC_REGEX_FPS = 30;
export const GSC_REGEX_DURATION = 2160; // 72.0s @ 30fps (71.39s voiceover + clean outro hold)

export interface CaptionLine {
  readonly startSec: number;
  readonly endSec: number;
  readonly text: string;
  readonly highlight?: string;
}

export const HINGLISH_CAPTIONS: ReadonlyArray<CaptionLine> = [
  {
    startSec: 0.0,
    endSec: 2.7,
    text: "This is the most ignored SEO hack —",
    highlight: "SEO hack",
  },
  {
    startSec: 2.7,
    endSec: 8.05,
    text: "isi hack se maine apni site pe millions traffic aur impressions generate kiye hain!",
    highlight: "millions traffic",
  },
  {
    startSec: 8.05,
    endSec: 11.88,
    text: "Google khud tumhe free traffic ke secret keywords de raha hai —",
    highlight: "secret keywords",
  },
  {
    startSec: 11.88,
    endSec: 13.7,
    text: "and you are NOT using it.",
    highlight: "NOT using it",
  },
  {
    startSec: 13.7,
    endSec: 17.68,
    text: "Fatafat Google Search Console kholo, Performance tab mein jao,",
    highlight: "Performance tab",
  },
  {
    startSec: 17.68,
    endSec: 19.1,
    text: "phir Search results pe click karo.",
    highlight: "Search results",
  },
  {
    startSec: 19.1,
    endSec: 20.9,
    text: "Add filter pe click karke...",
    highlight: "Add filter",
  },
  {
    startSec: 20.9,
    endSec: 25.35,
    text: "Query select karo aur dropdown mein Custom (regex) choose karo.",
    highlight: "Custom (regex)",
  },
  {
    startSec: 25.35,
    endSec: 29.75,
    text: "Yahan special regex code paste karo aur Apply kar do!",
    highlight: "Apply kar do",
  },
  {
    startSec: 29.75,
    endSec: 35.25,
    text: "Ab woh saare long-tail keywords dikhenge jinpar site already rank kar rahi hai.",
    highlight: "long-tail keywords",
  },
  {
    startSec: 35.25,
    endSec: 39.2,
    text: "In keywords par competition already bahut kam hota hai!",
    highlight: "competition bahut kam",
  },
  {
    startSec: 39.2,
    endSec: 42.82,
    text: "Fatafat is file ko export karo aur Claude pe submit karo.",
    highlight: "Claude",
  },
  {
    startSec: 42.82,
    endSec: 45.96,
    text: "Apni website ko Claude se connect karo aur command do:",
    highlight: "connect karo",
  },
  {
    startSec: 45.96,
    endSec: 49.42,
    text: "Use these exact keywords on the relevant page —",
    highlight: "exact keywords",
  },
  {
    startSec: 49.42,
    endSec: 52.95,
    text: "Title, H1, first paragraph aur H2 mein bhi!",
    highlight: "Title, H1, H2",
  },
  {
    startSec: 52.95,
    endSec: 58.68,
    text: "Agar queries se related pages nahi hain, toh woh pages bhi create kar lo.",
    highlight: "create kar lo",
  },
  {
    startSec: 58.68,
    endSec: 63.3,
    text: "Phir ranking ka magic dekho — Google khud website ko cite karega!",
    highlight: "cite karega",
  },
  {
    startSec: 63.8,
    endSec: 66.96,
    text: "Agar tumhe bhi aise bahut saare regex codes chahiye...",
    highlight: "regex codes",
  },
  {
    startSec: 66.96,
    endSec: 71.8,
    text: "Comment mein kuch bhi likho — main seedha aapke DM mein send kar dunga!",
    highlight: "DM mein send",
  },
];

export interface StepBadgeSegment {
  readonly fromFrame: number;
  readonly label: string;
}

export const STEP_BADGES: ReadonlyArray<StepBadgeSegment> = [
  { fromFrame: 0, label: "Most Ignored SEO Hack" },
  { fromFrame: 245, label: "Free Traffic Keywords" },
  { fromFrame: 410, label: "Step 1 of 6 · Open Search Console" },
  { fromFrame: 530, label: "Step 2 of 6 · Search Results" },
  { fromFrame: 576, label: "Step 3 of 6 · Custom Regex Filter" },
  { fromFrame: 895, label: "Step 4 of 6 · Long-Tail Goldmine" },
  { fromFrame: 1176, label: "Step 5 of 6 · Export & Connect Claude" },
  { fromFrame: 1590, label: "Step 6 of 6 · Rank #1 & Get Cited" },
  { fromFrame: 1914, label: "Get All 5 Regex Codes" },
];

export const SFX_EVENTS: ReadonlyArray<{
  readonly frame: number;
  readonly file: string;
  readonly volume: number;
}> = [
  { frame: 4, file: "sfx/impact-bass-1.mp3", volume: 0.22 },
  { frame: 84, file: "sfx/whoosh-short.mp3", volume: 0.2 },
  { frame: 245, file: "sfx/pop.mp3", volume: 0.16 },
  { frame: 360, file: "sfx/click-soft.mp3", volume: 0.15 },
  { frame: 410, file: "sfx/whoosh-short.mp3", volume: 0.2 },
  { frame: 472, file: "sfx/click.mp3", volume: 0.18 },
  { frame: 542, file: "sfx/click-soft.mp3", volume: 0.18 },
  { frame: 598, file: "sfx/click.mp3", volume: 0.18 },
  { frame: 625, file: "sfx/pop.mp3", volume: 0.15 },
  { frame: 695, file: "sfx/click.mp3", volume: 0.18 },
  { frame: 765, file: "sfx/whoosh-short.mp3", volume: 0.16 },
  { frame: 822, file: "sfx/typing.mp3", volume: 0.2 },
  { frame: 874, file: "sfx/click.mp3", volume: 0.2 },
  { frame: 896, file: "sfx/chime.mp3", volume: 0.18 },
  { frame: 1055, file: "sfx/whoosh-short.mp3", volume: 0.16 },
  { frame: 1176, file: "sfx/whoosh-short.mp3", volume: 0.2 },
  { frame: 1225, file: "sfx/pop.mp3", volume: 0.16 },
  { frame: 1295, file: "sfx/ping.mp3", volume: 0.18 },
  { frame: 1388, file: "sfx/typing.mp3", volume: 0.16 },
  { frame: 1475, file: "sfx/click-soft.mp3", volume: 0.16 },
  { frame: 1510, file: "sfx/click-soft.mp3", volume: 0.16 },
  { frame: 1545, file: "sfx/click-soft.mp3", volume: 0.16 },
  { frame: 1590, file: "sfx/whoosh-short.mp3", volume: 0.18 },
  { frame: 1705, file: "sfx/pop.mp3", volume: 0.16 },
  { frame: 1765, file: "sfx/chime.mp3", volume: 0.2 },
  { frame: 1835, file: "sfx/sparkle.mp3", volume: 0.18 },
  { frame: 1914, file: "sfx/whoosh-cinematic.mp3", volume: 0.2 },
  { frame: 2015, file: "sfx/typing.mp3", volume: 0.18 },
  { frame: 2075, file: "sfx/notification.mp3", volume: 0.2 },
];
