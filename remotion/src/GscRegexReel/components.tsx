import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { DISPLAY_FONT, MONO_FONT, UI_FONT } from "./fonts";
import lipSyncRaw from "./lip_sync.json";
import { HINGLISH_CAPTIONS, STEP_BADGES } from "./timeline";

const LIP_SYNC: ReadonlyArray<number> = lipSyncRaw;

export const REEL_THEME = {
  bgTop: "#F6F7FA",
  bgMid: "#ECEFF5",
  bgBottom: "#E1E6EE",
  ink: "#0F172A",
  inkMuted: "#475569",
  emerald: "#16884A",
  emeraldBright: "#10B981",
  emeraldSoft: "rgba(22, 136, 74, 0.12)",
  blueStart: "#2563EB",
  blueEnd: "#0F3A9E",
  googleBlue: "#1A73E8",
  claudeCoral: "#D97757",
  cardBg: "#FFFFFF",
  cardBorder: "rgba(15, 23, 42, 0.09)",
  cardShadow:
    "0 28px 65px rgba(15, 23, 42, 0.10), 0 8px 22px rgba(15, 23, 42, 0.05)",
} as const;

export const StudioCycloramaBg: React.FC = () => {
  const frame = useCurrentFrame();
  const shimmer = 0.65 + 0.35 * Math.sin(frame * 0.12);

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${REEL_THEME.bgTop} 0%, ${REEL_THEME.bgMid} 55%, ${REEL_THEME.bgBottom} 100%)`,
        overflow: "hidden",
      }}
    >
      {/* Subtle architectural studio grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
            linear-gradient(to right, rgba(15, 23, 42, 0.035) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(15, 23, 42, 0.035) 1px, transparent 1px)
          `,
          backgroundSize: "120px 120px",
        }}
      />

      {/* Center soft studio ambient light bloom (matching style refs) */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "45%",
          width: 1080,
          height: 1080,
          transform: "translate(-50%, -50%)",
          background:
            "radial-gradient(circle, rgba(255, 255, 255, 0.85) 0%, rgba(37, 99, 235, 0.05) 45%, rgba(16, 185, 129, 0.0) 74%)",
          pointerEvents: "none",
        }}
      />

      {/* Subtle corner studio vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at 50% 50%, transparent 56%, rgba(15, 23, 42, 0.07) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Subtle studio sparkles */}
      <svg
        width={22}
        height={22}
        viewBox="0 0 40 40"
        style={{
          position: "absolute",
          left: 56,
          bottom: 245,
          opacity: 0.6 * shimmer,
          rotate: `${frame * 0.4}deg`,
        }}
      >
        <path
          d="M20 0 C21.5 14 26 18.5 40 20 C26 21.5 21.5 26 20 40 C18.5 26 14 21.5 0 20 C14 18.5 18.5 14 20 0 Z"
          fill="#FFFFFF"
        />
      </svg>
      <svg
        width={18}
        height={18}
        viewBox="0 0 40 40"
        style={{
          position: "absolute",
          right: 60,
          top: 215,
          opacity: 0.55 * shimmer,
          rotate: `${-frame * 0.35}deg`,
        }}
      >
        <path
          d="M20 0 C21.5 14 26 18.5 40 20 C26 21.5 21.5 26 20 40 C18.5 26 14 21.5 0 20 C14 18.5 18.5 14 20 0 Z"
          fill="#FFFFFF"
        />
      </svg>
    </AbsoluteFill>
  );
};

export const TopHudBar: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  let activeStep = STEP_BADGES[0];
  for (const step of STEP_BADGES) {
    if (frame >= step.fromFrame) {
      activeStep = step;
    }
  }

  const localF = frame - activeStep.fromFrame;
  const pillSpring = spring({
    frame: localF,
    fps,
    config: { damping: 16, stiffness: 220 },
  });

  const pillScale = interpolate(pillSpring, [0, 1], [0.92, 1]);
  const pillOpacity =
    frame === 0
      ? 1
      : interpolate(localF, [0, 5], [0.4, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

  return (
    <div
      style={{
        position: "absolute",
        top: 68,
        left: 56,
        right: 56,
        zIndex: 80,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      {/* Center Emerald Step Pill */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          backgroundColor: REEL_THEME.emerald,
          borderRadius: 999,
          padding: "15px 34px",
          boxShadow: "0 14px 32px rgba(22, 136, 74, 0.28)",
          scale: `${pillScale}`,
          opacity: pillOpacity,
        }}
      >
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: 999,
            backgroundColor: "#A7F3D0",
          }}
        />
        <span
          style={{
            fontFamily: UI_FONT,
            fontSize: 30,
            fontWeight: 700,
            color: "#FFFFFF",
            letterSpacing: "-0.02em",
          }}
        >
          {activeStep.label}
        </span>
      </div>
    </div>
  );
};

