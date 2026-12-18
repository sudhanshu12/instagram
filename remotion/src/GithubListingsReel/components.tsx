import React from "react";
import { Video } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { CaptionCue } from "./captions";
import { SAVEO_MONO, SAVEO_SANS } from "./fonts";

export const SAVEO_THEME = {
  bg: "#070606",
  bgElevated: "#110F0F",
  bgTerminal: "#0D0C0C",
  cream: "#EEE9DE",
  creamSurface: "#E4DDD0",
  creamBorder: "#D6CFC1",
  ink: "#141414",
  warmWhite: "#EFE9DF",
  taupe: "#8E877D",
  taupeDark: "#6E6A63",
  pink: "#DF3C8A",
  pinkGlow: "rgba(223, 60, 138, 0.34)",
  green: "#24B47E",
  borderSubtle: "rgba(239, 233, 223, 0.10)",
} as const;

// ---------------------------------------------------------------------------
// Background Canvas — Saveo Obsidian with subtle warm/pink radial bloom
// ---------------------------------------------------------------------------
export const ObsidianStageBg: React.FC<{
  readonly accentStrength?: number;
}> = ({ accentStrength = 1 }) => {
  const frame = useCurrentFrame();
  const driftX = Math.sin(frame * 0.025) * 28;
  const driftY = Math.cos(frame * 0.02) * 20;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: SAVEO_THEME.bg,
        overflow: "hidden",
      }}
    >
      {/* Subtle pink ambient bloom */}
      <div
        style={{
          position: "absolute",
          left: `${520 + driftX}px`,
          top: `${160 + driftY}px`,
          width: 780,
          height: 780,
          borderRadius: "50%",
          background: `radial-gradient(circle, rgba(223, 60, 138, ${0.14 * accentStrength}) 0%, rgba(223, 60, 138, 0) 68%)`,
          filter: "blur(40px)",
          pointerEvents: "none",
        }}
      />
      {/* Warm cream subtle floor glow */}
      <div
        style={{
          position: "absolute",
          left: `${-180 - driftX * 0.5}px`,
          top: `${980 - driftY}px`,
          width: 820,
          height: 820,
          borderRadius: "50%",
          background: `radial-gradient(circle, rgba(238, 233, 222, ${0.06 * accentStrength}) 0%, rgba(238, 233, 222, 0) 65%)`,
          filter: "blur(45px)",
          pointerEvents: "none",
        }}
      />
      {/* Minimal architectural dot matrix */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "radial-gradient(rgba(239, 233, 223, 0.055) 1px, transparent 1px)",
          backgroundSize: "34px 34px",
          maskImage:
            "linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.12) 55%, rgba(0,0,0,0.35) 100%)",
          WebkitMaskImage:
            "linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.12) 55%, rgba(0,0,0,0.35) 100%)",
          pointerEvents: "none",
        }}
      />
      {/* Subtle SVG noise dither overlay to eliminate 8-bit dark gradient banding */}
      <svg
        width="100%"
        height="100%"
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.045,
          mixBlendMode: "overlay",
          pointerEvents: "none",
        }}
      >
        <filter id="saveoDither">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="2"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#saveoDither)" />
      </svg>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Eyebrow Pill — Glowing hot pink dot + uppercase JetBrains Mono label
// ---------------------------------------------------------------------------
export const SaveoEyebrow: React.FC<{
  readonly label: string;
  readonly delay?: number;
}> = ({ label, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({
    frame: frame - delay,
    fps,
    config: { damping: 20, stiffness: 220 },
  });

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 12,
        opacity: interpolate(enter, [0, 1], [0, 1]),
        transform: `translateY(${interpolate(enter, [0, 1], [10, 0])}px)`,
      }}
    >
      <span
        style={{
          width: 10,
          height: 10,
          borderRadius: "50%",
          backgroundColor: SAVEO_THEME.pink,
          boxShadow: `0 0 14px ${SAVEO_THEME.pink}, 0 0 28px ${SAVEO_THEME.pinkGlow}`,
          display: "inline-block",
        }}
      />
      <span
        style={{
          fontFamily: SAVEO_MONO,
          fontSize: 22,
          fontWeight: 600,
          letterSpacing: "0.14em",
          color: SAVEO_THEME.taupe,
          textTransform: "uppercase",
        }}
      >
        {label}
      </span>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Saveo Portrait Speaker Frame — Clean framed video container (zero wall smudge)
