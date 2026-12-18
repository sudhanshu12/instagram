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
import { CONDENSED_HERO, SANS_HERO, SERIF_ACCENT } from "./fonts";

export const STUDIO_COLORS = {
  bgTop: "#FFFFFF",
  bgMid: "#F3F4F8",
  bgBottom: "#E3E6EE",
  ink: "#111827",
  inkMuted: "#6B7280",
  blueTop: "#3B82F6",
  blueMid: "#1D4ED8",
  blueDeep: "#172554",
  greenTop: "#22C55E",
  greenBottom: "#15803D",
  redAccent: "#EF4444",
  pinkSticker: "#E11D48",
  cardBg: "#FFFFFF",
  borderSoft: "rgba(17, 24, 39, 0.08)",
} as const;

// ---------------------------------------------------------------------------
// 1. Bright Studio Cyclorama Background (matching style reference canvas)
// ---------------------------------------------------------------------------
export const StudioCycloramaBg: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse 95% 65% at 50% 24%, #FFFFFF 0%, #F2F4F8 55%, #E3E6EE 100%)",
      }}
    >
      {/* Subtle precision studio hairline grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(to right, rgba(15,23,42,0.025) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.025) 1px, transparent 1px)",
          backgroundSize: "54px 54px",
          pointerEvents: "none",
        }}
      />
      {/* Gentle studio floor vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(15,23,42,0.015) 0%, rgba(15,23,42,0) 22%, rgba(15,23,42,0) 76%, rgba(15,23,42,0.05) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 2. Top Status HUD Pill (from Reference 1 & Reference 2)
// ---------------------------------------------------------------------------
export const TopStatusPill: React.FC<{
  readonly label: string;
  readonly dotColor?: string;
  readonly rightTag?: string;
}> = ({ label, dotColor = "#22C55E", rightTag }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 220 },
  });

  return (
    <div
      style={{
        position: "absolute",
        top: 86,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        zIndex: 55,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          backgroundColor: "rgba(255,255,255,0.96)",
          border: `1.5px solid ${STUDIO_COLORS.borderSoft}`,
          borderRadius: 999,
          padding: "12px 28px",
          boxShadow: "0 12px 32px rgba(15,23,42,0.08)",
          scale: `${interpolate(pop, [0, 1], [0.92, 1])}`,
        }}
      >
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: 6,
            backgroundColor: dotColor,
            boxShadow: `0 0 12px ${dotColor}`,
          }}
        />
        <span
          style={{
            fontFamily: SANS_HERO,
            fontWeight: 700,
            fontSize: 25,
            letterSpacing: "-0.02em",
            color: STUDIO_COLORS.ink,
          }}
        >
          {label}
        </span>
        {rightTag && (
          <span
            style={{
              fontFamily: SANS_HERO,
              fontWeight: 800,
              fontSize: 21,
              color: "#15803D",
              backgroundColor: "rgba(34, 197, 94, 0.14)",
              padding: "4px 14px",
              borderRadius: 999,
            }}
          >
            {rightTag}
          </span>
        )}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. Kinetic Gradient Typography (cloned from Reference 2: "Claude / free plan")
// ---------------------------------------------------------------------------
export const KineticHeroTitle: React.FC<{
  readonly primary: string;
  readonly secondary?: string;
  readonly secondaryColor?: "green" | "red" | "blue" | "dark";
  readonly eyebrow?: string;
  readonly primarySize?: number;
  readonly secondarySize?: number;
  readonly condensed?: boolean;
}> = ({
  primary,
  secondary,
  secondaryColor = "green",
  eyebrow,
  primarySize = 122,
  secondarySize = 72,
  condensed = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 200 },
  });

  const blurPx = interpolate(frame, [0, 8], [10, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const secGradient =
    secondaryColor === "green"
      ? "linear-gradient(180deg, #22C55E 0%, #15803D 100%)"
      : secondaryColor === "red"
        ? "linear-gradient(180deg, #EF4444 0%, #B91C1C 100%)"
        : secondaryColor === "blue"
          ? "linear-gradient(180deg, #3B82F6 0%, #1E3A8A 100%)"
          : "linear-gradient(180deg, #1F2937 0%, #111827 100%)";

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        padding: "0 56px",
        filter: `blur(${blurPx}px)`,
      }}
    >
      {eyebrow && (
        <div
          style={{
            fontFamily: SERIF_ACCENT,
            fontSize: 38,
            fontWeight: 600,
            color: STUDIO_COLORS.inkMuted,
            marginBottom: 4,
            opacity: interpolate(frame, [0, 6], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {eyebrow}
        </div>
      )}

      <div
        style={{
          fontFamily: condensed ? CONDENSED_HERO : SANS_HERO,
          fontWeight: condensed ? 700 : 800,
          fontSize: primarySize,
          lineHeight: condensed ? 0.98 : 1.04,
          letterSpacing: condensed ? "0.14em" : "-0.045em",
          backgroundImage:
            "linear-gradient(180deg, #3B82F6 0%, #1D4ED8 55%, #172554 100%)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          scale: `${interpolate(enter, [0, 1], [0.88, 1])}`,
          translate: `0px ${interpolate(enter, [0, 1], [24, 0])}px`,
          opacity: interpolate(frame, [0, 5], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        {primary}
      </div>

      {secondary && (
        <div
          style={{
            fontFamily: SANS_HERO,
            fontWeight: 800,
            fontSize: secondarySize,
            lineHeight: 1.06,
            letterSpacing: "-0.035em",
            marginTop: 12,
            backgroundImage: secGradient,
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            scale: `${interpolate(
              spring({
                frame: Math.max(0, frame - 4),
                fps,
                config: { damping: 15, stiffness: 210 },
              }),
              [0, 1],
              [0.88, 1]
            )}`,
            opacity: interpolate(frame, [3, 9], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {secondary}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 4. Giant Green Step Numeral (cloned from Reference 2: "2", "3", "4")
// ---------------------------------------------------------------------------
export const BigStepNumber: React.FC<{
  readonly num: string;
  readonly side?: "left" | "right";
}> = ({ num, side = "right" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({
    frame,
    fps,
    config: { damping: 13, stiffness: 190 },
  });

  return (
    <div
      style={{
        position: "absolute",
        top: 165,
        left: side === "left" ? 72 : undefined,
        right: side === "right" ? 72 : undefined,
        fontFamily: SANS_HERO,
        fontWeight: 800,
        fontSize: 220,
        lineHeight: 0.85,
        letterSpacing: "-0.06em",
        backgroundImage:
          "linear-gradient(180deg, #166534 0%, #16A34A 45%, #22C55E 100%)",
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
        scale: `${interpolate(pop, [0, 1], [0.55, 1])}`,
        opacity: interpolate(frame, [0, 6], [0, 0.95], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        zIndex: 14,
        pointerEvents: "none",
      }}
    >
      {num}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 5. Cropped Talking-Head Studio Card (removes black letterbox bars cleanly)
// Active footage sits at y=655..1264 (34.1%..65.8% of 1920)
// ---------------------------------------------------------------------------
export const SpeakerStudioFrame: React.FC<{
  readonly name: string;
  readonly trimBeforeFrames?: number;
  readonly cardWidth?: number;
  readonly cardHeight?: number;
  readonly scale?: number;
  readonly translateY?: number;
}> = ({
  name,
  trimBeforeFrames = 0,
  cardWidth = 860,
  cardHeight = 620,
  scale = 1,
  translateY = 0,
}) => {
  // Crop out left-side monitor excess slightly so speaker is centered heroically
  const videoW = 1320;
  const videoH = Math.round((videoW * 1920) / 1080); // 2347
  // y=655 in 1920 -> 801px in 2347; y=1264 -> 1545px (744px active height)
  const cropTop = -822;
  const cropLeft = -415;

  return (
    <Interactive.Div
      name={name}
      style={{
        width: cardWidth,
        height: cardHeight,
        borderRadius: 42,
        backgroundColor: "#FFFFFF",
        border: "8px solid #FFFFFF",
        boxShadow:
          "0 34px 85px rgba(15, 23, 42, 0.16), 0 8px 24px rgba(15, 23, 42, 0.08)",
        overflow: "hidden",
        position: "relative",
        scale: `${scale}`,
        translate: `0px ${translateY}px`,
      }}
    >
      <div
        style={{
          position: "absolute",
          width: videoW,
          height: videoH,
          left: cropLeft,
          top: cropTop,
        }}
      >
        <Video
          name={`${name} Video`}
          src={staticFile("muse-account-reel/musevideo.mp4")}
          trimBefore={trimBeforeFrames}
          muted
          objectFit="cover"
          style={{
            width: "100%",
            height: "100%",
          }}
        />
      </div>
    </Interactive.Div>
  );
};

// ---------------------------------------------------------------------------
// 6. Cropped 16:10 Browser Screen Showcase (removes black letterbox bars!)
// Screen recording active area is y=608..1310 (1080x702)
// ---------------------------------------------------------------------------
export const BrowserShowcaseFrame: React.FC<{
  readonly name: string;
  readonly trimBeforeFrames: number;
  readonly zoom?: number;
  readonly originX?: string;
  readonly originY?: string;
  readonly badgeText?: string;
  readonly badgeTone?: "blue" | "green" | "red";
  readonly children?: React.ReactNode;
}> = ({
  name,
  trimBeforeFrames,
  zoom = 1,
  originX = "50%",
  originY = "50%",
  badgeText,
  badgeTone = "blue",
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 170 },
  });

  // 968 x 592 crops tightly to the Chrome window (removing menu bar & bottom wallpaper)
  const frameW = 968;
  const frameH = 592;
  const videoW = 980;
  const videoH = Math.round((videoW * 1920) / 1080); // 1742
  const cropTop = -576;
  const cropLeft = -6;

  const badgeColors =
    badgeTone === "green"
      ? { bg: "#16A34A", text: "#FFFFFF", glow: "rgba(22,163,74,0.3)" }
      : badgeTone === "red"
        ? { bg: "#EF4444", text: "#FFFFFF", glow: "rgba(239,68,68,0.3)" }
        : { bg: "#2563EB", text: "#FFFFFF", glow: "rgba(37,99,235,0.3)" };

  return (
    <Interactive.Div
      name={name}
      style={{
        width: frameW,
        height: frameH,
        borderRadius: 34,
        backgroundColor: "#111827",
        border: "8px solid #FFFFFF",
        boxShadow:
          "0 36px 90px rgba(15, 23, 42, 0.22), 0 10px 26px rgba(15, 23, 42, 0.1)",
        overflow: "hidden",
        position: "relative",
        scale: `${interpolate(pop, [0, 1], [0.92, 1])}`,
      }}
    >
      {/* Zoomable cropped screen surface */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          scale: `${zoom}`,
          transformOrigin: `${originX} ${originY}`,
        }}
      >
        <div
          style={{
            position: "absolute",
            width: videoW,
            height: videoH,
            left: cropLeft,
            top: cropTop,
          }}
        >
          <Video
            name={`${name} Recording`}
            src={staticFile("muse-account-reel/musevideo.mp4")}
            trimBefore={trimBeforeFrames}
            muted
            objectFit="cover"
            style={{
              width: "100%",
              height: "100%",
            }}
          />
        </div>

        {/* Optional overlay markers pinned inside the zoomed coordinate space */}
        {children}
      </div>

      {/* Optional top-right floating status tag */}
      {badgeText && (
        <div
          style={{
            position: "absolute",
            top: 22,
            right: 22,
            backgroundColor: badgeColors.bg,
            color: badgeColors.text,
            fontFamily: SANS_HERO,
            fontWeight: 800,
            fontSize: 22,
            padding: "9px 20px",
            borderRadius: 999,
            boxShadow: `0 10px 26px ${badgeColors.glow}`,
            zIndex: 25,
          }}
        >
          {badgeText}
        </div>
      )}
    </Interactive.Div>
  );
};