export const BottomCaptionPill: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;
  const isPipMode = frame >= 410 && frame < 1914;

  const current = HINGLISH_CAPTIONS.find(
    (c) => sec >= c.startSec && sec < c.endSec
  );

  if (!current) {
    return null;
  }

  const localF = Math.max(0, (sec - current.startSec) * fps);
  const pop = spring({
    frame: localF,
    fps,
    config: { damping: 18, stiffness: 250 },
  });

  const renderText = () => {
    if (!current.highlight) {
      return current.text;
    }
    const idx = current.text
      .toLowerCase()
      .indexOf(current.highlight.toLowerCase());
    if (idx === -1) {
      return current.text;
    }
    const before = current.text.slice(0, idx);
    const match = current.text.slice(idx, idx + current.highlight.length);
    const after = current.text.slice(idx + current.highlight.length);
    return (
      <>
        {before}
        <span
          style={{
            color: REEL_THEME.emerald,
            fontWeight: 800,
          }}
        >
          {match}
        </span>
        {after}
      </>
    );
  };

  return (
    <div
      style={{
        position: "absolute",
        left: isPipMode ? 52 : 60,
        right: isPipMode ? 415 : 60,
        bottom: isPipMode ? 126 : 92,
        zIndex: 90,
        display: "flex",
        justifyContent: isPipMode ? "flex-start" : "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          backgroundColor: "rgba(255, 255, 255, 0.96)",
          borderRadius: 22,
          border: `1.5px solid ${REEL_THEME.cardBorder}`,
          borderLeft: `8px solid ${REEL_THEME.emerald}`,
          padding: isPipMode ? "18px 24px" : "20px 30px",
          boxShadow: "0 18px 42px rgba(15, 23, 42, 0.14)",
          maxWidth: isPipMode ? 610 : 960,
          scale: `${interpolate(pop, [0, 1], [0.95, 1])}`,
          opacity:
            frame === 0
              ? 1
              : interpolate(localF, [0, 4], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
        }}
      >
        <div
          style={{
            fontFamily: UI_FONT,
            fontSize: isPipMode ? 29 : 33,
            lineHeight: 1.32,
            fontWeight: 700,
            color: REEL_THEME.ink,
            textAlign: "left",
            letterSpacing: "-0.015em",
          }}
        >
          {renderText()}
        </div>
      </div>
    </div>
  );
};

export const StudioCardShell: React.FC<{
  readonly children: React.ReactNode;
  readonly headerTitle?: string;
  readonly headerBadge?: string;
  readonly footerLabel?: string;
  readonly style?: React.CSSProperties;
}> = ({ children, headerTitle, headerBadge, footerLabel, style }) => {
  return (
    <div
      style={{
        backgroundColor: REEL_THEME.cardBg,
        borderRadius: 34,
        border: `1.5px solid ${REEL_THEME.cardBorder}`,
        boxShadow: REEL_THEME.cardShadow,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        ...style,
      }}
    >
      {headerTitle ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "24px 32px 18px",
            borderBottom: "1px solid rgba(15, 23, 42, 0.07)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 4 }}>
              <div
                style={{
                  width: 6,
                  height: 14,
                  borderRadius: 3,
                  backgroundColor: "#F59E0B",
                }}
              />
              <div
                style={{
                  width: 6,
                  height: 20,
                  borderRadius: 3,
                  backgroundColor: "#2563EB",
                }}
              />
              <div
                style={{
                  width: 6,
                  height: 26,
                  borderRadius: 3,
                  backgroundColor: "#16884A",
                }}
              />
            </div>
            <span
              style={{
                fontFamily: UI_FONT,
                fontSize: 30,
                fontWeight: 800,
                color: REEL_THEME.ink,
                letterSpacing: "-0.02em",
              }}
            >
              {headerTitle}
            </span>
          </div>
          {headerBadge ? (
            <div
              style={{
                backgroundColor: REEL_THEME.emeraldSoft,
                color: REEL_THEME.emerald,
                fontFamily: MONO_FONT,
                fontSize: 20,
                fontWeight: 700,
                padding: "7px 16px",
                borderRadius: 999,
              }}
            >
              {headerBadge}
            </div>
          ) : null}
        </div>
      ) : null}

      <div style={{ position: "relative", flex: 1 }}>{children}</div>

      {footerLabel ? (
        <div
          style={{
            padding: "16px 32px 22px",
            textAlign: "center",
            fontFamily: UI_FONT,
            fontSize: 22,
            fontWeight: 600,
            color: REEL_THEME.inkMuted,
            borderTop: "1px solid rgba(15, 23, 42, 0.05)",
          }}
        >
          {footerLabel}
        </div>
      ) : null}
    </div>
  );
};

