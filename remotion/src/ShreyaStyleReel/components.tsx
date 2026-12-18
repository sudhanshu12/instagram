import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  BODY_SANS,
  DISPLAY_SANS,
  DISPLAY_SERIF_ITALIC,
  DOT_MATRIX,
} from "./fonts";
import {
  SHREYA_CAPTIONS,
  SPEECH_FRAME_COUNT,
} from "./timeline";

export const STUDIO_THEME = {
  bgTop: "#F1EEED",
  bgMid: "#E9E3E2",
  bgBottom: "#DDD4D3",
  gridLine: "rgba(145, 126, 124, 0.14)",
  crimsonBright: "#E61B1B",
  crimsonDeep: "#7E0505",
  crimsonBorder: "#8A0808",
  pillRed: "#E30B0B",
  coralStar: "#E45A66",
  mosaicDark: "#7C0404",
  mosaicMid: "#B34B54",
  mosaicLight: "#D1989B",
} as const;

const FourPointSparkle: React.FC<{
  readonly size: number;
  readonly opacity: number;
  readonly rotateDeg?: number;
}> = ({ size, opacity, rotateDeg = 0 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    style={{ opacity, transform: `rotate(${rotateDeg}deg)` }}
  >
    <path
      d="M20 0 C21.5 14 26 18.5 40 20 C26 21.5 21.5 26 20 40 C18.5 26 14 21.5 0 20 C14 18.5 18.5 14 20 0 Z"
      fill="#FFFFFF"
    />
  </svg>
);

export const StudioCycloramaBg: React.FC = () => {
  const frame = useCurrentFrame();
  const pulseA = 0.65 + 0.35 * Math.sin(frame * 0.14);
  const pulseB = 0.6 + 0.4 * Math.cos(frame * 0.11 + 1.2);

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${STUDIO_THEME.bgTop} 0%, ${STUDIO_THEME.bgMid} 56%, ${STUDIO_THEME.bgBottom} 100%)`,
        overflow: "hidden",
      }}
    >
      {/* Subtle architectural cyclorama grid lines matching the reference */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
            linear-gradient(to right, ${STUDIO_THEME.gridLine} 1px, transparent 1px),
            linear-gradient(to bottom, rgba(145, 126, 124, 0.08) 1px, transparent 1px)
          `,
          backgroundSize: "135px 135px",
        }}
      />

      {/* Soft crimson ambient back-halo behind Shreya's torso & shoulders */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "40%",
          width: 980,
          height: 980,
          transform: "translate(-50%, -50%)",
          background:
            "radial-gradient(circle, rgba(227, 25, 25, 0.10) 0%, rgba(227, 25, 25, 0.03) 45%, rgba(227, 25, 25, 0) 72%)",
          pointerEvents: "none",
        }}
      />

      {/* Subtle studio floor edge shading near bottom corners */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 440,
          background:
            "radial-gradient(ellipse at 50% 105%, rgba(65, 45, 45, 0.24) 0%, rgba(110, 92, 92, 0.12) 48%, rgba(221, 212, 211, 0) 80%)",
          pointerEvents: "none",
        }}
      />

      {/* Bottom corner twinkling 4-point white sparkles like ref_042 / ref_115 */}
      <div style={{ position: "absolute", left: 54, bottom: 132 }}>
        <FourPointSparkle size={26} opacity={pulseA} rotateDeg={frame * 0.4} />
      </div>
      <div style={{ position: "absolute", left: 96, bottom: 96 }}>
        <FourPointSparkle size={14} opacity={pulseB} />
      </div>
      <div style={{ position: "absolute", right: 56, bottom: 148 }}>
        <FourPointSparkle size={24} opacity={pulseB} rotateDeg={-frame * 0.35} />
      </div>
      <div style={{ position: "absolute", right: 98, bottom: 108 }}>
        <FourPointSparkle size={15} opacity={pulseA} />
      </div>
      <div style={{ position: "absolute", left: 82, top: 142 }}>
        <FourPointSparkle size={18} opacity={0.45 * pulseA} />
      </div>
    </AbsoluteFill>
  );
};