// ---------------------------------------------------------------------------
// 7. Floating Tactile Micro-UI Card (cloned from Reference 1 & Reference 2)
// ---------------------------------------------------------------------------
export const FloatingMicroCard: React.FC<{
  readonly title: string;
  readonly subtitle: string;
  readonly icon: string;
  readonly tone?: "neutral" | "red" | "green" | "blue";
  readonly rotateDeg?: number;
  readonly delayFrames?: number;
  readonly width?: number;
}> = ({
  title,
  subtitle,
  icon,
  tone = "neutral",
  rotateDeg = 0,
  delayFrames = 0,
  width = 430,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = Math.max(0, frame - delayFrames);

  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, stiffness: 200 },
  });

  const floatY = Math.sin((localFrame / fps) * 2.4) * 5;

  const badgeBg =
    tone === "green"
      ? "rgba(34, 197, 94, 0.14)"
      : tone === "red"
        ? "rgba(239, 68, 68, 0.14)"
        : tone === "blue"
          ? "rgba(37, 99, 235, 0.14)"
          : "rgba(15, 23, 42, 0.07)";

  const badgeColor =
    tone === "green"
      ? "#15803D"
      : tone === "red"
        ? "#DC2626"
        : tone === "blue"
          ? "#1D4ED8"
          : "#111827";

  return (
    <div
      style={{
        width,
        backgroundColor: "#FFFFFF",
        borderRadius: 28,
        border: `1.5px solid ${STUDIO_COLORS.borderSoft}`,
        padding: "20px 24px",
        display: "flex",
        alignItems: "center",
        gap: 18,
        boxShadow:
          "0 24px 56px rgba(15, 23, 42, 0.13), 0 4px 14px rgba(15, 23, 42, 0.05)",
        rotate: `${rotateDeg}deg`,
        scale: `${interpolate(pop, [0, 1], [0.78, 1])}`,
        translate: `0px ${interpolate(pop, [0, 1], [34, 0]) + floatY}px`,
        opacity: interpolate(localFrame, [0, 5], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      <div
        style={{
          width: 62,
          height: 62,
          borderRadius: 20,
          backgroundColor: badgeBg,
          color: badgeColor,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 30,
          fontWeight: 800,
          fontFamily: SANS_HERO,
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <div
          style={{
            fontFamily: SANS_HERO,
            fontWeight: 800,
            fontSize: 27,
            letterSpacing: "-0.02em",
            color: STUDIO_COLORS.ink,
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontFamily: SANS_HERO,
            fontWeight: 600,
            fontSize: 21,
            color: badgeColor,
          }}
        >
          {subtitle}
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 8. Animated Toggle Pill Switch (inspired by Reference 2 @ 3.8s)
// ---------------------------------------------------------------------------
export const AnimatedBypassToggle: React.FC<{
  readonly offLabel: string;
  readonly onLabel: string;
  readonly switchFrame?: number;
}> = ({ offLabel, onLabel, switchFrame = 22 }) => {
  const frame = useCurrentFrame();

  const progress = interpolate(frame, [switchFrame, switchFrame + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const isOn = progress > 0.5;

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        borderRadius: 999,
        padding: 10,
        border: `1.5px solid ${STUDIO_COLORS.borderSoft}`,
        boxShadow: "0 22px 54px rgba(15, 23, 42, 0.14)",
        position: "relative",
        gap: 10,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 10,
          bottom: 10,
          left: 10,
          width: 225,
          borderRadius: 999,
          backgroundColor: isOn ? "#16A34A" : "#111827",
          translate: `${progress * 235}px 0px`,
          boxShadow: isOn
            ? "0 8px 22px rgba(22, 163, 74, 0.35)"
            : "0 8px 20px rgba(17, 24, 39, 0.25)",
        }}
      />
      <div
        style={{
          width: 225,
          textAlign: "center",
          padding: "16px 0",
          fontFamily: SANS_HERO,
          fontWeight: 700,
          fontSize: 25,
          color: !isOn ? "#FFFFFF" : STUDIO_COLORS.inkMuted,
          zIndex: 2,
        }}
      >
        {offLabel}
      </div>
      <div
        style={{
          width: 225,
          textAlign: "center",
          padding: "16px 0",
          fontFamily: SANS_HERO,
          fontWeight: 700,
          fontSize: 25,
          color: isOn ? "#FFFFFF" : STUDIO_COLORS.inkMuted,
          zIndex: 2,
        }}
      >
        {onLabel}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 9. Pulsing Target Circle & Pointer (pinpoints exact UI button to tap)
// ---------------------------------------------------------------------------
export const TargetCircleIndicator: React.FC<{
  readonly xPercent: number;
  readonly yPercent: number;
  readonly label?: string;
}> = ({ xPercent, yPercent, label }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pulse = 1 + Math.sin((frame / fps) * 7.5) * 0.14;
  const ringOpacity = interpolate(Math.sin((frame / fps) * 7.5), [-1, 1], [0.45, 1]);

  return (
    <div
      style={{
        position: "absolute",
        left: `${xPercent}%`,
        top: `${yPercent}%`,
        translate: "-50% -50%",
        zIndex: 30,
        pointerEvents: "none",
      }}
    >
      {/* Glowing green beacon ring */}
      <div
        style={{
          width: 58,
          height: 58,
          borderRadius: 29,
          border: "4px solid #22C55E",
          backgroundColor: "rgba(34, 197, 94, 0.16)",
          boxShadow: "0 0 24px rgba(34, 197, 94, 0.7)",
          scale: `${pulse}`,
          opacity: ringOpacity,
        }}
      />
      {label && (
        <div
          style={{
            position: "absolute",
            right: 68,
            top: "50%",
            translate: "0px -50%",
            backgroundColor: "#22C55E",
            color: "#FFFFFF",
            fontFamily: SANS_HERO,
            fontWeight: 800,
            fontSize: 18,
            padding: "6px 14px",
            borderRadius: 999,
            whiteSpace: "nowrap",
            boxShadow: "0 8px 20px rgba(22, 163, 74, 0.4)",
          }}
        >
          {label} →
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 10. "SAVE THIS" Tilted Sticker (inspired by Reference 2 @ 40.0s)
// ---------------------------------------------------------------------------
export const SaveThisSticker: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({
    frame,
    fps,
    config: { damping: 12, stiffness: 220 },
  });

  return (
    <div
      style={{
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        backgroundColor: STUDIO_COLORS.pinkSticker,
        color: "#FFFFFF",
        padding: "16px 28px",
        borderRadius: 16,
        border: "4px solid #FFFFFF",
        boxShadow: "0 18px 40px rgba(225, 29, 72, 0.34)",
        rotate: "-7deg",
        scale: `${interpolate(pop, [0, 1], [0.5, 1])}`,
      }}
    >
      <span
        style={{
          fontFamily: CONDENSED_HERO,
          fontWeight: 700,
          fontSize: 38,
          lineHeight: 0.95,
          letterSpacing: "0.06em",
        }}
      >
        SAVE
      </span>
      <span
        style={{
          fontFamily: CONDENSED_HERO,
          fontWeight: 700,
          fontSize: 38,
          lineHeight: 0.95,
          letterSpacing: "0.06em",
        }}
      >
        THIS
      </span>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 11. Floating Studio Bottom Subtitle Bar (clean, legible, zero overlap)
// ---------------------------------------------------------------------------
export const StudioCaptionBar: React.FC<{
  readonly text: string;
  readonly highlight?: string;
}> = ({ text, highlight }) => {
  const renderHighlighted = () => {
    if (!highlight) return text;
    const idx = text.toLowerCase().indexOf(highlight.toLowerCase());
    if (idx === -1) return text;
    const before = text.slice(0, idx);
    const match = text.slice(idx, idx + highlight.length);
    const after = text.slice(idx + highlight.length);
    return (
      <>
        {before}
        <span style={{ color: "#16A34A" }}>{match}</span>
        {after}
      </>
    );
  };

  return (
    <div
      style={{
        position: "absolute",
        bottom: 108,
        left: 60,
        right: 60,
        display: "flex",
        justifyContent: "center",
        zIndex: 70,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          backgroundColor: "rgba(255, 255, 255, 0.96)",
          border: `1.5px solid ${STUDIO_COLORS.borderSoft}`,
          borderRadius: 24,
          padding: "16px 32px",
          maxWidth: 920,
          textAlign: "center",
          fontFamily: SANS_HERO,
          fontWeight: 700,
          fontSize: 33,
          lineHeight: 1.28,
          letterSpacing: "-0.02em",
          color: STUDIO_COLORS.ink,
          boxShadow: "0 18px 46px rgba(15, 23, 42, 0.14)",
        }}
      >
        {renderHighlighted()}
      </div>
    </div>
  );
};
