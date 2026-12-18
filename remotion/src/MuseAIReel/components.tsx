import React from "react";
import { Video } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { SANS_DISPLAY, SERIF_ITALIC } from "./fonts";

// ---------------------------------------------------------------------------
// Palette matching Video-62816.mp4 style reference
// ---------------------------------------------------------------------------
export const PALETTE = {
  bgTop: "#F5F4F0",
  bgMid: "#ECEBE6",
  bgBottom: "#E2E0D9",
  ink: "#111111",
  inkMuted: "#4A4A48",
  lime: "#C4FF00",
  limeGlow: "rgba(196, 255, 0, 0.36)",
  cardBg: "#FFFFFF",
  darkStart: "#101214",
  darkEnd: "#23262B",
  borderSoft: "rgba(17, 17, 17, 0.08)",
};

// ---------------------------------------------------------------------------
// Studio Off-White Gradient Backdrop + Subtle Vignette
// ---------------------------------------------------------------------------
export const StudioBackground: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse 95% 60% at 50% 24%, #FFFFFF 0%, #F1F0EB 55%, #E3E1DA 100%)",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.015) 0%, rgba(0,0,0,0) 20%, rgba(0,0,0,0) 78%, rgba(0,0,0,0.05) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Original Video with Silky Top-Edge Gradient Blend into Studio Backdrop
// ---------------------------------------------------------------------------
export const BlendedOriginalVideo: React.FC<{
  readonly name: string;
  readonly trimBefore: number;
  readonly topOffsetPx: number;
  readonly fadeStartPx: number;
  readonly fadeEndPx: number;
  readonly scale?: number;
  readonly transformOrigin?: string;
}> = ({
  name,
  trimBefore,
  topOffsetPx,
  fadeStartPx,
  fadeEndPx,
  scale = 1,
  transformOrigin = "50% 60%",
}) => {
  // Build mask relative to the 1080x1920 video layer positioned at top: topOffsetPx
  const localFadeStart = Math.max(0, fadeStartPx - topOffsetPx);
  const localFadeEnd = Math.max(localFadeStart + 60, fadeEndPx - topOffsetPx);
  const maskGradient = `linear-gradient(to bottom, rgba(0,0,0,0) 0px, rgba(0,0,0,0) ${localFadeStart}px, rgba(0,0,0,0.55) ${Math.round(
    (localFadeStart + localFadeEnd) / 2
  )}px, rgba(0,0,0,1) ${localFadeEnd}px, rgba(0,0,0,1) 100%)`;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: topOffsetPx,
        height: 1920,
        scale: `${scale}`,
        transformOrigin,
        WebkitMaskImage: maskGradient,
        maskImage: maskGradient,
        pointerEvents: "none",
        zIndex: 12,
      }}
    >
      <Video
        name={name}
        src={staticFile("museai.m4v")}
        trimBefore={trimBefore}
        muted
        objectFit="cover"
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
};