// 9-point coral starburst accent positioned behind/beside subject
export const CoralStarburst: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly enterFrame: number;
  readonly exitFrame?: number;
}> = ({ x, y, size, enterFrame, exitFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame: frame - enterFrame,
    fps,
    config: { damping: 14, stiffness: 190 },
  });
  const exit =
    exitFrame !== undefined
      ? interpolate(frame, [exitFrame - 6, exitFrame], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;

  const scale = enter * exit;
  if (scale <= 0.01) return null;

  // Build 9-point smooth star path
  const points = 9;
  const outerR = 48;
  const innerR = 23;
  const cmds: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const px = 50 + r * Math.cos(angle);
    const py = 50 + r * Math.sin(angle);
    cmds.push(`${i === 0 ? "M" : "L"} ${px.toFixed(2)} ${py.toFixed(2)}`);
  }
  const d = `${cmds.join(" ")} Z`;

  return (
    <div
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        transform: `scale(${scale}) rotate(${(frame - enterFrame) * 0.9}deg)`,
        filter: "drop-shadow(0 8px 20px rgba(224, 82, 94, 0.34))",
        pointerEvents: "none",
      }}
    >
      <svg width={size} height={size} viewBox="0 0 100 100">
        <defs>
          <linearGradient id="starGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#EF7B85" />
            <stop offset="100%" stopColor="#D94452" />
          </linearGradient>
        </defs>
        <path d={d} fill="url(#starGrad)" />
      </svg>
    </div>
  );
};

// Crisp square pixel mosaic clusters seen during reveals/transitions in reference
export const MosaicPixelCluster: React.FC<{
  readonly originX: number;
  readonly originY: number;
  readonly startFrame: number;
  readonly duration?: number;
  readonly cellSize?: number;
  readonly pattern?: "scatter" | "wipe";
}> = ({
  originX,
  originY,
  startFrame,
  duration = 16,
  cellSize = 34,
  pattern = "scatter",
}) => {
  const frame = useCurrentFrame();
  const local = frame - startFrame;
  if (local < 0 || local > duration + 10) return null;

  const cells =
    pattern === "wipe"
      ? [
          { gx: 0, gy: 0, delay: 0, color: STUDIO_THEME.mosaicDark },
          { gx: 1, gy: 0, delay: 1, color: STUDIO_THEME.mosaicMid },
          { gx: 2, gy: 0, delay: 2, color: STUDIO_THEME.mosaicDark },
          { gx: 3, gy: 0, delay: 3, color: STUDIO_THEME.mosaicLight },
          { gx: 4, gy: 0, delay: 4, color: STUDIO_THEME.mosaicMid },
          { gx: 5, gy: 0, delay: 5, color: STUDIO_THEME.mosaicDark },
          { gx: 1, gy: 1, delay: 2, color: STUDIO_THEME.mosaicLight },
          { gx: 2, gy: 1, delay: 3, color: STUDIO_THEME.mosaicDark },
          { gx: 3, gy: 1, delay: 4, color: STUDIO_THEME.mosaicMid },
          { gx: 4, gy: 1, delay: 5, color: STUDIO_THEME.mosaicDark },
          { gx: 6, gy: 1, delay: 6, color: STUDIO_THEME.mosaicLight },
          { gx: 2, gy: 2, delay: 4, color: STUDIO_THEME.mosaicMid },
          { gx: 5, gy: 2, delay: 6, color: STUDIO_THEME.mosaicDark },
        ]
      : [
          { gx: 0, gy: 0, delay: 0, color: STUDIO_THEME.mosaicDark },
          { gx: 1, gy: 0, delay: 1, color: STUDIO_THEME.mosaicMid },
          { gx: 2, gy: 1, delay: 2, color: STUDIO_THEME.mosaicLight },
          { gx: 0, gy: 1, delay: 2, color: STUDIO_THEME.mosaicMid },
          { gx: -1, gy: 1, delay: 3, color: STUDIO_THEME.mosaicDark },
          { gx: 1, gy: 2, delay: 4, color: STUDIO_THEME.mosaicLight },
          { gx: 3, gy: 0, delay: 3, color: STUDIO_THEME.mosaicDark },
          { gx: -1, gy: 0, delay: 1, color: STUDIO_THEME.mosaicLight },
        ];

  return (
    <div
      style={{
        position: "absolute",
        left: originX,
        top: originY,
        pointerEvents: "none",
      }}
    >
      {cells.map((c, idx) => {
        const t = local - c.delay;
        if (t < 0 || t > duration) return null;
        // Stepped crisp pixel flash + fade out (no round blur)
        const opacity = t < 2 ? 0.95 : t > duration - 4 ? (duration - t) / 4 : 0.9;
        return (
          <div
            key={idx}
            style={{
              position: "absolute",
              left: c.gx * cellSize,
              top: c.gy * cellSize,
              width: cellSize,
              height: cellSize,
              backgroundColor: c.color,
              opacity: Math.max(0, Math.min(1, opacity)),
            }}
          />
        );
      })}
    </div>
  );
};