// ---------------------------------------------------------------------------
export const SaveoBlendedSpeaker: React.FC<{
  readonly src: string;
  readonly frameTopPx?: number;
  readonly frameHeightPx?: number;
  readonly videoOffsetY?: number;
  readonly zoomEnd?: number;
  readonly muted?: boolean;
}> = ({
  src,
  frameTopPx = 685,
  frameHeightPx = 1045,
  videoOffsetY = -125,
  zoomEnd = 1.03,
  muted = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const scale = interpolate(frame, [0, durationInFrames], [1.0, zoomEnd], {
    extrapolateRight: "clamp",
  });

  const enter = spring({
    frame,
    fps,
    config: { damping: 22, stiffness: 180 },
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 44,
        right: 44,
        top: frameTopPx,
        height: frameHeightPx,
        borderRadius: 38,
        overflow: "hidden",
        border: "1px solid rgba(239, 233, 223, 0.14)",
        boxShadow:
          "0 36px 90px rgba(0, 0, 0, 0.72), 0 0 60px rgba(223, 60, 138, 0.10)",
        backgroundColor: "#0D0C0C",
        opacity: interpolate(enter, [0, 1], [0.92, 1]),
        transform: `translateY(${interpolate(enter, [0, 1], [12, 0])}px)`,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: -44,
          right: -44,
          top: videoOffsetY,
          height: 1920,
          transform: `scale(${scale})`,
          transformOrigin: "54% 55%",
        }}
      >
        <Video
          src={staticFile(src)}
          muted={muted}
          objectFit="cover"
          style={{
            width: 1080,
            height: 1920,
            filter: "contrast(1.06) brightness(0.95) saturate(0.94)",
          }}
        />
      </div>

      {/* Subtle corner/edge moody vignette inside frame */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 92% 86% at 58% 48%, rgba(7,6,6,0) 56%, rgba(7,6,6,0.52) 100%)",
        }}
      />

      {/* Clean bottom scrim inside frame for IG safe-zone caption contrast */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 310,
          background:
            "linear-gradient(180deg, rgba(7,6,6,0) 0%, rgba(7,6,6,0.68) 58%, rgba(7,6,6,0.92) 100%)",
        }}
      />
    </div>
  );
};