export const AnimatedCursor: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly clickFrame?: number;
  readonly scale?: number;
}> = ({ x, y, clickFrame, scale = 1 }) => {
  const frame = useCurrentFrame();

  const clickProgress =
    clickFrame !== undefined && frame >= clickFrame
      ? interpolate(frame, [clickFrame, clickFrame + 16], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.cubic),
        })
      : 0;

  const isPressing =
    clickFrame !== undefined && frame >= clickFrame && frame <= clickFrame + 5;
  const pointerScale = isPressing ? scale * 0.86 : scale;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        zIndex: 60,
        pointerEvents: "none",
      }}
    >
      {/* Expanding click ripple matching AQO7Ma */}
      {clickFrame !== undefined && frame >= clickFrame && clickProgress < 1 ? (
        <>
          <div
            style={{
              position: "absolute",
              left: -34,
              top: -34,
              width: 68,
              height: 68,
              borderRadius: 999,
              border: `4px solid ${REEL_THEME.emeraldBright}`,
              backgroundColor: "rgba(16, 185, 129, 0.20)",
              scale: `${0.4 + clickProgress * 1.45}`,
              opacity: 1 - clickProgress,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: -20,
              top: -20,
              width: 40,
              height: 40,
              borderRadius: 999,
              backgroundColor: "rgba(26, 115, 232, 0.25)",
              scale: `${0.5 + clickProgress * 1.1}`,
              opacity: (1 - clickProgress) * 0.85,
            }}
          />
        </>
      ) : null}

      {/* Crisp pointer cursor */}
      <svg
        width={46}
        height={54}
        viewBox="0 0 36 44"
        style={{
          scale: `${pointerScale}`,
          transformOrigin: "2px 2px",
          filter: "drop-shadow(0 6px 12px rgba(15, 23, 42, 0.28))",
        }}
      >
        <path
          d="M4 3 L4 34 L12 26 L18 39 L23 37 L17 24 L29 24 Z"
          fill="#0F172A"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

