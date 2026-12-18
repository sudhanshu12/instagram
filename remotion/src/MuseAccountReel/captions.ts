export interface CaptionCue {
  readonly startSec: number;
  readonly endSec: number;
  readonly text: string;
  readonly highlight?: string;
}

// Timeline-aligned captions after removing the two silent dead-air gaps:
// Cut 1: source 0.00s -> 36.85s  (timeline 0.00s -> 36.85s)
// Cut 2: source 39.65s -> 48.25s (timeline 36.85s -> 45.45s, offset -2.80s)
// Cut 3: source 49.45s -> 65.97s (timeline 45.45s -> 61.97s, offset -4.00s)
export const MUSE_CAPTION_CUES: readonly CaptionCue[] = [
  {
    startSec: 0.0,
    endSec: 3.3,
    text: "Hey guys, most of you are asking about the Muse account",
    highlight: "Muse account",
  },
  {
    startSec: 3.3,
    endSec: 6.4,
    text: "and in today's video I'll show you",
    highlight: "today's video",
  },
  {
    startSec: 6.4,
    endSec: 10.6,
    text: "if you see Join Waitlist or are stuck on Age Verification",
    highlight: "Age Verification",
  },
  {
    startSec: 10.6,
    endSec: 16.3,
    text: "how to create your Muse account without any verification",
    highlight: "without any verification",
  },
  {
    startSec: 16.4,
    endSec: 19.5,
    text: "So let's jump straight to the screen!",
    highlight: "the screen",
  },
  {
    startSec: 19.6,
    endSec: 23.6,
    text: "First, download Urban VPN — but don't activate it yet",
    highlight: "don't activate",
  },
  {
    startSec: 23.6,
    endSec: 26.2,
    text: "Open Muse AI, enter your Email ID and OTP",
    highlight: "Email ID",
  },
  {
    startSec: 26.2,
    endSec: 30.5,
    text: "Submit your details — you'll hit the Join Waitlist screen",
    highlight: "Join Waitlist",
  },
  {
    startSec: 30.5,
    endSec: 36.8,
    text: "Now open your VPN, select Mexico and refresh the page",
    highlight: "select Mexico",
  },
  {
    startSec: 36.85,
    endSec: 41.8,
    text: "The USA server didn't work, but Mexico works!",
    highlight: "Mexico works",
  },
  {
    startSec: 41.8,
    endSec: 45.4,
    text: "And as you can see, the account is fully active",
    highlight: "fully active",
  },
  {
    startSec: 45.45,
    endSec: 48.0,
    text: "As soon as you hit the Age Verification page...",
    highlight: "Age Verification",
  },
  {
    startSec: 48.0,
    endSec: 50.9,
    text: "Click on the settings circle on the top right side",
    highlight: "top right",
  },
  {
    startSec: 50.9,
    endSec: 53.3,
    text: "Go to Login & Security -> Contact Info",
    highlight: "Contact Info",
  },
  {
    startSec: 53.3,
    endSec: 57.5,
    text: "Enter your phone number, then cancel the OTP prompt",
    highlight: "cancel the OTP",
  },
  {
    startSec: 57.5,
    endSec: 60.8,
    text: "Refresh the page — your Muse account is ready!",
    highlight: "account is ready",
  },
  {
    startSec: 60.8,
    endSec: 61.97,
    text: "That simple!",
    highlight: "That simple",
  },
];