export type HeadlineSpan = {
  readonly text: string;
  readonly italic?: boolean;
};

// Giant crimson-gradient display headline placed behind Shreya's head/shoulders
export const DisplayHeadlineBehind: React.FC<{
  readonly lines: readonly (readonly HeadlineSpan[])[];
  readonly top: number;
  readonly fontSize: number;
  readonly startFrame: number;
  readonly endFrame: number;
  readonly align?: "center" | "left" | "right";
  readonly paddingX?: number;
  readonly lineHeight?: number;
  readonly letterSpacing?: number;
}> = ({
  lines,
  top,
  fontSize,
  startFrame,
  endFrame,
  align = "center",
  paddingX = 48,
  lineHeight = 0.94,
  letterSpacing = -2.5,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (frame < startFrame || frame > endFrame) return null;

  const enter = spring({
    frame: frame - startFrame,
    fps,
    config: { damping: 16, stiffness: 210, mass: 0.75 },
  });
  const exit = interpolate(frame, [endFrame - 6, endFrame], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const translateY = interpolate(enter, [0, 1], [34, 0]);
  const scale = interpolate(enter, [0, 1], [0.92, 1]);

  return (
    <div
      style={{
        position: "absolute",
        top,
        left: paddingX,
        right: paddingX,
        textAlign: align,
        opacity: enter * exit,
        transform: `translateY(${translateY}px) scale(${scale})`,
        filter: "drop-shadow(0px 10px 26px rgba(178, 8, 8, 0.34))",
        pointerEvents: "none",
      }}
    >
      {lines.map((line, li) => (
        <div
          key={li}
          style={{
            lineHeight,
            marginBottom: li < lines.length - 1 ? 6 : 0,
            whiteSpace: "nowrap",
          }}
        >
          {line.map((span, si) => (
            <span
              key={si}
              style={{
                fontFamily: span.italic ? DISPLAY_SERIF_ITALIC : DISPLAY_SANS,
                fontStyle: span.italic ? "italic" : "normal",
                fontWeight: span.italic ? 700 : 900,
                fontSize: span.italic ? Math.round(fontSize * 1.04) : fontSize,
                letterSpacing: span.italic ? -1 : letterSpacing,
                backgroundImage: `linear-gradient(180deg, ${STUDIO_THEME.crimsonBright} 0%, #B30B0B 56%, ${STUDIO_THEME.crimsonDeep} 100%)`,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                paddingRight: span.italic ? 8 : 0,
              }}
            >
              {span.text}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
};

// Tilted crimson-framed portrait/editorial card tucked behind shoulders
export const TiltedCrimsonCard: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly rotateDeg: number;
  readonly startFrame: number;
  readonly endFrame: number;
  readonly imageSrc?: string;
  readonly badgeLabel?: string;
  readonly title?: string;
  readonly subtitle?: string;
  readonly darkMode?: boolean;
}> = ({
  x,
  y,
  width,
  height,
  rotateDeg,
  startFrame,
  endFrame,
  imageSrc,
  badgeLabel,
  title,
  subtitle,
  darkMode = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (frame < startFrame || frame > endFrame) return null;

  const enter = spring({
    frame: frame - startFrame,
    fps,
    config: { damping: 14, stiffness: 185 },
  });
  const exit = interpolate(frame, [endFrame - 6, endFrame], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const floatY = Math.sin((frame - startFrame) * 0.08) * 6;
  const scale = interpolate(enter, [0, 1], [0.84, 1]);

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width,
        height,
        borderRadius: 18,
        border: `4.5px solid ${STUDIO_THEME.crimsonBorder}`,
        overflow: "hidden",
        backgroundColor: darkMode ? "#1E0707" : "#D9B9B9",
        transform: `translateY(${floatY}px) rotate(${rotateDeg}deg) scale(${scale})`,
        opacity: enter * exit,
        boxShadow:
          "0 14px 34px rgba(130, 8, 8, 0.28), inset 0 0 24px rgba(130, 8, 8, 0.25)",
        pointerEvents: "none",
      }}
    >
      {imageSrc && (
        <Img
          src={staticFile(imageSrc)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "50% 24%",
            filter: darkMode
              ? "grayscale(100%) contrast(1.25) brightness(0.76)"
              : "sepia(28%) saturate(1.15) contrast(1.08)",
          }}
        />
      )}

      {/* Crimson tint overlay inside portrait card */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: darkMode
            ? "linear-gradient(180deg, rgba(128,8,8,0.18) 0%, rgba(28,4,4,0.82) 100%)"
            : "linear-gradient(180deg, rgba(220,30,30,0.08) 0%, rgba(125,8,8,0.45) 100%)",
        }}
      />

      {(badgeLabel || title || subtitle) && (
        <div
          style={{
            position: "absolute",
            left: 16,
            right: 16,
            bottom: 16,
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          {badgeLabel && (
            <div
              style={{
                alignSelf: "flex-start",
                backgroundColor: STUDIO_THEME.pillRed,
                color: "#FFFFFF",
                fontFamily: DOT_MATRIX,
                fontSize: 18,
                letterSpacing: 1.5,
                padding: "3px 10px",
                borderRadius: 7,
              }}
            >
              {badgeLabel}
            </div>
          )}
          {title && (
            <div
              style={{
                color: "#FFFFFF",
                fontFamily: DISPLAY_SANS,
                fontWeight: 900,
                fontSize: 24,
                lineHeight: 1.0,
                letterSpacing: -0.6,
              }}
            >
              {title}
            </div>
          )}
          {subtitle && (
            <div
              style={{
                color: "rgba(255,235,235,0.88)",
                fontFamily: BODY_SANS,
                fontWeight: 600,
                fontSize: 14,
              }}
            >
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// High-impact red pill badge (sans or dot-matrix) matching "OF" / "V1 FORGE" pills in reference
export const RedPillBadge: React.FC<{
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly startFrame: number;
  readonly endFrame: number;
  readonly dotMatrix?: boolean;
  readonly rotateDeg?: number;
  readonly fontSize?: number;
}> = ({
  label,
  x,
  y,
  startFrame,
  endFrame,
  dotMatrix = false,
  rotateDeg = 0,
  fontSize = 30,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (frame < startFrame || frame > endFrame) return null;

  const pop = spring({
    frame: frame - startFrame,
    fps,
    config: { damping: 12, stiffness: 260 },
  });
  const exit = interpolate(frame, [endFrame - 5, endFrame], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%, -50%) rotate(${rotateDeg}deg) scale(${pop * exit})`,
        backgroundColor: STUDIO_THEME.pillRed,
        color: "#FFFFFF",
        fontFamily: dotMatrix ? DOT_MATRIX : DISPLAY_SANS,
        fontWeight: dotMatrix ? 400 : 800,
        fontSize,
        letterSpacing: dotMatrix ? 3 : 0.8,
        padding: dotMatrix ? "10px 24px" : "10px 22px",
        borderRadius: 14,
        boxShadow: "0 10px 28px rgba(215, 10, 10, 0.36)",
        whiteSpace: "nowrap",
        pointerEvents: "none",
      }}
    >
      {label}
    </div>
  );
};

// Pre-cut RGBA Shreya foreground layer with subtle cut-synced camera zooms
export const ShreyaForeground: React.FC = () => {
  const frame = useCurrentFrame();
  const frameIdx = Math.min(Math.max(0, frame), SPEECH_FRAME_COUNT - 1);
  const padded = String(frameIdx).padStart(3, "0");

  // Intentional multi-cam jump-cut scale steps synced ONLY to speech cuts
  let camScale = 1.0;
  let camY = 14; // nudge down 14px so bottom hem sits seamlessly past 1920
  if (frame >= 58 && frame < 105) {
    camScale = 1.045;
    camY = 22;
  } else if (frame >= 105 && frame < 189) {
    camScale = 1.015;
    camY = 16;
  } else if (frame >= 189 && frame < 256) {
    camScale = 1.05;
    camY = 24;
  } else if (frame >= 256) {
    // Slow dramatic push during climax "NOT AVAILABLE"
    const push = interpolate(frame, [256, 306], [1.055, 1.095], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    camScale = push;
    camY = 28;
  }

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <Img
        src={staticFile(`shreya-style-reel/frames/fg_${padded}.png`)}
        style={{
          width: 1080,
          height: 1920,
          transformOrigin: "50% 42%",
          transform: `translateY(${camY}px) scale(${camScale})`,
          filter: "drop-shadow(0 16px 32px rgba(45, 18, 18, 0.16))",
        }}
      />
      {/* Soft bottom vignette anchoring torso hem onto cyclorama edge */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 110,
          background:
            "linear-gradient(180deg, rgba(221,212,211,0) 0%, rgba(212,202,201,0.55) 75%, rgba(205,194,193,0.92) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

// Punchy synchronized captions sitting comfortably in the safe mid-lower lap area (y=1530)
export const StudioBottomCaption: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const active = SHREYA_CAPTIONS.find(
    (c) => frame >= c.startFrame && frame <= c.endFrame
  );
  if (!active) return null;

  const appear = spring({
    frame: frame - active.startFrame,
    fps,
    config: { damping: 18, stiffness: 250 },
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 72,
        right: 72,
        top: 1525,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "inline-flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          gap: "8px 12px",
          backgroundColor: "rgba(25, 12, 12, 0.84)",
          border: "1.5px solid rgba(230, 27, 27, 0.45)",
          borderRadius: 18,
          padding: "12px 24px",
          boxShadow: "0 12px 30px rgba(0, 0, 0, 0.28)",
          transform: `translateY(${interpolate(appear, [0, 1], [12, 0])}px) scale(${interpolate(appear, [0, 1], [0.95, 1])})`,
        }}
      >
        {active.words.map((w, idx) => {
          const spoken = frame >= w.startFrame;
          const isHighlight = Boolean(w.highlight) && spoken;
          return (
            <span
              key={idx}
              style={{
                fontFamily: w.highlight ? DISPLAY_SANS : BODY_SANS,
                fontWeight: w.highlight ? 900 : 700,
                fontSize: 34,
                letterSpacing: w.highlight ? 0.5 : -0.3,
                color: isHighlight
                  ? "#FFFFFF"
                  : spoken
                    ? "#F6EFEF"
                    : "rgba(246, 239, 239, 0.48)",
                backgroundColor: isHighlight ? STUDIO_THEME.pillRed : "transparent",
                padding: isHighlight ? "2px 10px" : "2px 0px",
                borderRadius: isHighlight ? 8 : 0,
                transition: "none",
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