export const KineticBigHeadline: React.FC<{
  readonly text: string;
  readonly subtext?: string;
  readonly top?: number;
  readonly fontSize?: number;
  readonly accent?: "blue" | "emerald";
}> = ({ text, subtext, top = 210, fontSize = 136, accent = "blue" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const gradient =
    accent === "emerald"
      ? "linear-gradient(180deg, #10B981 0%, #047857 100%)"
      : "linear-gradient(180deg, #2563EB 0%, #0D3594 100%)";

  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 48,
        right: 48,
        zIndex: 12,
        textAlign: "center",
        scale: `${interpolate(enter, [0, 1], [0.84, 1])}`,
        opacity: interpolate(frame, [0, 6], [0.85, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      <div
        style={{
          fontFamily: DISPLAY_FONT,
          fontSize,
          fontWeight: 900,
          lineHeight: 0.95,
          letterSpacing: "-0.045em",
          background: gradient,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          filter: "drop-shadow(0 12px 28px rgba(37, 99, 235, 0.16))",
        }}
      >
        {text}
      </div>
      {subtext ? (
        <div
          style={{
            marginTop: 10,
            fontFamily: UI_FONT,
            fontSize: 44,
            fontWeight: 800,
            color: REEL_THEME.emerald,
            letterSpacing: "-0.025em",
          }}
        >
          {subtext}
        </div>
      ) : null}
    </div>
  );
};

const CHAR_MOUTH_FILES = [
  "seo-regex-reel/char-mouth-0.png",
  "seo-regex-reel/char-mouth-1.png",
  "seo-regex-reel/char-mouth-2.png",
  "seo-regex-reel/char-mouth-3.png",
  "seo-regex-reel/char-mouth-4.png",
] as const;

export const LiveTalkingSpeaker: React.FC = () => {
  const frame = useCurrentFrame();

  const viseme = LIP_SYNC[Math.min(frame, LIP_SYNC.length - 1)] ?? 0;

  // Circle mode progress (0 = Zoom Big cutout, 1 = Inside Studio Circle)
  // 0..76f: Zoom Big | 88..244f: Circle | 256..406f: Zoom Big | 418..1908f: Circle | 1922..2160f: Zoom Big
  const circleProgress = interpolate(
    frame,
    [0, 76, 88, 244, 256, 406, 418, 1908, 1922],
    [0, 0, 1, 1, 0, 0, 1, 1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    }
  );

  // Subtle larger circle pulse on Scene 6 Rank #1 + AI Cited beat (1755..1908f)
  const circleSizeBoost = interpolate(frame, [1750, 1768, 1906, 1922], [0, 36, 36, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Container geometry: smoothly interpolates between Zoom Big (1100x1124 aspect) & Circle (300x300 / 310x310)
  const bigWidth = interpolate(
    frame,
    [0, 244, 256, 406, 1908, 1922],
    [980, 980, 920, 920, 920, 760],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const bigHeight = Math.round(bigWidth * (1124 / 1100));

  const circleSize =
    interpolate(frame, [88, 244, 418, 1908], [285, 285, 310, 310], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) + circleSizeBoost;

  const width = interpolate(circleProgress, [0, 1], [bigWidth, circleSize]);
  const height = interpolate(circleProgress, [0, 1], [bigHeight, circleSize]);

  const bigLeft = interpolate(
    frame,
    [0, 244, 256, 406, 1908, 1922],
    [50, 50, 80, 80, 80, 360],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const circleLeft = interpolate(
    frame,
    [88, 244, 406, 418, 1750, 1768, 1908],
    [397, 397, 712, 712, 712, 682, 682],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const left = interpolate(circleProgress, [0, 1], [bigLeft, circleLeft]);

  const bigBottom = interpolate(
    frame,
    [0, 244, 256, 406, 1908, 1922],
    [-40, -40, -30, -30, -30, 360],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const circleBottom = interpolate(
    frame,
    [88, 244, 406, 418, 1908],
    [245, 245, 86, 86, 86],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const bottom = interpolate(circleProgress, [0, 1], [bigBottom, circleBottom]);

  // Inside circle, zoom onto face/head cleanly (no jitter, steady framing)
  const innerScale = interpolate(circleProgress, [0, 1], [1.0, 1.52]);
  const innerTranslateY = interpolate(circleProgress, [0, 1], [0, 34]);

  const borderRadius = circleProgress > 0.1 ? Math.round(circleProgress * 999) : 0;
  const isProofCircle = frame >= 80 && frame < 248;
  const isPipCircle = frame >= 410 && frame < 1914;
  const zIndex = isProofCircle ? 38 : isPipCircle ? 68 : 26;

  return (
    <div
      style={{
        position: "absolute",
        bottom,
        left,
        width,
        height,
        zIndex,
        pointerEvents: "none",
        borderRadius,
        overflow: circleProgress > 0.05 ? "hidden" : "visible",
        backgroundColor:
          circleProgress > 0.05
            ? `rgba(238, 242, 248, ${circleProgress})`
            : "transparent",
        border:
          circleProgress > 0.05
            ? `${Math.round(6 * circleProgress)}px solid rgba(255, 255, 255, ${circleProgress})`
            : "none",
        boxShadow:
          circleProgress > 0.05
            ? `0 0 0 ${Math.round(4 * circleProgress)}px rgba(22, 136, 74, ${0.85 * circleProgress}), 0 22px 46px rgba(15, 23, 42, ${0.22 * circleProgress})`
            : "none",
      }}
    >
      {CHAR_MOUTH_FILES.map((file, idx) => (
        <Img
          key={file}
          src={staticFile(file)}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "contain",
            display: "block",
            scale: `${innerScale}`,
            translate: `0px ${innerTranslateY}px`,
            transformOrigin: "50% 34%",
            opacity: viseme === idx ? 1 : 0,
            filter:
              circleProgress < 0.2
                ? "drop-shadow(0 18px 34px rgba(15,23,42,0.16))"
                : "none",
          }}
        />
      ))}
    </div>
  );
};

export const SpotlightRing: React.FC<{
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly borderRadius?: number;
  readonly color?: string;
  readonly enterFrame?: number;
}> = ({
  left,
  top,
  width,
  height,
  borderRadius = 14,
  color = REEL_THEME.emeraldBright,
  enterFrame = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const localF = Math.max(0, frame - enterFrame);
  const pop = spring({
    frame: localF,
    fps,
    config: { damping: 14, stiffness: 200 },
  });
  const pulse = 0.78 + 0.22 * Math.sin(localF * 0.25);

  if (frame < enterFrame) {
    return null;
  }

  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        width,
        height,
        borderRadius,
        border: `4px solid ${color}`,
        backgroundColor: "rgba(16, 185, 129, 0.10)",
        boxShadow: `0 0 0 6px rgba(16, 185, 129, ${0.14 * pulse}), 0 10px 26px rgba(16, 185, 129, 0.22)`,
        scale: `${interpolate(pop, [0, 1], [0.9, 1])}`,
        opacity: interpolate(localF, [0, 6], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        pointerEvents: "none",
      }}
    />
  );
};
