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
  IMPACT_DISPLAY,
  MONO_TAG,
  SANS_CLEAN,
  SERIF_QUOTE,
} from "./fonts";

export const REF_PALETTE = {
  bgTop: "#FAFAFA",
  bgMid: "#F3F3F3",
  bgBottom: "#E7E7E7",
  ink: "#141414",
  inkMuted: "#555555",
  crimson: "#F5B700",
  crimsonBright: "#FACC15",
  crimsonSoft: "rgba(245, 183, 0, 0.18)",
  darkCard: "#161618",
  polaroidBorder: "#E5E7EB",
};

// ---------------------------------------------------------------------------
// 1. High-Key White Studio Cyclorama Backdrop (matches parenting ref)
// ---------------------------------------------------------------------------
export const StudioWhiteBg: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse 95% 65% at 50% 28%, #FFFFFF 0%, #F4F4F4 58%, #E5E5E5 100%)",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.015) 0%, rgba(0,0,0,0) 20%, rgba(0,0,0,0) 80%, rgba(0,0,0,0.05) 100%)",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 2. Crimson Halftone Dot Ring (cloned from 0.1s & 0.7s of style ref)
// ---------------------------------------------------------------------------
export const HalftoneDotRing: React.FC<{
  readonly cx?: number;
  readonly cy?: number;
  readonly size?: number;
  readonly enterFrame?: number;
}> = ({ cx = 540, cy = 540, size = 760, enterFrame = 0 }) => {
  const frame = useCurrentFrame();
  const lf = Math.max(0, frame - enterFrame);
  const scale = interpolate(lf, [0, 18], [0.55, 1.05], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const opacity = interpolate(lf, [0, 8, 36, 54], [0, 0.85, 0.65, 0.25], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        left: cx - size / 2,
        top: cy - size / 2,
        width: size,
        height: size,
        borderRadius: size / 2,
        scale: `${scale}`,
        opacity,
        backgroundImage: `radial-gradient(circle, ${REF_PALETTE.crimson} 4.5px, transparent 5px)`,
        backgroundSize: "18px 18px",
        WebkitMaskImage:
          "radial-gradient(circle, transparent 34%, rgba(0,0,0,0.95) 50%, rgba(0,0,0,0.75) 62%, transparent 74%)",
        maskImage:
          "radial-gradient(circle, transparent 34%, rgba(0,0,0,0.95) 50%, rgba(0,0,0,0.75) 62%, transparent 74%)",
        pointerEvents: "none",
        zIndex: 6,
      }}
    />
  );
};

// ---------------------------------------------------------------------------
// 3. Left Crimson Halftone Strip + Pixel Streak (cloned from 2.7s & 4.1s)
// ---------------------------------------------------------------------------
export const HalftoneEdgeStrip: React.FC<{
  readonly side?: "left" | "right";
}> = ({ side = "left" }) => {
  const frame = useCurrentFrame();
  const driftY = (frame * 1.4) % 36;

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        [side]: 0,
        width: 56,
        backgroundImage: `radial-gradient(circle, ${REF_PALETTE.crimson} 4px, transparent 4.5px)`,
        backgroundSize: "16px 18px",
        backgroundPosition: `0px ${driftY}px`,
        opacity: 0.55,
        WebkitMaskImage:
          side === "left"
            ? "linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)"
            : "linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)",
        maskImage:
          side === "left"
            ? "linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)"
            : "linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)",
        pointerEvents: "none",
        zIndex: 8,
      }}
    />
  );
};

