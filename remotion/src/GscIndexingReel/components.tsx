import React from "react";
import { Video } from "@remotion/media";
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
import {
  DISPLAY_CONDENSED,
  MONO_UI,
  SANS_UI,
  SERIF_ITALIC,
} from "./fonts";

export const THEME = {
  cream: "#F3EFE7",
  creamLight: "#FAF7F2",
  ink: "#181715",
  inkMuted: "#6F6A61",
  red: "#D63333",
  redDark: "#B02222",
  green: "#0F9D58",
  blue: "#2563EB",
  cardBg: "#FFFFFF",
  darkBg: "#151618",
  darkPanel: "#1E2024",
  borderSoft: "rgba(24, 23, 21, 0.12)",
};

// ---------------------------------------------------------------------------
// 1. Warm Cream Editorial Paper + Subtle Graph Grid
// ---------------------------------------------------------------------------
export const EditorialPaperBg: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: THEME.cream,
        backgroundImage: `
          radial-gradient(circle at 50% 25%, rgba(255,255,255,0.65) 0%, rgba(243,239,231,0) 70%),
          linear-gradient(to right, rgba(24,23,21,0.035) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(24,23,21,0.035) 1px, transparent 1px)
        `,
        backgroundSize: "100% 100%, 48px 48px, 48px 48px",
      }}
    />
  );
};