// ---------------------------------------------------------------------------
// Bottom Short-Phrase Caption (Saveo House Style)
// ---------------------------------------------------------------------------
export const SaveoBottomCaption: React.FC<{
  readonly cues: readonly CaptionCue[];
}> = ({ cues }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const active = cues.find(
    (c) => frame >= c.startFrame && frame <= c.endFrame
  );
  if (!active) return null;

  const pop = spring({
    frame: frame - active.startFrame,
    fps,
    config: { damping: 22, stiffness: 280 },
  });

  const renderText = () => {
    if (!active.highlight || !active.text.includes(active.highlight)) {
      return active.text;
    }
    const idx = active.text.indexOf(active.highlight);
    const before = active.text.slice(0, idx);
    const after = active.text.slice(idx + active.highlight.length);
    return (
      <>
        {before}
        <span style={{ color: SAVEO_THEME.pink }}>{active.highlight}</span>
        {after}
      </>
    );
  };

  return (
    <div
      style={{
        position: "absolute",
        left: 72,
        right: 72,
        bottom: 245,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          fontFamily: SAVEO_SANS,
          fontSize: 44,
          fontWeight: 700,
          lineHeight: 1.2,
          letterSpacing: "-0.02em",
          color: "#FFFFFF",
          textAlign: "center",
          padding: "10px 24px",
          borderRadius: 18,
          backgroundColor: "rgba(7, 6, 6, 0.72)",
          border: "1px solid rgba(239, 233, 223, 0.12)",
          boxShadow: "0 12px 34px rgba(0, 0, 0, 0.55)",
          transform: `translateY(${interpolate(pop, [0, 1], [8, 0])}px) scale(${interpolate(pop, [0, 1], [0.96, 1])})`,
          opacity: interpolate(pop, [0, 1], [0, 1]),
        }}
      >
        {renderText()}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Typing Test Expert Browser Showcase (Demo Beat 2A: 0-148f)
// ---------------------------------------------------------------------------
export const TypingTestExpertBrowserCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardEnter = spring({
    frame: frame - 4,
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  // Animated cursor moves onto CTA button around f 75..106 and clicks at f 110
  const cursorOpacity = interpolate(frame, [58, 72, 138, 146], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const cursorX = interpolate(frame, [62, 102], [790, 420], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const cursorY = interpolate(frame, [62, 102], [1160, 1004], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const clickPress =
    frame >= 108 && frame <= 118
      ? interpolate(frame, [108, 112, 118], [1, 0.94, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;

  const launchedBadge = spring({
    frame: frame - 114,
    fps,
    config: { damping: 16, stiffness: 220 },
  });

  return (
    <div
      style={{
        position: "relative",
        width: 924,
        borderRadius: 32,
        backgroundColor: "#111816",
        border: "1px solid rgba(239, 233, 223, 0.14)",
        boxShadow:
          "0 36px 90px rgba(0, 0, 0, 0.65), 0 0 60px rgba(223, 60, 138, 0.08)",
        overflow: "hidden",
        transform: `translateY(${interpolate(cardEnter, [0, 1], [44, 0])}px) scale(${interpolate(cardEnter, [0, 1], [0.95, 1])})`,
        opacity: interpolate(cardEnter, [0, 1], [0, 1]),
      }}
    >
      {/* Minimal browser chrome */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "20px 28px",
          backgroundColor: "#0B0C0C",
          borderBottom: "1px solid rgba(239, 233, 223, 0.08)",
        }}
      >
        <div style={{ display: "flex", gap: 10 }}>
          <span
            style={{
              width: 13,
              height: 13,
              borderRadius: "50%",
              backgroundColor: "#FF5F56",
            }}
          />
          <span
            style={{
              width: 13,
              height: 13,
              borderRadius: "50%",
              backgroundColor: "#FFBD2E",
            }}
          />
          <span
            style={{
              width: 13,
              height: 13,
              borderRadius: "50%",
              backgroundColor: "#27C93F",
            }}
          />
        </div>
        <div
          style={{
            fontFamily: SAVEO_MONO,
            fontSize: 20,
            color: SAVEO_THEME.warmWhite,
            backgroundColor: "rgba(255,255,255,0.06)",
            padding: "8px 22px",
            borderRadius: 999,
            border: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          skills.typingtestexpert.com
        </div>
        <div
          style={{
            fontFamily: SAVEO_MONO,
            fontSize: 18,
            color: SAVEO_THEME.green,
            fontWeight: 700,
          }}
        >
          ● LIVE
        </div>
      </div>

      {/* Product interior faithfully mirroring typingtestexpert.com */}
      <div
        style={{
          padding: "46px 46px 50px",
          background:
            "radial-gradient(circle at 80% 15%, rgba(255, 138, 43, 0.14) 0%, rgba(17, 24, 22, 0) 55%), linear-gradient(180deg, #121D1A 0%, #0D1211 100%)",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 34,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                backgroundColor: "#FF7B29",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: SAVEO_SANS,
                fontWeight: 800,
                fontSize: 24,
                color: "#141414",
              }}
            >
              T
            </div>
            <span
              style={{
                fontFamily: SAVEO_SANS,
                fontSize: 28,
                fontWeight: 700,
                color: "#F6F3EC",
              }}
            >
              Typing Test Expert
            </span>
          </div>
          <div
            style={{
              fontFamily: SAVEO_MONO,
              fontSize: 17,
              fontWeight: 600,
              color: "#FF9F5A",
              backgroundColor: "rgba(255, 123, 41, 0.14)",
              border: "1px solid rgba(255, 123, 41, 0.3)",
              padding: "8px 16px",
              borderRadius: 999,
            }}
          >
            KIDS AGES 3–14
          </div>
        </div>

        {/* Hero Headline */}
        <div
          style={{
            fontFamily: SAVEO_SANS,
            fontSize: 48,
            fontWeight: 800,
            lineHeight: 1.12,
            letterSpacing: "-0.025em",
            color: SAVEO_THEME.warmWhite,
            marginBottom: 22,
          }}
        >
          Your Child Can Type Without Looking —{" "}
          <span style={{ color: "#FF8E42" }}>in Just 15 Min a Day</span>
        </div>

        <div
          style={{
            fontFamily: SAVEO_SANS,
            fontSize: 25,
            lineHeight: 1.45,
            color: "#B4BDB8",
            marginBottom: 36,
          }}
        >
          52 fun, game-like lessons turning hunt-and-peck typing into confident
          10-finger muscle memory.
        </div>

        {/* Feature metrics strip */}
        <div
          style={{
            display: "flex",
            gap: 16,
            marginBottom: 24,
          }}
        >
          {[
            { k: "52", v: "Game Lessons" },
            { k: "15m", v: "Daily Focus" },
            { k: "₹499", v: "Full Year (80% Off)" },
          ].map((stat) => (
            <div
              key={stat.k}
              style={{
                flex: 1,
                padding: "18px 20px",
                borderRadius: 18,
                backgroundColor: "rgba(255, 255, 255, 0.04)",
                border: "1px solid rgba(255, 255, 255, 0.08)",
              }}
            >
              <div
                style={{
                  fontFamily: SAVEO_SANS,
                  fontSize: 32,
                  fontWeight: 800,
                  color: SAVEO_THEME.warmWhite,
                }}
              >
                {stat.k}
              </div>
              <div
                style={{
                  fontFamily: SAVEO_MONO,
                  fontSize: 16,
                  color: SAVEO_THEME.taupe,
                  marginTop: 4,
                }}
              >
                {stat.v}
              </div>
            </div>
          ))}
        </div>

        {/* Live gamified keycap drill strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 20px",
            borderRadius: 16,
            backgroundColor: "rgba(0, 0, 0, 0.28)",
            border: "1px solid rgba(255, 255, 255, 0.07)",
            marginBottom: 26,
          }}
        >
          <div style={{ display: "flex", gap: 10 }}>
            {["T", "Y", "P", "E"].map((ch, idx) => {
              const activeKey = Math.floor(frame / 14) % 4 === idx;
              return (
                <div
                  key={ch}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 11,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: SAVEO_MONO,
                    fontSize: 20,
                    fontWeight: 700,
                    backgroundColor: activeKey
                      ? "#FF7B29"
                      : "rgba(255,255,255,0.06)",
                    color: activeKey ? "#141414" : SAVEO_THEME.warmWhite,
                    border: activeKey
                      ? "1px solid #FFB380"
                      : "1px solid rgba(255,255,255,0.1)",
                    transform: activeKey ? "translateY(-2px)" : "translateY(0px)",
                  }}
                >
                  {ch}
                </div>
              );
            })}
          </div>
          <div
            style={{
              fontFamily: SAVEO_MONO,
              fontSize: 18,
              color: "#FF9F5A",
              fontWeight: 700,
            }}
          >
            {Math.round(
              interpolate(frame, [0, 110], [32, 48], {
                extrapolateRight: "clamp",
              })
            )}{" "}
            WPM · 99% ACC
          </div>
        </div>

        {/* Primary CTA button with click ripple */}
        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 20,
          }}
        >
          <div
            style={{
              flex: 1,
              padding: "22px 30px",
              borderRadius: 999,
              background:
                "linear-gradient(90deg, #FF7B29 0%, #DF3C8A 100%)",
              color: "#FFFFFF",
              fontFamily: SAVEO_SANS,
              fontSize: 25,
              fontWeight: 800,
              textAlign: "center",
              boxShadow: "0 12px 34px rgba(223, 60, 138, 0.32)",
              transform: `scale(${clickPress})`,
            }}
          >
            Start 7-Day Free Trial — No Card Required
          </div>
          {frame >= 109 && frame <= 134 && (
            <div
              style={{
                position: "absolute",
                left: "39%",
                top: "50%",
                width: 90,
                height: 90,
                marginLeft: -45,
                marginTop: -45,
                borderRadius: "50%",
                border: `3px solid ${SAVEO_THEME.warmWhite}`,
                transform: `scale(${interpolate(frame, [109, 134], [0.25, 1.9], { extrapolateRight: "clamp" })})`,
                opacity: interpolate(frame, [109, 134], [0.9, 0], {
                  extrapolateRight: "clamp",
                }),
                pointerEvents: "none",
              }}
            />
          )}
        </div>

        {/* Post-click launched confirmation strip */}
        {frame >= 114 && (
          <div
            style={{
              marginTop: 22,
              padding: "14px 20px",
              borderRadius: 14,
              backgroundColor: "rgba(36, 180, 126, 0.14)",
              border: "1px solid rgba(36, 180, 126, 0.35)",
              fontFamily: SAVEO_MONO,
              fontSize: 19,
              color: "#6EE7B7",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              opacity: interpolate(launchedBadge, [0, 1], [0, 1]),
              transform: `translateY(${interpolate(launchedBadge, [0, 1], [10, 0])}px)`,
            }}
          >
            <span>✓ PRODUCT LAUNCHED — READY FOR DISTRIBUTION</span>
            <span>NEXT →</span>
          </div>
        )}
      </div>

      {/* Cursor overlay inside card coordinates */}
      <svg
        width="44"
        height="44"
        viewBox="0 0 24 24"
        style={{
          position: "absolute",
          left: cursorX - 90,
          top: cursorY - 340,
          opacity: cursorOpacity,
          filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.6))",
          pointerEvents: "none",
        }}
      >
        <path
          d="M5 3L19 12L12 14L9 21L5 3Z"
          fill="#FFFFFF"
          stroke="#141414"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Dark Code / Terminal Repo Card (Saveo House Style — Beat 2B: 148-272f)
// ---------------------------------------------------------------------------
export const DarkTerminalRepoCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame: frame - 3,
    fps,
    config: { damping: 18, stiffness: 170 },
  });

  const commandText = "[200+-startup-listings]";
  const typedCount = Math.floor(
    interpolate(frame, [8, 34], [0, commandText.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );

  const scanPct = interpolate(frame, [28, 86], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const rolledCount = Math.round(
    interpolate(frame, [28, 86], [0, 200], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    })
  );

  const directories = [
    "PeerPush",
    "Firsto",
    "BetaList",
    "SaaSHub",
    "Toolify",
    "+195 more",
  ];

  return (
    <div
      style={{
        width: 924,
        borderRadius: 34,
        backgroundColor: SAVEO_THEME.bgTerminal,
        border: "1px solid rgba(239, 233, 223, 0.14)",
        boxShadow:
          "0 36px 90px rgba(0,0,0,0.7), 0 0 70px rgba(223, 60, 138, 0.11)",
        overflow: "hidden",
        transform: `translateY(${interpolate(enter, [0, 1], [40, 0])}px) scale(${interpolate(enter, [0, 1], [0.95, 1])})`,
        opacity: interpolate(enter, [0, 1], [0, 1]),
      }}
    >
      {/* Terminal header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "22px 30px",
          backgroundColor: "#151313",
          borderBottom: "1px solid rgba(239, 233, 223, 0.08)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              width: 13,
              height: 13,
              borderRadius: "50%",
              backgroundColor: "#FF5F56",
            }}
          />
          <span
            style={{
              width: 13,
              height: 13,
              borderRadius: "50%",
              backgroundColor: "#FFBD2E",
            }}
          />
          <span
            style={{
              width: 13,
              height: 13,
              borderRadius: "50%",
              backgroundColor: "#27C93F",
            }}
          />
          <span
            style={{
              marginLeft: 14,
              fontFamily: SAVEO_MONO,
              fontSize: 20,
              color: SAVEO_THEME.taupe,
            }}
          >
            muse-agent — browser-automation
          </span>
        </div>
        <span
          style={{
            fontFamily: SAVEO_MONO,
            fontSize: 18,
            fontWeight: 700,
            color: SAVEO_THEME.pink,
            padding: "6px 14px",
            borderRadius: 999,
            backgroundColor: "rgba(223, 60, 138, 0.12)",
            border: "1px solid rgba(223, 60, 138, 0.35)",
          }}
        >
          MUSE FROM META
        </span>
      </div>

      {/* Code / Repo prompt body */}
      <div style={{ padding: "42px 42px 44px" }}>
        <div
          style={{
            fontFamily: SAVEO_MONO,
            fontSize: 19,
            color: SAVEO_THEME.taupe,
            marginBottom: 14,
            letterSpacing: "0.06em",
          }}
        >
          // INPUT REPOSITORY
        </div>

        {/* Typed anonymized GitHub repo box — single-line nowrap, zero cursor jump */}
        <div
          style={{
            position: "relative",
            overflow: "hidden",
            padding: "24px 26px",
            borderRadius: 20,
            backgroundColor: "#171515",
            border: "1px solid rgba(223, 60, 138, 0.38)",
            fontFamily: SAVEO_MONO,
            fontSize: 22,
            fontWeight: 600,
            lineHeight: 1.4,
            whiteSpace: "nowrap",
            color: SAVEO_THEME.warmWhite,
            marginBottom: 30,
          }}
        >
          <span style={{ color: SAVEO_THEME.pink }}>$ muse submit </span>
          <span>--repo </span>
          <span style={{ color: "#93C5FD" }}>
            {commandText.slice(0, typedCount)}
          </span>
          <span
            style={{
              display: "inline-block",
              width: 10,
              height: 22,
              backgroundColor: SAVEO_THEME.pink,
              verticalAlign: "middle",
              marginLeft: 4,
              opacity: frame % 16 < 9 ? 1 : 0,
            }}
          />
          {/* Animated scan bar across bottom edge */}
          <div
            style={{
              position: "absolute",
              left: 0,
              bottom: 0,
              height: 4,
              width: `${scanPct}%`,
              background: `linear-gradient(90deg, ${SAVEO_THEME.pink}, #93C5FD)`,
            }}
          />
        </div>

        {/* Extracted target platforms */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 18,
          }}
        >
          <span
            style={{
              fontFamily: SAVEO_MONO,
              fontSize: 19,
              color: SAVEO_THEME.taupe,
            }}
          >
            PARSED TARGET DIRECTORIES
          </span>
          <span
            style={{
              fontFamily: SAVEO_MONO,
              fontSize: 20,
              fontWeight: 700,
              color: SAVEO_THEME.warmWhite,
            }}
          >
            {rolledCount >= 200 ? "200+" : rolledCount} FREE PLATFORMS FOUND
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 14,
            marginBottom: 24,
          }}
        >
          {directories.map((dir, i) => {
            const chipPop = spring({
              frame: frame - (36 + i * 6),
              fps,
              config: { damping: 18, stiffness: 220 },
            });
            const isOverflow = i === directories.length - 1;
            return (
              <div
                key={dir}
                style={{
                  fontFamily: SAVEO_MONO,
                  fontSize: 21,
                  fontWeight: 600,
                  padding: "12px 22px",
                  borderRadius: 14,
                  backgroundColor: isOverflow
                    ? "rgba(223, 60, 138, 0.16)"
                    : "rgba(239, 233, 223, 0.06)",
                  border: isOverflow
                    ? "1px solid rgba(223, 60, 138, 0.45)"
                    : "1px solid rgba(239, 233, 223, 0.12)",
                  color: isOverflow ? SAVEO_THEME.pink : SAVEO_THEME.warmWhite,
                  transform: `scale(${interpolate(chipPop, [0, 1], [0.85, 1])})`,
                  opacity: interpolate(chipPop, [0, 1], [0, 1]),
                }}
              >
                {dir}
              </div>
            );
          })}
        </div>

        {/* Streamed terminal agent logs */}
        <div
          style={{
            borderTop: "1px solid rgba(239, 233, 223, 0.08)",
            paddingTop: 18,
            fontFamily: SAVEO_MONO,
            fontSize: 18,
            lineHeight: 1.6,
            color: SAVEO_THEME.taupe,
          }}
        >
          <div
            style={{
              opacity: interpolate(frame, [66, 78], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              color: "#6EE7B7",
            }}
          >
            ✓ Filtered 200+ zero-cost startup directories
          </div>
          <div
            style={{
              opacity: interpolate(frame, [84, 96], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              color: SAVEO_THEME.warmWhite,
            }}
          >
            → Launching Muse browser worker...
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Saveo Cream Editorial Guide Card (Beat 2C: 272-522f)
// ---------------------------------------------------------------------------
export const SaveoCreamGuideCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardEnter = spring({
    frame: frame - 3,
    fps,
    config: { damping: 18, stiffness: 165 },
  });

  // Animated submission counter reaching 4 at frame 176 (local inside Beat 2C)
  const submittedCount = Math.min(
    4,
    Math.max(
      1,
      Math.floor(
        interpolate(frame, [20, 172], [1, 4.99], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      )
    )
  );

  const peerPushPop = spring({
    frame: frame - 42,
    fps,
    config: { damping: 18, stiffness: 200 },
  });

  const firstoPop = spring({
    frame: frame - 102,
    fps,
    config: { damping: 18, stiffness: 200 },
  });

  const finalCounterPop = spring({
    frame: frame - 170,
    fps,
    config: { damping: 14, stiffness: 220 },
  });

  const dotPulse = 0.55 + 0.45 * Math.sin(frame * 0.28);

  return (
    <div
      style={{
        width: 924,
        borderRadius: 42,
        backgroundColor: SAVEO_THEME.cream,
        border: `1px solid ${SAVEO_THEME.creamBorder}`,
        padding: "46px 46px 42px",
        boxShadow:
          "0 40px 100px rgba(0,0,0,0.68), 0 0 80px rgba(223, 60, 138, 0.14)",
        color: SAVEO_THEME.ink,
        transform: `translateY(${interpolate(cardEnter, [0, 1], [44, 0])}px) scale(${interpolate(cardEnter, [0, 1], [0.95, 1])})`,
        opacity: interpolate(cardEnter, [0, 1], [0, 1]),
      }}
    >
      {/* Top mono metadata row */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 26,
        }}
      >
        <span
          style={{
            fontFamily: SAVEO_MONO,
            fontSize: 20,
            fontWeight: 600,
            letterSpacing: "0.1em",
            color: SAVEO_THEME.taupeDark,
          }}
        >
          MUSE · AUTO-SUBMISSION
        </span>
        <span
          style={{
            fontFamily: SAVEO_MONO,
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: "0.08em",
            color: SAVEO_THEME.pink,
          }}
        >
          {String(submittedCount).padStart(2, "0")} / 200+ DONE
        </span>
      </div>

      {/* Editorial bold Saveo headline */}
      <div
        style={{
          fontFamily: SAVEO_SANS,
          fontSize: 58,
          fontWeight: 800,
          lineHeight: 1.07,
          letterSpacing: "-0.03em",
          color: SAVEO_THEME.ink,
          marginBottom: 30,
        }}
      >
        Autopilot listing.
        <br />
        <span style={{ color: SAVEO_THEME.pink }}>
          {submittedCount} of 200+ submitted.
        </span>
      </div>

      {/* Row 1: PeerPush Done */}
      <div
        style={{
          padding: "22px 26px",
          borderRadius: 24,
          backgroundColor: SAVEO_THEME.creamSurface,
          border: `1px solid ${SAVEO_THEME.creamBorder}`,
          marginBottom: 18,
          opacity: interpolate(peerPushPop, [0, 1], [0, 1]),
          transform: `translateY(${interpolate(peerPushPop, [0, 1], [16, 0])}px)`,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 8,
          }}
        >
          <span
            style={{
              fontFamily: SAVEO_SANS,
              fontSize: 30,
              fontWeight: 800,
              color: SAVEO_THEME.ink,
            }}
          >
            PeerPush
          </span>
          <span
            style={{
              fontFamily: SAVEO_MONO,
              fontSize: 18,
              fontWeight: 700,
              color: "#0F6D4B",
              backgroundColor: "rgba(36, 180, 126, 0.16)",
              padding: "6px 14px",
              borderRadius: 999,
            }}
          >
            SUBMITTED ✓
          </span>
        </div>
        <div
          style={{
            fontFamily: SAVEO_MONO,
            fontSize: 19,
            color: SAVEO_THEME.taupeDark,
            lineHeight: 1.45,
          }}
        >
          peerpush.com/p/typingtestexpert · Queue #17,347
          <br />
          $27 &quot;Launch now&quot; upsell declined · $0 spent
        </div>
      </div>

      {/* Row 2: Firsto Live with progress bar */}
      <div
        style={{
          padding: "22px 26px",
          borderRadius: 24,
          backgroundColor: "#141414",
          color: SAVEO_THEME.warmWhite,
          marginBottom: 24,
          opacity: interpolate(firstoPop, [0, 1], [0, 1]),
          transform: `translateY(${interpolate(firstoPop, [0, 1], [16, 0])}px)`,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 8,
          }}
        >
          <span
            style={{
              fontFamily: SAVEO_SANS,
              fontSize: 30,
              fontWeight: 800,
            }}
          >
            Firsto
          </span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              fontFamily: SAVEO_MONO,
              fontSize: 18,
              fontWeight: 700,
              color: SAVEO_THEME.pink,
            }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: "50%",
                backgroundColor: SAVEO_THEME.pink,
                opacity: dotPulse,
              }}
            />
            SUBMITTING NOW
          </span>
        </div>
        <div
          style={{
            fontFamily: SAVEO_MONO,
            fontSize: 19,
            color: SAVEO_THEME.taupe,
            marginBottom: 14,
          }}
        >
          Education &amp; Learning · Parents &amp; Students · Free Queue
        </div>
        <div
          style={{
            height: 6,
            borderRadius: 999,
            backgroundColor: "rgba(255,255,255,0.1)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${interpolate(frame, [104, 235], [14, 86], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}%`,
              borderRadius: 999,
              backgroundColor: SAVEO_THEME.pink,
            }}
          />
        </div>
      </div>

      {/* Counter Pill Callout */}
      {frame >= 170 && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "16px 24px",
            borderRadius: 18,
            backgroundColor: SAVEO_THEME.pink,
            color: "#FFFFFF",
            marginBottom: 26,
            transform: `scale(${interpolate(finalCounterPop, [0, 1], [0.92, 1])})`,
            opacity: interpolate(finalCounterPop, [0, 1], [0, 1]),
          }}
        >
          <span
            style={{
              fontFamily: SAVEO_SANS,
              fontSize: 26,
              fontWeight: 800,
            }}
          >
            4 / 200+ Directories Submitted
          </span>
          <span
            style={{
              fontFamily: SAVEO_MONO,
              fontSize: 19,
              fontWeight: 700,
            }}
          >
            100% AUTOPILOT
          </span>
        </div>
      )}

      {/* Saveo 3-segment progress indicator */}
      <div style={{ display: "flex", gap: 12 }}>
        {[0, 1, 2].map((seg) => {
          const active = seg <= 1 || frame >= 165;
          return (
            <div
              key={seg}
              style={{
                flex: 1,
                height: 8,
                borderRadius: 999,
                backgroundColor: active
                  ? SAVEO_THEME.pink
                  : SAVEO_THEME.creamBorder,
              }}
            />
          );
        })}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Saveo Dark iPhone + DM Popout Card (CTA Scene: 0-232f)
// ---------------------------------------------------------------------------
export const SaveoPhoneDMCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const phoneEnter = spring({
    frame: frame - 8,
    fps,
    config: { damping: 18, stiffness: 170 },
  });

  const commentPop = spring({
    frame: frame - 134,
    fps,
    config: { damping: 18, stiffness: 220 },
  });

  const dmPop = spring({
    frame: frame - 170,
    fps,
    config: { damping: 15, stiffness: 230 },
  });

  return (
    <div
      style={{
        position: "relative",
        width: 820,
        margin: "0 auto",
        transform: `translateY(${interpolate(phoneEnter, [0, 1], [32, 0])}px)`,
        opacity: interpolate(phoneEnter, [0, 1], [0, 1]),
      }}
    >
      {/* Sleek dark iPhone card frame */}
      <div
        style={{
          position: "relative",
          borderRadius: 38,
          backgroundColor: "#111010",
          border: "2px solid rgba(239, 233, 223, 0.16)",
          padding: "28px 34px 32px",
          boxShadow: "0 30px 80px rgba(0,0,0,0.7)",
        }}
      >
        {/* Ambient floating mini comment pills */}
        {frame >= 40 && (
          <div
            style={{
              position: "absolute",
              right: 28,
              top: -22,
              padding: "7px 16px",
              borderRadius: 999,
              backgroundColor: "#1E1B1C",
              border: "1px solid rgba(223, 60, 138, 0.45)",
              fontFamily: SAVEO_MONO,
              fontSize: 16,
              color: SAVEO_THEME.warmWhite,
              boxShadow: "0 10px 26px rgba(0,0,0,0.5)",
              transform: `translateY(${interpolate(frame, [40, 130], [10, -8], { extrapolateRight: "clamp" })}px)`,
              opacity: interpolate(frame, [40, 56], [0, 0.92], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            @dev_rohan: <span style={{ color: SAVEO_THEME.pink }}>GitHub</span>
          </div>
        )}
        {frame >= 82 && (
          <div
            style={{
              position: "absolute",
              left: 28,
              top: -20,
              padding: "7px 16px",
              borderRadius: 999,
              backgroundColor: "#1E1B1C",
              border: "1px solid rgba(239, 233, 223, 0.22)",
              fontFamily: SAVEO_MONO,
              fontSize: 16,
              color: SAVEO_THEME.warmWhite,
              boxShadow: "0 10px 26px rgba(0,0,0,0.5)",
              transform: `translateY(${interpolate(frame, [82, 165], [10, -8], { extrapolateRight: "clamp" })}px)`,
              opacity: interpolate(frame, [82, 98], [0, 0.92], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            @sara_builds: <span style={{ color: SAVEO_THEME.pink }}>GitHub</span>
          </div>
        )}
        {/* Dynamic island pill */}
        <div
          style={{
            width: 136,
            height: 22,
            borderRadius: 999,
            backgroundColor: "#040404",
            margin: "0 auto 24px",
            border: "1px solid rgba(255,255,255,0.08)",
          }}
        />

        {/* IG Comments header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingBottom: 16,
            borderBottom: "1px solid rgba(239, 233, 223, 0.08)",
            marginBottom: 20,
          }}
        >
          <span
            style={{
              fontFamily: SAVEO_SANS,
              fontSize: 24,
              fontWeight: 700,
              color: SAVEO_THEME.warmWhite,
            }}
          >
            Comments
          </span>
          <span
            style={{
              fontFamily: SAVEO_MONO,
              fontSize: 18,
              color: SAVEO_THEME.pink,
              fontWeight: 700,
            }}
          >
            AUTO-DM ACTIVE
          </span>
        </div>

        {/* User comment bubble */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "18px 22px",
            borderRadius: 20,
            backgroundColor: "#1B1919",
            border: "1px solid rgba(239, 233, 223, 0.10)",
            opacity: interpolate(commentPop, [0, 1], [0.45, 1]),
            transform: `scale(${interpolate(commentPop, [0, 1], [0.97, 1])})`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                background: `linear-gradient(135deg, ${SAVEO_THEME.pink}, #FF8E42)`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: SAVEO_SANS,
                fontWeight: 800,
                fontSize: 20,
                color: "#FFFFFF",
              }}
            >
              U
            </div>
            <div>
              <div
                style={{
                  fontFamily: SAVEO_MONO,
                  fontSize: 17,
                  color: SAVEO_THEME.taupe,
                }}
              >
                @founder_you
              </div>
              <div
                style={{
                  fontFamily: SAVEO_SANS,
                  fontSize: 28,
                  fontWeight: 800,
                  color: SAVEO_THEME.warmWhite,
                }}
              >
                GitHub
              </div>
            </div>
          </div>
          <span
            style={{
              fontFamily: SAVEO_MONO,
              fontSize: 18,
              fontWeight: 700,
              color: SAVEO_THEME.pink,
              padding: "8px 16px",
              borderRadius: 999,
              backgroundColor: "rgba(223, 60, 138, 0.14)",
            }}
          >
            TRIGGERED
          </span>
        </div>
      </div>

      {/* Floating Saveo Cream DM Reply Popout */}
      {frame >= 166 && (
        <div
          style={{
            marginTop: -12,
            marginLeft: 44,
            marginRight: 10,
            padding: "22px 28px",
            borderRadius: 26,
            backgroundColor: SAVEO_THEME.cream,
            color: SAVEO_THEME.ink,
            border: `2px solid ${SAVEO_THEME.pink}`,
            boxShadow:
              "0 24px 60px rgba(0,0,0,0.65), 0 0 40px rgba(223, 60, 138, 0.32)",
            transform: `translateY(${interpolate(dmPop, [0, 1], [18, 0])}px) scale(${interpolate(dmPop, [0, 1], [0.92, 1])})`,
            opacity: interpolate(dmPop, [0, 1], [0, 1]),
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 6,
            }}
          >
            <span
              style={{
                fontFamily: SAVEO_MONO,
                fontSize: 17,
                fontWeight: 700,
                color: SAVEO_THEME.pink,
                letterSpacing: "0.06em",
              }}
            >
              DIRECT MESSAGE SENT ✓
            </span>
            <span
              style={{
                fontFamily: SAVEO_MONO,
                fontSize: 16,
                color: SAVEO_THEME.taupeDark,
              }}
            >
              just now
            </span>
          </div>
          <div
            style={{
              fontFamily: SAVEO_SANS,
              fontSize: 25,
              fontWeight: 800,
              color: SAVEO_THEME.ink,
              marginBottom: 4,
            }}
          >
            Here&apos;s the 200+ Free Startup Listings Repo 👇
          </div>
          <div
            style={{
              fontFamily: SAVEO_MONO,
              fontSize: 18,
              color: SAVEO_THEME.taupeDark,
            }}
          >
            🔒 Link unlocked privately in your DM · Comment &ldquo;GitHub&rdquo;
          </div>
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Saveo 200+ Websites Cloned-Voice Motion Card (Scene 3 Bridge)
// ---------------------------------------------------------------------------
export const Saveo200PlusShowcaseCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardEnter = spring({
    frame: frame - 2,
    fps,
    config: { damping: 16, stiffness: 180 },
  });

  const countVal = Math.round(
    interpolate(frame, [10, 68], [12, 200], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    })
  );

  const sites = [
    "ProductHunt",
    "PeerPush",
    "Firsto",
    "BetaList",
    "SaaSHub",
    "Toolify",
    "LaunchingNext",
    "StartupBase",
    "AlternativeTo",
    "IndieHackers",
    "Fazier",
    "+190 More",
  ];

  const sweepX = interpolate(frame, [20, 110], [-20, 115], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "relative",
        width: 924,
        borderRadius: 42,
        backgroundColor: SAVEO_THEME.cream,
        border: `2px solid ${SAVEO_THEME.creamBorder}`,
        padding: "46px 46px 44px",
        color: SAVEO_THEME.ink,
        boxShadow:
          "0 40px 100px rgba(0,0,0,0.72), 0 0 90px rgba(223, 60, 138, 0.22)",
        overflow: "hidden",
        transform: `translateY(${interpolate(cardEnter, [0, 1], [44, 0])}px) scale(${interpolate(cardEnter, [0, 1], [0.94, 1])})`,
        opacity: interpolate(cardEnter, [0, 1], [0, 1]),
      }}
    >
      {/* Top mono telemetry */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 22,
        }}
      >
        <span
          style={{
            fontFamily: SAVEO_MONO,
            fontSize: 20,
            fontWeight: 700,
            color: SAVEO_THEME.taupeDark,
            letterSpacing: "0.08em",
          }}
        >
          ONE REPO · FULL DISTRIBUTION
        </span>
        <span
          style={{
            fontFamily: SAVEO_MONO,
            fontSize: 20,
            fontWeight: 700,
            color: "#0F6D4B",
            backgroundColor: "rgba(36, 180, 126, 0.16)",
            padding: "6px 16px",
            borderRadius: 999,
          }}
        >
          $0 AD SPEND
        </span>
      </div>

      {/* Big rolled number */}
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 18,
          marginBottom: 28,
        }}
      >
        <span
          style={{
            fontFamily: SAVEO_SANS,
            fontSize: 112,
            fontWeight: 800,
            lineHeight: 0.95,
            letterSpacing: "-0.04em",
            color: SAVEO_THEME.pink,
          }}
        >
          {countVal}+
        </span>
        <span
          style={{
            fontFamily: SAVEO_SANS,
            fontSize: 44,
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: "-0.02em",
            color: SAVEO_THEME.ink,
          }}
        >
          Websites
          <br />
          on Autopilot
        </span>
      </div>

      {/* Cascading directory chip grid */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 30,
        }}
      >
        {sites.map((site, i) => {
          const pop = spring({
            frame: frame - (14 + i * 4),
            fps,
            config: { damping: 16, stiffness: 240 },
          });
          const isHighlight = i === sites.length - 1;
          return (
            <div
              key={site}
              style={{
                fontFamily: SAVEO_MONO,
                fontSize: 20,
                fontWeight: 700,
                padding: "11px 20px",
                borderRadius: 14,
                backgroundColor: isHighlight
                  ? SAVEO_THEME.pink
                  : SAVEO_THEME.creamSurface,
                border: isHighlight
                  ? `1px solid ${SAVEO_THEME.pink}`
                  : `1px solid ${SAVEO_THEME.creamBorder}`,
                color: isHighlight ? "#FFFFFF" : SAVEO_THEME.ink,
                transform: `scale(${interpolate(pop, [0, 1], [0.82, 1])})`,
                opacity: interpolate(pop, [0, 1], [0, 1]),
              }}
            >
              {site}
            </div>
          );
        })}
      </div>

      {/* Bottom dark action strip */}
      <div
        style={{
          padding: "18px 24px",
          borderRadius: 20,
          backgroundColor: SAVEO_THEME.ink,
          color: SAVEO_THEME.warmWhite,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontFamily: SAVEO_MONO,
          fontSize: 20,
          fontWeight: 700,
        }}
      >
        <span>READY TO LAUNCH YOUR PRODUCT?</span>
        <span style={{ color: SAVEO_THEME.pink }}>200+ SITES ✓</span>
      </div>

      {/* Subtle pink specular light sweep */}
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: `${sweepX}%`,
          width: 120,
          background:
            "linear-gradient(90deg, rgba(223,60,138,0) 0%, rgba(223,60,138,0.14) 50%, rgba(223,60,138,0) 100%)",
          transform: "skewX(-18deg)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
};