// ---------------------------------------------------------------------------
// 4. Red Pixel Accent Squares (cloned from 4.1s floating squares)
// ---------------------------------------------------------------------------
export const RedAccentPixels: React.FC<{ readonly activeFrame?: number }> = ({
  activeFrame = 0,
}) => {
  const frame = useCurrentFrame();
  const lf = Math.max(0, frame - activeFrame);
  const floatA = Math.sin(lf / 14) * 10;
  const floatB = Math.cos(lf / 18) * 12;

  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 230 + floatA,
          left: 88,
          width: 34,
          height: 34,
          backgroundColor: REF_PALETTE.crimson,
          borderRadius: 6,
          filter: "blur(1.5px)",
          opacity: 0.78,
          zIndex: 18,
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 640 + floatB,
          right: 84,
          width: 24,
          height: 24,
          backgroundColor: REF_PALETTE.crimson,
          borderRadius: 5,
          filter: "blur(1px)",
          opacity: 0.7,
          zIndex: 18,
          pointerEvents: "none",
        }}
      />
    </>
  );
};

// ---------------------------------------------------------------------------
// 5. Reference Typography Lockup (Clean Black Lead-In + Heavy Crimson Stamp)
// ---------------------------------------------------------------------------
export const RefHeroTitle: React.FC<{
  readonly leadText?: string;
  readonly impactText: string;
  readonly subText?: string;
  readonly impactSize?: number;
  readonly showCursor?: boolean;
  readonly style?: React.CSSProperties;
}> = ({
  leadText,
  impactText,
  subText,
  impactSize = 104,
  showCursor = false,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 200 },
  });

  const leadSlide = interpolate(enter, [0, 1], [18, 0]);
  const impactScale = interpolate(enter, [0, 1], [0.84, 1]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        paddingLeft: 76,
        paddingRight: 76,
        zIndex: 35,
        ...style,
      }}
    >
      {leadText && (
        <div
          style={{
            fontFamily: SANS_CLEAN,
            fontWeight: 700,
            fontSize: 44,
            lineHeight: 1.15,
            letterSpacing: "-0.03em",
            color: REF_PALETTE.ink,
            translate: `0px ${leadSlide}px`,
            opacity: interpolate(frame, [0, 6], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {leadText}
        </div>
      )}

      <div
        style={{
          position: "relative",
          display: "inline-flex",
          alignItems: "center",
          fontFamily: IMPACT_DISPLAY,
          fontSize: impactSize,
          lineHeight: 0.96,
          letterSpacing: "0.015em",
          color: REF_PALETTE.crimsonBright,
          WebkitTextStroke: "4px #141414",
          paintOrder: "stroke fill",
          textTransform: "uppercase",
          marginTop: 6,
          scale: `${impactScale}`,
          textShadow: "0 6px 0 rgba(20, 20, 20, 0.85), 0 14px 28px rgba(245, 183, 0, 0.28)",
          opacity: interpolate(frame, [0, 5], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <span>{impactText}</span>
        {showCursor && (
          <svg
            width="42"
            height="48"
            viewBox="0 0 34 42"
            fill="none"
            style={{
              position: "absolute",
              right: -46,
              bottom: -14,
              filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.28))",
            }}
          >
            <path
              d="M2 2L2 34L11 26L18 39L23 37L16 23L26 23L2 2Z"
              fill="#FFFFFF"
              stroke="#141414"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>

      {subText && (
        <div
          style={{
            fontFamily: SERIF_QUOTE,
            fontStyle: "italic",
            fontWeight: 600,
            fontSize: 34,
            lineHeight: 1.25,
            color: REF_PALETTE.inkMuted,
            marginTop: 12,
            opacity: interpolate(frame, [6, 16], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {subText}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 6. Tilted Polaroid Illustration Card with Optional Red Badge (2.2s motif)
// ---------------------------------------------------------------------------
export const TiltedPhotoCard: React.FC<{
  readonly imageSrc?: string;
  readonly children?: React.ReactNode;
  readonly tag?: string;
  readonly caption?: string;
  readonly badgeText?: string;
  readonly rotateDeg?: number;
  readonly delayFrames?: number;
  readonly width?: number;
  readonly height?: number;
  readonly style?: React.CSSProperties;
}> = ({
  imageSrc,
  children,
  tag,
  caption,
  badgeText,
  rotateDeg = -3,
  delayFrames = 0,
  width = 500,
  height = 520,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lf = Math.max(0, frame - delayFrames);
  const pop = spring({
    frame: lf,
    fps,
    config: { damping: 14, stiffness: 185 },
  });
  const driftY = Math.sin((frame + delayFrames * 2) / 18) * 5;

  return (
    <div
      style={{
        position: "relative",
        width,
        backgroundColor: "#FFFFFF",
        borderRadius: 28,
        padding: 14,
        border: `4px solid ${REF_PALETTE.polaroidBorder}`,
        boxShadow:
          "0 28px 65px rgba(0, 0, 0, 0.18), 0 6px 18px rgba(0, 0, 0, 0.08)",
        scale: `${interpolate(pop, [0, 1], [0.78, 1])}`,
        translate: `0px ${interpolate(pop, [0, 1], [44, 0]) + driftY}px`,
        rotate: `${rotateDeg}deg`,
        opacity: interpolate(lf, [0, 6], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        ...style,
      }}
    >
      {tag && (
        <div
          style={{
            fontFamily: MONO_TAG,
            fontWeight: 700,
            fontSize: 17,
            color: REF_PALETTE.inkMuted,
            letterSpacing: "0.06em",
            marginBottom: 8,
            paddingLeft: 6,
          }}
        >
          {tag}
        </div>
      )}

      <div
        style={{
          width: "100%",
          height: height - (caption ? 88 : 44),
          borderRadius: 18,
          overflow: "hidden",
          backgroundColor: "#F3F3F3",
        }}
      >
        {imageSrc ? (
          <Img
            src={staticFile(imageSrc)}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />
        ) : (
          children
        )}
      </div>

      {caption && (
        <div
          style={{
            fontFamily: SANS_CLEAN,
            fontWeight: 700,
            fontSize: 24,
            color: REF_PALETTE.ink,
            textAlign: "center",
            paddingTop: 12,
            paddingBottom: 4,
            letterSpacing: "-0.02em",
          }}
        >
          {caption}
        </div>
      )}

      {badgeText && (
        <div
          style={{
            position: "absolute",
            right: -18,
            bottom: 34,
            backgroundColor: REF_PALETTE.crimson,
            color: "#141414",
            fontFamily: IMPACT_DISPLAY,
            fontSize: 34,
            padding: "8px 18px",
            borderRadius: 14,
            border: "2px solid #141414",
            boxShadow: "0 12px 24px rgba(245, 183, 0, 0.35)",
            rotate: "4deg",
          }}
        >
          {badgeText}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 7. Dark Rounded Vertical Pillar Card (cloned from 5.8s–6.8s of style ref)
// ---------------------------------------------------------------------------
export const DarkPillarCard: React.FC<{
  readonly num: string;
  readonly title: string;
  readonly subtitle: string;
  readonly imageSrc?: string;
  readonly mediaNode?: React.ReactNode;
  readonly delayFrames?: number;
  readonly active?: boolean;
  readonly style?: React.CSSProperties;
}> = ({
  num,
  title,
  subtitle,
  imageSrc,
  mediaNode,
  delayFrames = 0,
  active = false,
  style,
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
        backgroundColor: REF_PALETTE.darkCard,
        borderRadius: 24,
        padding: 18,
        border: active
          ? `3px solid ${REF_PALETTE.crimson}`
          : "2px solid rgba(255,255,255,0.12)",
        boxShadow: active
          ? "0 24px 55px rgba(245, 183, 0, 0.28)"
          : "0 20px 45px rgba(0,0,0,0.22)",
        display: "flex",
        flexDirection: "column",
        gap: 10,
        scale: `${interpolate(pop, [0, 1], [0.82, 1])}`,
        opacity: interpolate(lf, [0, 6], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        ...style,
      }}
    >
      {(imageSrc || mediaNode) && (
        <div
          style={{
            width: "100%",
            height: 170,
            borderRadius: 16,
            overflow: "hidden",
          }}
        >
          {imageSrc ? (
            <Img
              src={staticFile(imageSrc)}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            mediaNode
          )}
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span
          style={{
            backgroundColor: REF_PALETTE.crimson,
            color: "#141414",
            fontFamily: MONO_TAG,
            fontWeight: 700,
            fontSize: 18,
            padding: "4px 10px",
            borderRadius: 8,
          }}
        >
          {num}
        </span>
        <span
          style={{
            fontFamily: IMPACT_DISPLAY,
            fontSize: 32,
            color: "#FFFFFF",
            letterSpacing: "0.02em",
          }}
        >
          {title}
        </span>
      </div>
      <div
        style={{
          fontFamily: SANS_CLEAN,
          fontWeight: 500,
          fontSize: 20,
          color: "rgba(255,255,255,0.74)",
          lineHeight: 1.3,
        }}
      >
        {subtitle}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 8. Blended Person Video Layer (smooth top-edge studio blend — zero cutout halo)
// ---------------------------------------------------------------------------
export const BlendedPersonLayer: React.FC<{
  readonly trimBefore: number;
  readonly topOffsetPx: number;
  readonly fadeStartPx: number;
  readonly fadeEndPx: number;
  readonly scale?: number;
  readonly transformOrigin?: string;
}> = ({
  trimBefore,
  topOffsetPx,
  fadeStartPx,
  fadeEndPx,
  scale = 1,
  transformOrigin = "50% 45%",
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
        transformOrigin,
        WebkitMaskImage: maskGradient,
        maskImage: maskGradient,
        pointerEvents: "none",
        zIndex: 14,
      }}
    >
      <Video
        name="Speaker Footage (gratitude.m4v)"
        src={staticFile("parenting-reel/gratitude.m4v")}
        trimBefore={trimBefore}
        muted
        objectFit="cover"
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
};

// ---------------------------------------------------------------------------
// 9. Halftone Crimson Wipe Transition between Person & Illustrated Scenes
// ---------------------------------------------------------------------------
export const CrimsonHalftoneWipe: React.FC<{
  readonly triggerFrames: ReadonlyArray<number>;
}> = ({ triggerFrames }) => {
  const frame = useCurrentFrame();
  let active = 0;
  for (const t of triggerFrames) {
    const d = frame - t;
    if (d >= -6 && d <= 6) {
      active = 1 - Math.abs(d) / 6.5;
      break;
    }
  }
  if (active <= 0.02) return null;
  const r = Math.round(active * 17);

  return (
    <AbsoluteFill
      style={{
        zIndex: 90,
        pointerEvents: "none",
        opacity: active * 0.9,
        backgroundColor: `rgba(245, 183, 0, ${active * 0.16})`,
        backgroundImage: `radial-gradient(circle, ${REF_PALETTE.crimson} ${r}px, transparent ${r + 1}px)`,
        backgroundSize: "40px 40px",
      }}
    />
  );
};

// ---------------------------------------------------------------------------
// 10. Clean Subtitle Pill (Instagram Bottom Safe Zone: bottom 140px)
// ---------------------------------------------------------------------------
export const StudioCaptionPill: React.FC<{ readonly text: string }> = ({
  text,
}) => {
  if (!text) return null;
  return (
    <div
      style={{
        position: "absolute",
        bottom: 135,
        left: 52,
        right: 52,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        zIndex: 80,
      }}
    >
      <div
        style={{
          backgroundColor: "rgba(20, 20, 20, 0.90)",
          color: "#FFFFFF",
          fontFamily: SANS_CLEAN,
          fontWeight: 700,
          fontSize: 40,
          lineHeight: 1.28,
          padding: "16px 30px",
          borderRadius: 18,
          borderLeft: `8px solid ${REF_PALETTE.crimson}`,
          boxShadow: "0 14px 32px rgba(0,0,0,0.24)",
          textAlign: "center",
          maxWidth: 940,
        }}
      >
        {text}
      </div>
    </div>
  );
};