// ---------------------------------------------------------------------------
// 1b. Live Raw Video with Smooth Top-Edge Gradient Blend into Cream Paper
// ---------------------------------------------------------------------------
export const BlendedRawVideo: React.FC<{
  readonly name: string;
  readonly src: string;
  readonly trimBefore?: number;
  readonly topOffsetPx?: number;
  readonly fadeStartPx?: number;
  readonly fadeEndPx?: number;
  readonly scale?: number;
}> = ({
  name,
  src,
  trimBefore = 0,
  topOffsetPx = 115,
  fadeStartPx = 540,
  fadeEndPx = 805,
  scale = 1,
}) => {
  const localStart = Math.max(0, fadeStartPx - topOffsetPx);
  const localEnd = Math.max(localStart + 60, fadeEndPx - topOffsetPx);
  const maskGradient = `linear-gradient(to bottom, rgba(0,0,0,0) 0px, rgba(0,0,0,0) ${localStart}px, rgba(0,0,0,0.58) ${Math.round(
    (localStart + localEnd) / 2
  )}px, rgba(0,0,0,1) ${localEnd}px, rgba(0,0,0,1) 100%)`;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: topOffsetPx,
        height: 1920,
        scale: `${scale}`,
        transformOrigin: "50% 60%",
        WebkitMaskImage: maskGradient,
        maskImage: maskGradient,
        pointerEvents: "none",
        zIndex: 12,
      }}
    >
      <Video
        name={name}
        src={staticFile(src)}
        trimBefore={trimBefore}
        muted
        objectFit="cover"
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
};
// ---------------------------------------------------------------------------
export const TopTelemetryBar: React.FC<{
  readonly leftLabel: string;
  readonly rightLabel: string;
}> = ({ leftLabel, rightLabel }) => {
  return (
    <div
      style={{
        position: "absolute",
        top: 200,
        left: 64,
        right: 64,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        paddingBottom: 12,
        borderBottom: "1px solid rgba(24,23,21,0.12)",
        zIndex: 50,
      }}
    >
      <span
        style={{
          fontFamily: MONO_UI,
          fontWeight: 500,
          fontSize: 18,
          color: THEME.inkMuted,
          letterSpacing: "0.06em",
        }}
      >
        {leftLabel}
      </span>
      <span
        style={{
          fontFamily: MONO_UI,
          fontWeight: 700,
          fontSize: 18,
          color: THEME.inkMuted,
          letterSpacing: "0.08em",
        }}
      >
        {rightLabel}
      </span>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. Narrative Editorial Headline (Sans Bold + Red Italic Serif spans)
// ---------------------------------------------------------------------------
export type HeadlineSegment = {
  readonly text: string;
  readonly italicRed?: boolean;
};

export const NarrativeHeadline: React.FC<{
  readonly segments: ReadonlyArray<HeadlineSegment>;
  readonly style?: React.CSSProperties;
}> = ({ segments, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 180 },
  });

  return (
    <div
      style={{
        position: "absolute",
        top: 252,
        left: 64,
        right: 64,
        fontFamily: SANS_UI,
        fontWeight: 700,
        fontSize: 48,
        lineHeight: 1.14,
        letterSpacing: "-0.03em",
        color: THEME.ink,
        translate: `0px ${interpolate(enter, [0, 1], [22, 0])}px`,
        opacity: interpolate(frame, [0, 6], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        zIndex: 45,
        ...style,
      }}
    >
      {segments.map((seg, i) =>
        seg.italicRed ? (
          <span
            key={i}
            style={{
              fontFamily: SERIF_ITALIC,
              fontStyle: "italic",
              fontWeight: 700,
              color: THEME.red,
              fontSize: 52,
              letterSpacing: "-0.02em",
            }}
          >
            {seg.text}
          </span>
        ) : (
          <span key={i}>{seg.text}</span>
        )
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 4. Condensed Stamp Title (e.g. "20.7K → 176K", "AUTO-PILOT", "NOT 1×1")
// ---------------------------------------------------------------------------
export const StampBanner: React.FC<{
  readonly text: string;
  readonly color?: string;
  readonly fontSize?: number;
  readonly delayFrames?: number;
  readonly style?: React.CSSProperties;
}> = ({
  text,
  color = THEME.red,
  fontSize = 82,
  delayFrames = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lf = Math.max(0, frame - delayFrames);
  const pop = spring({
    frame: lf,
    fps,
    config: { damping: 13, stiffness: 220 },
  });

  return (
    <div
      style={{
        fontFamily: DISPLAY_CONDENSED,
        fontSize,
        lineHeight: 0.95,
        letterSpacing: "0.01em",
        color,
        textTransform: "uppercase",
        textShadow: "3px 4px 0px rgba(24,23,21,0.14)",
        scale: `${interpolate(pop, [0, 1], [0.8, 1])}`,
        opacity: interpolate(lf, [0, 4], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        ...style,
      }}
    >
      {text}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 5. Halftone Dot-Matrix Transition Overlay (cloned from style_ref2)
// ---------------------------------------------------------------------------
export const HalftoneWipeOverlay: React.FC<{
  readonly triggerFrames: ReadonlyArray<number>;
}> = ({ triggerFrames }) => {
  const frame = useCurrentFrame();

  // Check if current frame is within +/- 7 frames of any trigger
  let activeProgress = 0;
  for (const t of triggerFrames) {
    const dist = frame - t;
    if (dist >= -7 && dist <= 7) {
      activeProgress = 1 - Math.abs(dist) / 7.5;
      break;
    }
  }

  if (activeProgress <= 0.02) return null;

  const dotScale = interpolate(activeProgress, [0, 1], [0.1, 1.35]);

  return (
    <AbsoluteFill
      style={{
        zIndex: 90,
        pointerEvents: "none",
        opacity: interpolate(activeProgress, [0, 0.35, 1], [0, 0.92, 1]),
        backgroundColor: `rgba(24, 23, 21, ${activeProgress * 0.25})`,
        backgroundImage: `radial-gradient(circle, ${THEME.ink} ${Math.round(
          dotScale * 18
        )}px, transparent ${Math.round(dotScale * 18 + 1)}px)`,
        backgroundSize: "44px 44px",
      }}
    />
  );
};

// ---------------------------------------------------------------------------
// 6. Objection / Step Speech Card (1 FIRST / ? style)
// ---------------------------------------------------------------------------
export const StepSpeechCard: React.FC<{
  readonly badgeNum: string;
  readonly badgeTag: string;
  readonly promptText: string;
  readonly rightGlyph?: string;
  readonly delayFrames?: number;
}> = ({
  badgeNum,
  badgeTag,
  promptText,
  rightGlyph = "?",
  delayFrames = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lf = Math.max(0, frame - delayFrames);
  const pop = spring({
    frame: lf,
    fps,
    config: { damping: 14, stiffness: 190 },
  });

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 20,
        scale: `${interpolate(pop, [0, 1], [0.85, 1])}`,
        translate: `0px ${interpolate(pop, [0, 1], [28, 0])}px`,
        opacity: interpolate(lf, [0, 5], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      <div
        style={{
          position: "relative",
          backgroundColor: "#FFFFFF",
          border: `3px solid ${THEME.ink}`,
          borderRadius: 22,
          padding: "24px 32px",
          boxShadow: "0 14px 30px rgba(24,23,21,0.12)",
          maxWidth: 660,
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -18,
            left: 22,
            backgroundColor: THEME.ink,
            color: "#FFFFFF",
            fontFamily: MONO_UI,
            fontWeight: 700,
            fontSize: 18,
            padding: "5px 14px",
            borderRadius: 8,
            display: "flex",
            gap: 8,
          }}
        >
          <span style={{ color: THEME.red }}>{badgeNum}</span>
          <span>{badgeTag}</span>
        </div>
        <div
          style={{
            fontFamily: SANS_UI,
            fontWeight: 700,
            fontSize: 32,
            color: THEME.ink,
            letterSpacing: "-0.02em",
          }}
        >
          {promptText}
        </div>
      </div>

      <div
        style={{
          width: 112,
          height: 128,
          backgroundColor: "#FFFFFF",
          border: `3px solid ${THEME.ink}`,
          borderRadius: 22,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: DISPLAY_CONDENSED,
          fontSize: 72,
          color: THEME.inkMuted,
          rotate: "6deg",
          boxShadow: "0 14px 30px rgba(24,23,21,0.12)",
        }}
      >
        {rightGlyph}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 7. Browser / Screenshot Window Frame
// ---------------------------------------------------------------------------
export const WindowCard: React.FC<{
  readonly title: string;
  readonly children: React.ReactNode;
  readonly dark?: boolean;
  readonly rotateDeg?: number;
  readonly delayFrames?: number;
  readonly style?: React.CSSProperties;
}> = ({
  title,
  children,
  dark = false,
  rotateDeg = 0,
  delayFrames = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lf = Math.max(0, frame - delayFrames);
  const pop = spring({
    frame: lf,
    fps,
    config: { damping: 15, stiffness: 170 },
  });

  return (
    <div
      style={{
        backgroundColor: dark ? THEME.darkBg : "#FFFFFF",
        border: `3px solid ${THEME.ink}`,
        borderRadius: 26,
        overflow: "hidden",
        boxShadow: "0 26px 60px rgba(24,23,21,0.18)",
        scale: `${interpolate(pop, [0, 1], [0.88, 1])}`,
        translate: `0px ${interpolate(pop, [0, 1], [36, 0])}px`,
        rotate: `${rotateDeg}deg`,
        opacity: interpolate(lf, [0, 5], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        ...style,
      }}
    >
      <div
        style={{
          height: 46,
          backgroundColor: dark ? "#24262B" : "#F3EFE7",
          borderBottom: `2px solid ${dark ? "rgba(255,255,255,0.10)" : "rgba(24,23,21,0.12)"}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 18px",
        }}
      >
        <div style={{ display: "flex", gap: 8 }}>
          <div style={{ width: 12, height: 12, borderRadius: 6, background: "#FF5F56" }} />
          <div style={{ width: 12, height: 12, borderRadius: 6, background: "#FFBD2E" }} />
          <div style={{ width: 12, height: 12, borderRadius: 6, background: "#27C93F" }} />
        </div>
        <span
          style={{
            fontFamily: MONO_UI,
            fontWeight: 700,
            fontSize: 16,
            color: dark ? "rgba(255,255,255,0.75)" : THEME.inkMuted,
          }}
        >
          {title}
        </span>
        <div style={{ width: 42 }} />
      </div>
      {children}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 8. Animated Pointer Cursor + Click Ripple
// ---------------------------------------------------------------------------
export const AnimatedPointer: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly clickAtFrame?: number;
}> = ({ x, y, clickAtFrame }) => {
  const frame = useCurrentFrame();
  const clickDist =
    clickAtFrame !== undefined ? frame - clickAtFrame : -999;
  const isClicking = clickDist >= 0 && clickDist <= 6;
  const showRipple = clickDist >= 0 && clickDist <= 18;
  const rippleScale = showRipple
    ? interpolate(clickDist, [0, 18], [0.3, 2.2], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;
  const rippleOpacity = showRipple
    ? interpolate(clickDist, [0, 18], [0.85, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        zIndex: 70,
        pointerEvents: "none",
      }}
    >
      {showRipple && (
        <div
          style={{
            position: "absolute",
            left: -24,
            top: -24,
            width: 56,
            height: 56,
            borderRadius: 28,
            border: `4px solid ${THEME.red}`,
            scale: `${rippleScale}`,
            opacity: rippleOpacity,
          }}
        />
      )}
      <svg
        width="44"
        height="52"
        viewBox="0 0 34 42"
        fill="none"
        style={{
          scale: isClicking ? "0.84" : "1",
          filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.28))",
        }}
      >
        <path
          d="M2 2L2 34L11 26L18 39L23 37L16 23L26 23L2 2Z"
          fill="#181715"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 9. Dark Terminal Prompt Box (cloned from 23.0s of style_ref2)
// ---------------------------------------------------------------------------
export const TerminalPromptBox: React.FC<{
  readonly promptText: string;
  readonly typingStartFrame?: number;
  readonly typingEndFrame?: number;
  readonly badgeLabel?: string;
}> = ({
  promptText,
  typingStartFrame = 8,
  typingEndFrame = 55,
  badgeLabel = "Claude / Muse AI",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const charCount = Math.floor(
    interpolate(
      frame,
      [typingStartFrame, typingEndFrame],
      [0, promptText.length],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.linear,
      }
    )
  );
  const visibleText = promptText.slice(0, charCount);
  const showCaret = frame % 16 < 9;

  return (
    <div
      style={{
        width: 920,
        backgroundColor: THEME.darkBg,
        borderRadius: 28,
        padding: "28px 32px",
        border: "2px solid rgba(255,255,255,0.14)",
        boxShadow: "0 28px 70px rgba(0,0,0,0.28)",
        scale: `${interpolate(enter, [0, 1], [0.92, 1])}`,
        opacity: interpolate(frame, [0, 6], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 18,
        }}
      >
        <div
          style={{
            backgroundColor: THEME.red,
            color: "#FFFFFF",
            fontFamily: MONO_UI,
            fontWeight: 700,
            fontSize: 18,
            padding: "6px 16px",
            borderRadius: 999,
          }}
        >
          ✦ {badgeLabel}
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <span
            style={{
              backgroundColor: "rgba(255,255,255,0.1)",
              color: "#A5F3FC",
              fontFamily: MONO_UI,
              fontSize: 16,
              padding: "6px 14px",
              borderRadius: 8,
            }}
          >
            📄 indexed.csv
          </span>
          <span
            style={{
              backgroundColor: "rgba(255,255,255,0.1)",
              color: "#FCA5A5",
              fontFamily: MONO_UI,
              fontSize: 16,
              padding: "6px 14px",
              borderRadius: 8,
            }}
          >
            📄 non-indexed.csv
          </span>
        </div>
      </div>

      <div
        style={{
          backgroundColor: "#23252A",
          borderRadius: 18,
          padding: "22px 24px",
          fontFamily: MONO_UI,
          fontSize: 25,
          lineHeight: 1.45,
          color: "#F8FAFC",
          minHeight: 145,
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        {visibleText}
        <span style={{ color: THEME.red, opacity: showCaret ? 1 : 0 }}>▍</span>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 10. Animated 3D Avatar Presenter (Smooth Lip-Sync + Full Stage Choreography)
// ---------------------------------------------------------------------------
const MOUTH_VISEME_FILES = [
  "gsc-reel/avatar-mouth-0.png",
  "gsc-reel/avatar-mouth-1.png",
  "gsc-reel/avatar-mouth-2.png",
  "gsc-reel/avatar-mouth-3.png",
  "gsc-reel/avatar-mouth-4.png",
] as const;

export const PresenterAvatar: React.FC<{
  readonly visemeIndex: number;
  readonly xPosPx: number;
  readonly bottomPx: number;
  readonly height?: number;
}> = ({ visemeIndex, xPosPx, bottomPx, height = 520 }) => {
  const frame = useCurrentFrame();

  // Purely smooth sinusoidal breathing & subtle head sway (zero audio-RMS jitter!)
  const breathY = Math.sin(frame / 18) * 6;
  const swayX = Math.sin(frame / 34) * 10;
  const tiltDeg = Math.sin(frame / 28) * 2.2;

  // Approximate rendered width from aspect ratio (1376 / 1665 = 0.8264)
  const avatarWidth = Math.round(height * 0.8264);

  // Smoothly feather bottom jacket edge when avatar floats up into middle/upper canvas
  const featherAmount = interpolate(bottomPx, [0, 90], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const solidStop = Math.round(100 - featherAmount * 22);
  const bottomMask =
    featherAmount > 0.02
      ? `linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) ${solidStop}%, rgba(0,0,0,0) 100%)`
      : undefined;

  return (
    <div
      style={{
        position: "absolute",
        bottom: bottomPx,
        left: xPosPx - avatarWidth / 2,
        width: avatarWidth,
        height,
        translate: `${swayX}px ${breathY}px`,
        rotate: `${tiltDeg}deg`,
        transformOrigin: "50% 85%",
        zIndex: 60,
        pointerEvents: "none",
        WebkitMaskImage: bottomMask,
        maskImage: bottomMask,
        filter: "drop-shadow(0 18px 34px rgba(24,23,21,0.20))",
      }}
    >
      {MOUTH_VISEME_FILES.map((file, idx) => (
        <Img
          key={file}
          src={staticFile(file)}
          alt="Presenter 3D Avatar"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            display: "block",
            opacity: visemeIndex === idx ? 1 : 0,
          }}
        />
      ))}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 11. Subtle Kinetic Phrase Caption (Moves opposite or centered cleanly)
// ---------------------------------------------------------------------------
export const KineticPhraseCaption: React.FC<{
  readonly text: string;
  readonly side?: "left" | "right" | "center";
}> = ({ text, side = "left" }) => {
  if (!text) return null;
  const posStyle: React.CSSProperties =
    side === "center"
      ? { left: 64, right: 64, display: "flex", justifyContent: "center" }
      : side === "left"
        ? { left: 56, maxWidth: 530 }
        : { right: 56, maxWidth: 530 };

  return (
    <div
      style={{
        position: "absolute",
        bottom: 120,
        ...posStyle,
        zIndex: 65,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "inline-block",
          backgroundColor: THEME.ink,
          color: "#FFFFFF",
          fontFamily: SANS_UI,
          fontWeight: 700,
          fontSize: 28,
          lineHeight: 1.3,
          padding: "12px 22px",
          borderRadius: 14,
          boxShadow: "0 10px 26px rgba(24,23,21,0.24)",
          borderLeft: `6px solid ${THEME.red}`,
        }}
      >
        {text}
      </div>
    </div>
  );
};
