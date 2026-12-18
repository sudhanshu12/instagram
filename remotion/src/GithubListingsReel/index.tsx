import React from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Sequence,
  Track,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  BRIDGE_CAPTIONS,
  CTA_CAPTIONS,
  DEMO_CAPTIONS,
  HOOK_CAPTIONS,
} from "./captions";
import {
  DarkTerminalRepoCard,
  ObsidianStageBg,
  SAVEO_THEME,
  Saveo200PlusShowcaseCard,
  SaveoBlendedSpeaker,
  SaveoBottomCaption,
  SaveoCreamGuideCard,
  SaveoEyebrow,
  SaveoPhoneDMCard,
  TypingTestExpertBrowserCard,
} from "./components";
import { SAVEO_MONO, SAVEO_SANS } from "./fonts";

export type GithubListingsReelProps = {
  readonly showCaptions: boolean;
};

// ---------------------------------------------------------------------------
// Scene 1 (0 - 312f | 10.40s): HOOK — Speaker blended into Saveo Obsidian
// ---------------------------------------------------------------------------
const Scene1Hook: React.FC<{ readonly showCaptions: boolean }> = ({
  showCaptions,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Headline Phase A (0 - 158f): "Launched your product?" -> "Where do you list it?"
  const phaseAOpacity = interpolate(frame, [0, 12, 146, 158], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const phaseASlide = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 170 },
  });

  // Sub-callout in Phase A at frame 68 ("aur ab aap usko kahan-kahan list karoge")
  const listPillPop = spring({
    frame: frame - 68,
    fps,
    config: { damping: 18, stiffness: 200 },
  });

  // Headline Phase B (158 - 312f): "How I got first users."
  const phaseBOpacity = interpolate(frame, [158, 170, 306, 312], [0, 1, 1, 0.9], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const phaseBSlide = spring({
    frame: frame - 158,
    fps,
    config: { damping: 18, stiffness: 170 },
  });

  // Mini stat card at frame 246 ("Toh maine apne product ko kaise market kiya, let me show you")
  const statCardPop = spring({
    frame: frame - 246,
    fps,
    config: { damping: 16, stiffness: 210 },
  });

  const underlineA = interpolate(frame, [18, 48], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const underlineB = interpolate(frame, [175, 212], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const floatBadgePop = spring({
    frame: frame - 36,
    fps,
    config: { damping: 18, stiffness: 210 },
  });

  return (
    <AbsoluteFill>
      <ObsidianStageBg accentStrength={0.95} />

      {/* Clean Saveo portrait frame for speaker */}
      <SaveoBlendedSpeaker
        src="github-listings-reel/hook.mp4"
        frameTopPx={690}
        frameHeightPx={1040}
        videoOffsetY={-595}
        zoomEnd={1.04}
      />

      {/* Top Editorial Kinetic Typography Zone (y: 185 - 730) */}
      <div
        style={{
          position: "absolute",
          top: 185,
          left: 76,
          right: 76,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 24,
          }}
        >
          <SaveoEyebrow label="00 · LAUNCH PLAYBOOK" delay={2} />
          <div
            style={{
              padding: "8px 16px",
              borderRadius: 999,
              backgroundColor: "rgba(223, 60, 138, 0.14)",
              border: "1px solid rgba(223, 60, 138, 0.35)",
              fontFamily: SAVEO_MONO,
              fontSize: 17,
              fontWeight: 700,
              color: SAVEO_THEME.pink,
              opacity: interpolate(floatBadgePop, [0, 1], [0, 1]),
              transform: `scale(${interpolate(floatBadgePop, [0, 1], [0.88, 1])})`,
            }}
          >
            $0 AD SPEND
          </div>
        </div>

        {frame < 162 && (
          <div
            style={{
              opacity: phaseAOpacity,
              transform: `translateY(${interpolate(phaseASlide, [0, 1], [24, 0])}px)`,
            }}
          >
            <div
              style={{
                fontFamily: SAVEO_SANS,
                fontSize: 82,
                fontWeight: 800,
                lineHeight: 1.03,
                letterSpacing: "-0.03em",
                color: SAVEO_THEME.warmWhite,
                marginBottom: 28,
              }}
            >
              Launched your
              <br />
              <span style={{ position: "relative", display: "inline-block", color: SAVEO_THEME.pink }}>
                product?
                <span
                  style={{
                    position: "absolute",
                    left: 0,
                    bottom: -6,
                    height: 6,
                    width: `${underlineA}%`,
                    borderRadius: 999,
                    backgroundColor: SAVEO_THEME.pink,
                    boxShadow: `0 0 18px ${SAVEO_THEME.pinkGlow}`,
                  }}
                />
              </span>
            </div>

            {frame >= 64 && (
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 16,
                  padding: "18px 28px",
                  borderRadius: 22,
                  backgroundColor: "rgba(238, 233, 222, 0.08)",
                  border: "1px solid rgba(239, 233, 223, 0.14)",
                  opacity: interpolate(listPillPop, [0, 1], [0, 1]),
                  transform: `translateY(${interpolate(listPillPop, [0, 1], [16, 0])}px)`,
                }}
              >
                <span
                  style={{
                    fontFamily: SAVEO_MONO,
                    fontSize: 22,
                    fontWeight: 700,
                    color: SAVEO_THEME.pink,
                  }}
                >
                  ?
                </span>
                <span
                  style={{
                    fontFamily: SAVEO_SANS,
                    fontSize: 32,
                    fontWeight: 700,
                    color: SAVEO_THEME.warmWhite,
                  }}
                >
                  Where do you list for first users?
                </span>
              </div>
            )}
          </div>
        )}

        {frame >= 158 && (
          <div
            style={{
              opacity: phaseBOpacity,
              transform: `translateY(${interpolate(phaseBSlide, [0, 1], [24, 0])}px)`,
            }}
          >
            <div
              style={{
                fontFamily: SAVEO_SANS,
                fontSize: 82,
                fontWeight: 800,
                lineHeight: 1.03,
                letterSpacing: "-0.03em",
                color: SAVEO_THEME.warmWhite,
                marginBottom: 28,
              }}
            >
              How I got my
              <br />
              <span style={{ position: "relative", display: "inline-block", color: SAVEO_THEME.pink }}>
                first customers.
                <span
                  style={{
                    position: "absolute",
                    left: 0,
                    bottom: -6,
                    height: 6,
                    width: `${underlineB}%`,
                    borderRadius: 999,
                    backgroundColor: SAVEO_THEME.pink,
                    boxShadow: `0 0 18px ${SAVEO_THEME.pinkGlow}`,
                  }}
                />
              </span>
            </div>

            {frame >= 242 && (
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 20,
                  padding: "18px 28px",
                  borderRadius: 24,
                  backgroundColor: SAVEO_THEME.cream,
                  color: SAVEO_THEME.ink,
                  boxShadow: "0 20px 50px rgba(0,0,0,0.45)",
                  opacity: interpolate(statCardPop, [0, 1], [0, 1]),
                  transform: `scale(${interpolate(statCardPop, [0, 1], [0.92, 1])})`,
                }}
              >
                <span
                  style={{
                    fontFamily: SAVEO_MONO,
                    fontSize: 22,
                    fontWeight: 700,
                    color: SAVEO_THEME.pink,
                  }}
                >
                  200+ DIRECTORIES
                </span>
                <span
                  style={{
                    fontFamily: SAVEO_SANS,
                    fontSize: 26,
                    fontWeight: 800,
                  }}
                >
                  → Let me show you
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {showCaptions && <SaveoBottomCaption cues={HOOK_CAPTIONS} />}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 2 (312 - 834f | 17.40s): PRODUCT & MUSE AUTO-LISTING DEMO
// ---------------------------------------------------------------------------
const Scene2Demo: React.FC<{ readonly showCaptions: boolean }> = ({
  showCaptions,
}) => {
  const frame = useCurrentFrame();

  // Beat timings inside Demo (0..522f):
  // Beat 2A: 0..148f   -> Product showcase (typingtestexpert.com)
  // Beat 2B: 148..272f -> GitHub repo + Muse terminal card
  // Beat 2C: 272..522f -> Saveo Cream Editorial Guide Card (4/22 submitted)
  const isProduct = frame < 148;
  const isTerminal = frame >= 148 && frame < 272;
  const isGuide = frame >= 272;

  const beatMeta = isProduct
    ? {
        eyebrow: "01 · THE PRODUCT",
        line1: "Meet ",
        accent: "TypingTestExpert",
      }
    : isTerminal
      ? {
          eyebrow: "02 · THE WORKFLOW",
          line1: "One GitHub repo.\n",
          accent: "Zero manual work.",
        }
      : {
          eyebrow: "03 · AUTOPILOT SUBMISSIONS",
          line1: "Muse lists on ",
          accent: "200+ platforms.",
        };

  return (
    <AbsoluteFill>
      <ObsidianStageBg accentStrength={1.15} />
      <Audio src={staticFile("github-listings-reel/demo_audio.wav")} />

      {/* Top Editorial Header */}
      <div
        style={{
          position: "absolute",
          top: 178,
          left: 78,
          right: 78,
        }}
      >
        <div style={{ marginBottom: 20 }}>
          <SaveoEyebrow label={beatMeta.eyebrow} />
        </div>
        <div
          style={{
            fontFamily: SAVEO_SANS,
            fontSize: 68,
            fontWeight: 800,
            lineHeight: 1.06,
            letterSpacing: "-0.03em",
            color: SAVEO_THEME.warmWhite,
            whiteSpace: "pre-line",
          }}
        >
          {beatMeta.line1}
          <span style={{ color: SAVEO_THEME.pink }}>{beatMeta.accent}</span>
        </div>
      </div>

      {/* Center Stage Card Container */}
      <div
        style={{
          position: "absolute",
          top: 505,
          left: 78,
          right: 78,
          display: "flex",
          justifyContent: "center",
        }}
      >
        {isProduct && (
          <Sequence from={0} durationInFrames={148} layout="none">
            <TypingTestExpertBrowserCard />
          </Sequence>
        )}
        {isTerminal && (
          <Sequence from={148} durationInFrames={124} layout="none">
            <DarkTerminalRepoCard />
          </Sequence>
        )}
        {isGuide && (
          <Sequence from={272} durationInFrames={250} layout="none">
            <SaveoCreamGuideCard />
          </Sequence>
        )}
      </div>

      {/* Subtle footer progress strip above bottom caption */}
      <div
        style={{
          position: "absolute",
          left: 78,
          right: 78,
          bottom: 365,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontFamily: SAVEO_MONO,
          fontSize: 18,
          color: SAVEO_THEME.taupe,
        }}
      >
        <span>
          {isProduct
            ? "STEP 01 · PRODUCT"
            : isTerminal
              ? "STEP 02 · GITHUB → MUSE"
              : "STEP 03 · LIVE QUEUE"}
        </span>
        <span style={{ color: SAVEO_THEME.pink }}>
          {isProduct ? "● ○ ○" : isTerminal ? "● ● ○" : "● ● ●"}
        </span>
      </div>

      {showCaptions && <SaveoBottomCaption cues={DEMO_CAPTIONS} />}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 3 (834 - 962f | 4.27s): CLONED VOICE 200+ WEBSITES BRIDGE
// ---------------------------------------------------------------------------
const Scene3Bridge: React.FC<{ readonly showCaptions: boolean }> = ({
  showCaptions,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerEnter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 180 },
  });

  return (
    <AbsoluteFill>
      <ObsidianStageBg accentStrength={1.3} />
      <Sequence from={2} durationInFrames={124} name="Cloned Voice Audio">
        <Audio src={staticFile("github-listings-reel/cloned_bridge.wav")} />
      </Sequence>

      <div
        style={{
          position: "absolute",
          top: 178,
          left: 78,
          right: 78,
        }}
      >
        <div style={{ marginBottom: 20 }}>
          <SaveoEyebrow label="04 · FULL DISTRIBUTION" />
        </div>
        <div
          style={{
            fontFamily: SAVEO_SANS,
            fontSize: 68,
            fontWeight: 800,
            lineHeight: 1.06,
            letterSpacing: "-0.03em",
            color: SAVEO_THEME.warmWhite,
            opacity: interpolate(headerEnter, [0, 1], [0, 1]),
            transform: `translateY(${interpolate(headerEnter, [0, 1], [20, 0])}px)`,
          }}
        >
          Submit to{" "}
          <span style={{ color: SAVEO_THEME.pink }}>200+ websites.</span>
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          top: 470,
          left: 78,
          right: 78,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <Saveo200PlusShowcaseCard />
      </div>

      {showCaptions && <SaveoBottomCaption cues={BRIDGE_CAPTIONS} />}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 4 (946 - 1178f | 7.73s): CTA — Comment "GitHub" + Saveo Phone DM
// ---------------------------------------------------------------------------
const Scene4CTA: React.FC<{ readonly showCaptions: boolean }> = ({
  showCaptions,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerEnter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 170 },
  });

  return (
    <AbsoluteFill>
      <ObsidianStageBg accentStrength={1.25} />

      {/* Clean Saveo portrait frame anchored below phone DM card */}
      <SaveoBlendedSpeaker
        src="github-listings-reel/cta.mp4"
        frameTopPx={900}
        frameHeightPx={830}
        videoOffsetY={-660}
        zoomEnd={1.03}
      />

      {/* Top Headline + Floating Dark Phone Mockup (y: 175 - 880) */}
      <div
        style={{
          position: "absolute",
          top: 175,
          left: 78,
          right: 78,
        }}
      >
        <div style={{ marginBottom: 16 }}>
          <SaveoEyebrow label="05 · GET THE LINK" />
        </div>

        <div
          style={{
            fontFamily: SAVEO_SANS,
            fontSize: 74,
            fontWeight: 800,
            lineHeight: 1.04,
            letterSpacing: "-0.03em",
            color: SAVEO_THEME.warmWhite,
            marginBottom: 44,
            opacity: interpolate(headerEnter, [0, 1], [0, 1]),
            transform: `translateY(${interpolate(headerEnter, [0, 1], [18, 0])}px)`,
          }}
        >
          Comment &ldquo;
          <span style={{ color: SAVEO_THEME.pink }}>GitHub</span>&rdquo;
        </div>

        <SaveoPhoneDMCard />
      </div>

      {showCaptions && <SaveoBottomCaption cues={CTA_CAPTIONS} />}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Root Composition (1194 frames @ 30fps = 39.80s)
// ---------------------------------------------------------------------------
export const GithubListingsReel: React.FC<GithubListingsReelProps> = ({
  showCaptions,
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: SAVEO_THEME.bg }}>
      <Track name="Main Timeline">
        <Sequence from={0} durationInFrames={312} name="1 · Hook (Raw Blended)">
          <Scene1Hook showCaptions={showCaptions} />
        </Sequence>

        <Sequence
          from={312}
          durationInFrames={522}
          name="2 · Product & Muse Demo"
        >
          <Scene2Demo showCaptions={showCaptions} />
        </Sequence>

        <Sequence
          from={834}
          durationInFrames={128}
          name="3 · 200+ Websites (Cloned Voice)"
        >
          <Scene3Bridge showCaptions={showCaptions} />
        </Sequence>

        <Sequence from={962} durationInFrames={232} name="4 · Comment GitHub CTA">
          <Scene4CTA showCaptions={showCaptions} />
        </Sequence>
      </Track>

      <Track name="SFX">
        <Sequence from={18} durationInFrames={24} name="Hook Underline Sweep">
          <Audio src={staticFile("sfx/whoosh-short.mp3")} volume={0.28} />
        </Sequence>
        <Sequence from={68} durationInFrames={22} name="Hook Question Pill Pop">
          <Audio src={staticFile("sfx/pop.mp3")} volume={0.34} />
        </Sequence>
        <Sequence from={158} durationInFrames={24} name="Hook Phase B Switch">
          <Audio src={staticFile("sfx/switch.wav")} volume={0.3} />
        </Sequence>
        <Sequence from={246} durationInFrames={32} name="Hook Cream Stat Sparkle">
          <Audio src={staticFile("sfx/sparkle.mp3")} volume={0.3} />
        </Sequence>

        <Sequence from={310} durationInFrames={36} name="Whoosh into Demo">
          <Audio src={staticFile("sfx/whoosh-cinematic.mp3")} volume={0.36} />
        </Sequence>
        <Sequence from={420} durationInFrames={20} name="Product CTA Click">
          <Audio src={staticFile("sfx/mouse-click.wav")} volume={0.45} />
        </Sequence>
        <Sequence from={426} durationInFrames={36} name="Product Launch Chime">
          <Audio src={staticFile("sfx/chime.mp3")} volume={0.32} />
        </Sequence>

        <Sequence from={458} durationInFrames={24} name="Switch to GitHub Terminal">
          <Audio src={staticFile("sfx/switch.wav")} volume={0.36} />
        </Sequence>
        <Sequence from={468} durationInFrames={36} name="Terminal Typing Burst">
          <Audio src={staticFile("sfx/typing.mp3")} volume={0.34} />
        </Sequence>
        <Sequence from={500} durationInFrames={20} name="Directory Chip Pop 1">
          <Audio src={staticFile("sfx/pop.mp3")} volume={0.3} />
        </Sequence>
        <Sequence from={516} durationInFrames={20} name="Directory Chip Click 2">
          <Audio src={staticFile("sfx/click-soft.mp3")} volume={0.34} />
        </Sequence>

        <Sequence from={582} durationInFrames={24} name="Switch to Cream Card">
          <Audio src={staticFile("sfx/whoosh.wav")} volume={0.32} />
        </Sequence>
        <Sequence from={626} durationInFrames={20} name="PeerPush Done Pop">
          <Audio src={staticFile("sfx/pop.mp3")} volume={0.32} />
        </Sequence>
        <Sequence from={686} durationInFrames={20} name="Firsto Live Click">
          <Audio src={staticFile("sfx/click-soft.mp3")} volume={0.34} />
        </Sequence>
        <Sequence from={754} durationInFrames={40} name="4/200+ Submitted Ding">
          <Audio src={staticFile("sfx/ding.wav")} volume={0.34} />
        </Sequence>
        <Sequence from={758} durationInFrames={34} name="4/200+ Counter Sparkle">
          <Audio src={staticFile("sfx/sparkle.mp3")} volume={0.28} />
        </Sequence>

        <Sequence from={832} durationInFrames={36} name="Impact into 200+ Bridge">
          <Audio src={staticFile("sfx/impact-bass-1.mp3")} volume={0.38} />
        </Sequence>
        <Sequence from={834} durationInFrames={32} name="Whoosh into 200+ Bridge">
          <Audio src={staticFile("sfx/whoosh-short.mp3")} volume={0.32} />
        </Sequence>
        <Sequence from={862} durationInFrames={20} name="Bridge Directory Cascade">
          <Audio src={staticFile("sfx/pop.mp3")} volume={0.32} />
        </Sequence>
        <Sequence from={902} durationInFrames={36} name="200+ Sites Lock Chime">
          <Audio src={staticFile("sfx/chime.mp3")} volume={0.34} />
        </Sequence>

        <Sequence from={960} durationInFrames={24} name="Whoosh into CTA">
          <Audio src={staticFile("sfx/whoosh.wav")} volume={0.32} />
        </Sequence>
        <Sequence from={1002} durationInFrames={20} name="Floating Comment Pop">
          <Audio src={staticFile("sfx/pop.mp3")} volume={0.28} />
        </Sequence>
        <Sequence from={1094} durationInFrames={30} name="Comment Typing">
          <Audio src={staticFile("sfx/typing.mp3")} volume={0.3} />
        </Sequence>
        <Sequence from={1130} durationInFrames={42} name="Auto-DM Notification">
          <Audio src={staticFile("sfx/notification.mp3")} volume={0.38} />
        </Sequence>
        <Sequence from={1134} durationInFrames={40} name="DM Reply Ding">
          <Audio src={staticFile("sfx/ding.wav")} volume={0.3} />
        </Sequence>
      </Track>
    </AbsoluteFill>
  );
};
