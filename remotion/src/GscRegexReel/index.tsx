import React from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Sequence,
  staticFile,
  Track,
  useCurrentFrame,
} from "remotion";
import {
  BottomCaptionPill,
  LiveTalkingSpeaker,
  StudioCycloramaBg,
  TopHudBar,
} from "./components";
import {
  Scene1HookProof,
  Scene2OpenGscPerformance,
  Scene3FilterRegexFlow,
  Scene4LongTailGoldmine,
  Scene5ExportToClaude,
  Scene6CreatePagesAndRank,
  Scene7RegexVaultCta,
} from "./scenes";
import { SFX_EVENTS } from "./timeline";

export interface GscRegexReelProps {
  readonly showCaptions?: boolean;
}

const CUT_FRAMES = [410, 576, 895, 1176, 1590, 1914] as const;

const SubtleCutGlow: React.FC = () => {
  const frame = useCurrentFrame();

  let glow = 0;
  for (const cut of CUT_FRAMES) {
    const dist = Math.abs(frame - cut);
    if (dist <= 4) {
      glow = Math.max(glow, (1 - dist / 4.5) * 0.48);
    }
  }

  if (glow <= 0.01) {
    return null;
  }

  return (
    <AbsoluteFill
      style={{
        backgroundColor: `rgba(255, 255, 255, ${glow})`,
        zIndex: 75,
        pointerEvents: "none",
      }}
    />
  );
};

export const GscRegexReel: React.FC<GscRegexReelProps> = ({
  showCaptions = true,
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#ECEFF5" }}>
      {/* Voiceover Audio */}
      <Audio
        src={staticFile("seo-regex-reel/voiceover.mp3")}
        volume={1.0}
      />

      {/* Sound Effects */}
      {SFX_EVENTS.map((cue, idx) => (
        <Sequence
          key={idx}
          name={`SFX (${cue.file})`}
          from={cue.frame}
          durationInFrames={42}
        >
          <Audio src={staticFile(cue.file)} volume={cue.volume} />
        </Sequence>
      ))}

      {/* Layer 0: Clean Light Studio Background */}
      <StudioCycloramaBg />

      {/* Track 3: Script-Synced Scenes */}
      <Track name="Scenes">
        <Sequence
          name="1. Hook & Millions Proof"
          durationInFrames={410}
        >
          <Scene1HookProof />
        </Sequence>
        <Sequence
          name="2. Open GSC Performance"
          from={410}
          durationInFrames={166}
        >
          <Scene2OpenGscPerformance />
        </Sequence>
        <Sequence
          name="3. Custom Regex Filter"
          from={576}
          durationInFrames={319}
        >
          <Scene3FilterRegexFlow />
        </Sequence>
        <Sequence
          name="4. Long-Tail Goldmine"
          from={895}
          durationInFrames={281}
        >
          <Scene4LongTailGoldmine />
        </Sequence>
        <Sequence
          name="5. Export & Connect Claude"
          from={1176}
          durationInFrames={414}
        >
          <Scene5ExportToClaude />
        </Sequence>
        <Sequence
          name="6. Create Pages & Rank #1"
          from={1590}
          durationInFrames={324}
        >
          <Scene6CreatePagesAndRank />
        </Sequence>
        <Sequence
          name="7. Regex Vault & DM CTA"
          from={1914}
          durationInFrames={246}
        >
          <Scene7RegexVaultCta />
        </Sequence>
      </Track>

      {/* Live Lip-Synced Talking Speaker across all scenes */}
      <LiveTalkingSpeaker />

      {/* Smooth cut polish */}
      <SubtleCutGlow />

      {/* Persistent Studio HUD (Emerald Step Pill only, no handle/logo) */}
      <TopHudBar />

      {/* Synced Bottom Caption Pill */}
      {showCaptions ? <BottomCaptionPill /> : null}
    </AbsoluteFill>
  );
};