// ---------------------------------------------------------------------------
// Acid-Lime Pill Badge (e.g., "Profile visit", "Active", "3x / Day")
// ---------------------------------------------------------------------------
export const LimeBadge: React.FC<{
  readonly label: string;
  readonly icon?: React.ReactNode;
  readonly accentColor?: string;
  readonly delayFrames?: number;
  readonly style?: React.CSSProperties;
}> = ({
  label,
  icon,
  accentColor = PALETTE.lime,
  delayFrames = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = Math.max(0, frame - delayFrames);
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, stiffness: 210 },
  });

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        backgroundColor: accentColor,
        color: PALETTE.ink,
        padding: "10px 22px",
        borderRadius: 999,
        fontFamily: SANS_DISPLAY,
        fontWeight: 700,
        fontSize: 24,
        letterSpacing: "-0.02em",
        boxShadow: `0 10px 28px ${PALETTE.limeGlow}, 0 4px 10px rgba(0,0,0,0.10)`,
        scale: `${pop}`,
        opacity: interpolate(localFrame, [0, 5], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {icon}
      <span>{label}</span>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Editorial Typography Lockup (Italic Serif + Bold Tight Sans + Italic Serif)
// Cloned from "If someone's considering / Botox / or any treatment"
// ---------------------------------------------------------------------------
export const EditorialLockup: React.FC<{
  readonly eyebrow?: string;
  readonly headline: string;
  readonly subline?: string;
  readonly showGeometricFlanks?: boolean;
  readonly showOrbitEllipse?: boolean;
  readonly headlineSize?: number;
  readonly align?: "center" | "left";
  readonly accentColor?: string;
  readonly style?: React.CSSProperties;
}> = ({
  eyebrow,
  headline,
  subline,
  showGeometricFlanks = false,
  showOrbitEllipse = false,
  headlineSize = 104,
  align = "center",
  accentColor = PALETTE.lime,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 180 },
  });

  const orbitProgress = interpolate(frame, [6, 28], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: align === "center" ? "center" : "flex-start",
        textAlign: align,
        paddingLeft: align === "center" ? 70 : 0,
        paddingRight: align === "center" ? 70 : 0,
        ...style,
      }}
    >
      {eyebrow && (
        <div
          style={{
            fontFamily: SERIF_ITALIC,
            fontWeight: 500,
            fontSize: 40,
            lineHeight: 1.15,
            color: PALETTE.ink,
            marginBottom: 6,
            opacity: interpolate(frame, [0, 8], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: `0px ${interpolate(enter, [0, 1], [16, 0])}px`,
          }}
        >
          {eyebrow}
        </div>
      )}

      <div
        style={{
          position: "relative",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 26,
          scale: `${interpolate(enter, [0, 1], [0.9, 1])}`,
          opacity: interpolate(frame, [0, 6], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        {showGeometricFlanks && (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <rect
              x="4"
              y="4"
              width="16"
              height="16"
              stroke={PALETTE.ink}
              strokeWidth="2.2"
            />
          </svg>
        )}

        <div
          style={{
            position: "relative",
            fontFamily: SANS_DISPLAY,
            fontWeight: 800,
            fontSize: headlineSize,
            lineHeight: 0.96,
            letterSpacing: "-0.045em",
            color: PALETTE.ink,
          }}
        >
          {headline}
          {showOrbitEllipse && (
            <svg
              viewBox="0 0 420 145"
              style={{
                position: "absolute",
                inset: "-22px -34px",
                width: "calc(100% + 68px)",
                height: "calc(100% + 44px)",
                pointerEvents: "none",
                overflow: "visible",
              }}
            >
              <ellipse
                cx="210"
                cy="72"
                rx="202"
                ry="62"
                fill="none"
                stroke={PALETTE.ink}
                strokeWidth="3.2"
                strokeDasharray="900"
                strokeDashoffset={orbitProgress * 900}
                transform="rotate(-3 210 72)"
              />
              <ellipse
                cx="210"
                cy="72"
                rx="206"
                ry="58"
                fill="none"
                stroke={accentColor}
                strokeWidth="2.5"
                strokeDasharray="900"
                strokeDashoffset={orbitProgress * 900}
                opacity="0.75"
                transform="rotate(2 210 72)"
              />
            </svg>
          )}
        </div>

        {showGeometricFlanks && (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <rect
              x="12"
              y="2"
              width="14"
              height="14"
              transform="rotate(45 12 2)"
              stroke={PALETTE.ink}
              strokeWidth="2.2"
            />
          </svg>
        )}
      </div>

      {subline && (
        <div
          style={{
            fontFamily: SERIF_ITALIC,
            fontWeight: 500,
            fontSize: 38,
            lineHeight: 1.2,
            color: PALETTE.inkMuted,
            marginTop: 10,
            opacity: interpolate(frame, [4, 14], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: `0px ${interpolate(enter, [0, 1], [12, 0])}px`,
          }}
        >
          {subline}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// White-Framed Tilted Floating Feature Card (with corner Lime Badge)
// ---------------------------------------------------------------------------
export const FloatingFeatureCard: React.FC<{
  readonly title: string;
  readonly subtitle: string;
  readonly badge: string;
  readonly icon: React.ReactNode;
  readonly rotateDeg?: number;
  readonly delayFrames?: number;
  readonly accentColor?: string;
  readonly style?: React.CSSProperties;
}> = ({
  title,
  subtitle,
  badge,
  icon,
  rotateDeg = -4,
  delayFrames = 0,
  accentColor = PALETTE.lime,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = Math.max(0, frame - delayFrames);

  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, stiffness: 190 },
  });

  const floatY = Math.sin((frame + delayFrames * 3) / 16) * 4;

  return (
    <div
      style={{
        position: "relative",
        backgroundColor: "#FFFFFF",
        borderRadius: 28,
        padding: "22px 24px",
        border: "5px solid #FFFFFF",
        boxShadow:
          "0 24px 55px rgba(0, 0, 0, 0.14), 0 4px 14px rgba(0, 0, 0, 0.06)",
        scale: `${interpolate(pop, [0, 1], [0.75, 1])}`,
        rotate: `${rotateDeg}deg`,
        translate: `0px ${interpolate(pop, [0, 1], [40, 0]) + floatY}px`,
        opacity: interpolate(localFrame, [0, 6], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            backgroundColor: "#F3F3F0",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {icon}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div
            style={{
              fontFamily: SANS_DISPLAY,
              fontWeight: 800,
              fontSize: 28,
              color: PALETTE.ink,
              letterSpacing: "-0.02em",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontFamily: SANS_DISPLAY,
              fontWeight: 500,
              fontSize: 20,
              color: PALETTE.inkMuted,
            }}
          >
            {subtitle}
          </div>
        </div>
      </div>

      {/* Corner lime tag matching Botox floating card badges */}
      <div
        style={{
          position: "absolute",
          bottom: -16,
          left: 20,
          backgroundColor: accentColor,
          color: PALETTE.ink,
          padding: "6px 16px",
          borderRadius: 999,
          fontFamily: SANS_DISPLAY,
          fontWeight: 800,
          fontSize: 18,
          boxShadow: "0 6px 16px rgba(0,0,0,0.14)",
        }}
      >
        {badge}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Lime Icon Tile Row (cloned from "Results / Treatments / Who treats them?")
// ---------------------------------------------------------------------------
export const LimeIconTile: React.FC<{
  readonly label: string;
  readonly icon: React.ReactNode;
  readonly delayFrames?: number;
  readonly accentColor?: string;
}> = ({ label, icon, delayFrames = 0, accentColor = PALETTE.lime }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = Math.max(0, frame - delayFrames);
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, stiffness: 200 },
  });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
        scale: `${pop}`,
        opacity: interpolate(localFrame, [0, 5], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      <div
        style={{
          width: 146,
          height: 146,
          borderRadius: 30,
          backgroundColor: accentColor,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: `0 18px 40px ${PALETTE.limeGlow}, 0 6px 14px rgba(0,0,0,0.08)`,
        }}
      >
        <div
          style={{
            width: 58,
            height: 58,
            borderRadius: 16,
            backgroundColor: PALETTE.ink,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {icon}
        </div>
      </div>
      <div
        style={{
          fontFamily: SANS_DISPLAY,
          fontWeight: 700,
          fontSize: 25,
          color: PALETTE.ink,
          letterSpacing: "-0.02em",
        }}
      >
        {label}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Dark Charcoal Analytics Curve Card (cloned from "Bookings 86%" at 29s)
// ---------------------------------------------------------------------------
export const DarkMetricCard: React.FC<{
  readonly label: string;
  readonly metricBadge: string;
  readonly subLabel: string;
  readonly accentColor?: string;
  readonly style?: React.CSSProperties;
}> = ({
  label,
  metricBadge,
  subLabel,
  accentColor = PALETTE.lime,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  const draw = interpolate(frame, [6, 36], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  return (
    <div
      style={{
        width: 780,
        borderRadius: 34,
        padding: "28px 34px",
        background: `linear-gradient(155deg, ${PALETTE.darkStart} 0%, ${PALETTE.darkEnd} 100%)`,
        boxShadow:
          "0 28px 70px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255,255,255,0.12)",
        display: "flex",
        flexDirection: "column",
        gap: 14,
        scale: `${interpolate(enter, [0, 1], [0.92, 1])}`,
        opacity: interpolate(frame, [0, 8], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <span
            style={{
              fontFamily: SANS_DISPLAY,
              fontWeight: 700,
              fontSize: 28,
              color: "#FFFFFF",
              letterSpacing: "-0.02em",
            }}
          >
            {label}
          </span>
          <span
            style={{
              fontFamily: SANS_DISPLAY,
              fontWeight: 500,
              fontSize: 20,
              color: "rgba(255,255,255,0.62)",
            }}
          >
            {subLabel}
          </span>
        </div>
        <div
          style={{
            backgroundColor: accentColor,
            color: PALETTE.ink,
            fontFamily: SANS_DISPLAY,
            fontWeight: 800,
            fontSize: 24,
            padding: "8px 20px",
            borderRadius: 999,
          }}
        >
          {metricBadge}
        </div>
      </div>

      {/* Animated Lime Upward Curve */}
      <svg width="100%" height="110" viewBox="0 0 700 110" fill="none">
        <defs>
          <linearGradient id="curveFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <path
          d="M 10 96 C 140 94, 210 72, 330 78 C 440 82, 540 34, 686 14 L 686 108 L 10 108 Z"
          fill="url(#curveFill)"
          opacity={1 - draw}
        />
        <path
          d="M 10 96 C 140 94, 210 72, 330 78 C 440 82, 540 34, 686 14"
          stroke={accentColor}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="820"
          strokeDashoffset={draw * 820}
        />
        <circle
          cx="686"
          cy="14"
          r="9"
          fill={accentColor}
          opacity={draw < 0.1 ? 1 : 0}
        />
      </svg>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Agent Pipeline Row Card (cloned from stacked review/DM cards at 22s)
// ---------------------------------------------------------------------------
export const AgentPipelineCard: React.FC<{
  readonly index: string;
  readonly role: string;
  readonly detail: string;
  readonly status: string;
  readonly delayFrames?: number;
  readonly isActive?: boolean;
  readonly accentColor?: string;
}> = ({
  index,
  role,
  detail,
  status,
  delayFrames = 0,
  isActive = false,
  accentColor = PALETTE.lime,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = Math.max(0, frame - delayFrames);
  const enter = spring({
    frame: localFrame,
    fps,
    config: { damping: 15, stiffness: 200 },
  });

  return (
    <div
      style={{
        width: 880,
        backgroundColor: "#FFFFFF",
        borderRadius: 26,
        padding: "22px 28px",
        border: isActive
          ? `3px solid ${accentColor}`
          : "2px solid rgba(17,17,17,0.06)",
        boxShadow: isActive
          ? `0 22px 48px rgba(0,0,0,0.12), 0 0 0 6px ${PALETTE.limeGlow}`
          : "0 16px 38px rgba(0, 0, 0, 0.08)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 20,
        translate: `0px ${interpolate(enter, [0, 1], [36, 0])}px`,
        scale: `${interpolate(enter, [0, 1], [0.92, 1])}`,
        opacity: interpolate(localFrame, [0, 6], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 18,
            backgroundColor: isActive ? accentColor : "#111111",
            color: isActive ? "#111111" : "#FFFFFF",
            fontFamily: SANS_DISPLAY,
            fontWeight: 800,
            fontSize: 24,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {index}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div
            style={{
              fontFamily: SANS_DISPLAY,
              fontWeight: 800,
              fontSize: 30,
              color: PALETTE.ink,
              letterSpacing: "-0.02em",
            }}
          >
            {role}
          </div>
          <div
            style={{
              fontFamily: SANS_DISPLAY,
              fontWeight: 500,
              fontSize: 21,
              color: PALETTE.inkMuted,
            }}
          >
            {detail}
          </div>
        </div>
      </div>

      <div
        style={{
          backgroundColor: isActive ? accentColor : "#F1F1EE",
          color: PALETTE.ink,
          fontFamily: SANS_DISPLAY,
          fontWeight: 700,
          fontSize: 20,
          padding: "8px 18px",
          borderRadius: 999,
          whiteSpace: "nowrap",
        }}
      >
        {status}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Scheduled Task Card (9 AM / 2 PM / 7 PM IST)
// ---------------------------------------------------------------------------
export const ScheduleTaskCard: React.FC<{
  readonly timeLabel: string;
  readonly title: string;
  readonly delayFrames?: number;
  readonly accentColor?: string;
}> = ({ timeLabel, title, delayFrames = 0, accentColor = PALETTE.lime }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = Math.max(0, frame - delayFrames);
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 15, stiffness: 200 },
  });

  return (
    <div
      style={{
        width: 820,
        backgroundColor: "#FFFFFF",
        borderRadius: 24,
        padding: "18px 26px",
        boxShadow: "0 14px 34px rgba(0,0,0,0.09)",
        border: "1.5px solid rgba(17,17,17,0.06)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        translate: `0px ${interpolate(pop, [0, 1], [28, 0])}px`,
        scale: `${interpolate(pop, [0, 1], [0.94, 1])}`,
        opacity: interpolate(localFrame, [0, 5], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div
          style={{
            backgroundColor: accentColor,
            color: PALETTE.ink,
            fontFamily: SANS_DISPLAY,
            fontWeight: 800,
            fontSize: 22,
            padding: "10px 18px",
            borderRadius: 14,
          }}
        >
          {timeLabel}
        </div>
        <div
          style={{
            fontFamily: SANS_DISPLAY,
            fontWeight: 700,
            fontSize: 26,
            color: PALETTE.ink,
            letterSpacing: "-0.02em",
          }}
        >
          {title}
        </div>
      </div>
      <div
        style={{
          fontFamily: SANS_DISPLAY,
          fontWeight: 700,
          fontSize: 19,
          color: "#15803D",
          backgroundColor: "#DCFCE7",
          padding: "7px 16px",
          borderRadius: 999,
        }}
      >
        ✓ Auto-QC
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Final Bottom CTA Pill (cloned from `Comment "[KEYWORD]" ->` at 31.5s)
// ---------------------------------------------------------------------------
export const CtaPill: React.FC<{
  readonly text: string;
  readonly accentColor?: string;
}> = ({ text, accentColor = PALETTE.lime }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 200 },
  });

  return (
    <Interactive.Div
      name="CTA Pill"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 16,
        scale: `${pop}`,
      }}
    >
      <div
        style={{
          backgroundColor: accentColor,
          color: PALETTE.ink,
          fontFamily: SANS_DISPLAY,
          fontWeight: 800,
          fontSize: 34,
          letterSpacing: "-0.02em",
          padding: "18px 36px",
          borderRadius: 999,
          boxShadow: `0 18px 42px ${PALETTE.limeGlow}, 0 6px 18px rgba(0,0,0,0.12)`,
        }}
      >
        {text}
      </div>
      <div
        style={{
          width: 68,
          height: 68,
          borderRadius: 999,
          backgroundColor: PALETTE.ink,
          color: "#FFFFFF",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 30,
          fontWeight: 800,
          boxShadow: "0 12px 26px rgba(0,0,0,0.22)",
        }}
      >
        →
      </div>
    </Interactive.Div>
  );
};

// ---------------------------------------------------------------------------
// Subtle Minimalist Subtitle Pill (keeps aesthetic clean & readable)
// ---------------------------------------------------------------------------
export const MinimalSubtitleLine: React.FC<{
  readonly text: string;
}> = ({ text }) => {
  if (!text) return null;
  return (
    <div
      style={{
        position: "absolute",
        bottom: 105,
        left: 80,
        right: 80,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        zIndex: 80,
      }}
    >
      <div
        style={{
          backgroundColor: "rgba(17, 17, 17, 0.84)",
          backdropFilter: "blur(10px)",
          color: "#FFFFFF",
          fontFamily: SANS_DISPLAY,
          fontWeight: 700,
          fontSize: 28,
          lineHeight: 1.3,
          padding: "12px 26px",
          borderRadius: 999,
          textAlign: "center",
          boxShadow: "0 10px 26px rgba(0,0,0,0.18)",
          maxWidth: 880,
        }}
      >
        {text}
      </div>
    </div>
  );
};
