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
  CONDENSED_HERO,
  IMPACT_DISPLAY,
  MONO_TAG,
  SANS_CLEAN,
  SERIF_ITALIC,
} from "./fonts";
import type {
  ActiveCrop,
  BeatOverlay,
  CaptionPhrase,
  TargetReticleItem,
  ThemePalette,
} from "./schema";

export const resolveMediaSrc = (src: string): string => {
  if (!src) return "";
  if (
    src.startsWith("http://") ||
    src.startsWith("https://") ||
    src.startsWith("blob:") ||
    src.startsWith("data:") ||
    src.startsWith("/")
  ) {
    return src;
  }
  return staticFile(src);
};

export const isLightHex = (hex: string): boolean => {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  return luma > 160;
};

// ---------------------------------------------------------------------------
// 1. Dynamic Studio Canvas Background
// ---------------------------------------------------------------------------
export const DynamicStudioCanvas: React.FC<{
  readonly theme: ThemePalette;
  readonly archetype?: string;
}> = ({ theme, archetype }) => {
  const isDirectorLight =
    !theme.isDark &&
    (archetype === "studio-director" || archetype === "studio-card-explainer");

  if (isDirectorLight) {
    return (
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 95% 65% at 50% 24%, #FFFFFF 0%, #F2F4F8 55%, #E3E6EE 100%)",
        }}
      >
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
  }

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${theme.bgTop} 0%, ${theme.bgBottom} 100%)`,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: theme.isDark
            ? "radial-gradient(circle, rgba(255,255,255,0.06) 1.5px, transparent 2px)"
            : "radial-gradient(circle, rgba(20,20,24,0.045) 1.5px, transparent 2px)",
          backgroundSize: "26px 26px",
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 2. Ambient Accent Ring (Layercut Behind-Head Motif)
// ---------------------------------------------------------------------------
export const DynamicAccentRing: React.FC<{
  readonly theme: ThemePalette;
  readonly cy?: number;
  readonly size?: number;
}> = ({ theme, cy = 480, size = 760 }) => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, 22], [0.68, 1.04], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 540 - size / 2,
        top: cy - size / 2,
        width: size,
        height: size,
        borderRadius: size / 2,
        scale: `${scale}`,
        opacity: theme.isDark ? 0.42 : 0.52,
        backgroundImage: `radial-gradient(circle, ${theme.accent} 4.5px, transparent 5px)`,
        backgroundSize: "20px 20px",
        WebkitMaskImage:
          "radial-gradient(circle, transparent 36%, rgba(0,0,0,0.95) 52%, rgba(0,0,0,0.55) 66%, transparent 76%)",
        maskImage:
          "radial-gradient(circle, transparent 36%, rgba(0,0,0,0.95) 52%, rgba(0,0,0,0.55) 66%, transparent 76%)",
        pointerEvents: "none",
        zIndex: 6,
      }}
    />
  );
};

// ---------------------------------------------------------------------------
// 3. Speaker / Browser Video Layer (Studio Card, Browser Showcase, Studio Blend)
// ---------------------------------------------------------------------------
const DirectorTargetReticle: React.FC<{
  readonly reticle: TargetReticleItem;
}> = ({ reticle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pulse = 1 + Math.sin((frame / fps) * 7.5) * 0.14;
  const ringOpacity = interpolate(Math.sin((frame / fps) * 7.5), [-1, 1], [0.45, 1]);

  return (
    <div
      style={{
        position: "absolute",
        left: `${reticle.xPercent}%`,
        top: `${reticle.yPercent}%`,
        translate: "-50% -50%",
        zIndex: 30,
        pointerEvents: "none",
      }}
    >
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
      {reticle.label && (
        <div
          style={{
            position: "absolute",
            right: 68,
            top: "50%",
            translate: "0px -50%",
            backgroundColor: "#22C55E",
            color: "#FFFFFF",
            fontFamily: SANS_CLEAN,
            fontWeight: 800,
            fontSize: 18,
            padding: "6px 14px",
            borderRadius: 999,
            whiteSpace: "nowrap",
            boxShadow: "0 8px 20px rgba(22, 163, 74, 0.4)",
          }}
        >
          {reticle.label} →
        </div>
      )}
    </div>
  );
};

export const SpeakerVideoFrame: React.FC<{
  readonly videoSrc: string;
  readonly trimBeforeFrames: number;
  readonly zoom?: number;
  readonly zoomTo?: number | null;
  readonly originX?: string | null;
  readonly originY?: string | null;
  readonly framingMode: "studio-blend" | "studio-card" | "full-overlay" | "split-broll";
  readonly stageKind?: "speaker-card" | "browser-showcase" | "studio-blend" | "full-stage";
  readonly activeCrop?: ActiveCrop | null;
  readonly cardBadgeText?: string | null;
  readonly cardBadgeTone?: "blue" | "green" | "red" | null;
  readonly targetReticle?: TargetReticleItem | null;
  readonly hasLowerZoneOccupied?: boolean;
  readonly speakerSettle?: boolean | null;
  readonly beatFrameOffset?: number;
  readonly beatDurationFrames?: number;
  readonly headTopRatio: number;
}> = ({
  videoSrc,
  trimBeforeFrames,
  zoom = 1,
  zoomTo,
  originX = "50%",
  originY = "50%",
  framingMode,
  stageKind,
  activeCrop,
  cardBadgeText,
  cardBadgeTone = "blue",
  targetReticle,
  hasLowerZoneOccupied = false,
  speakerSettle = false,
  beatFrameOffset = 0,
  beatDurationFrames = 60,
  headTopRatio,
}) => {
  const resolved = resolveMediaSrc(videoSrc);
  const { width, height, fps } = useVideoConfig();
  const seqFrame = useCurrentFrame();
  const beatFrame = Math.max(0, seqFrame + beatFrameOffset);

  const animatedZoom =
    zoomTo != null && zoomTo !== zoom
      ? interpolate(
          beatFrame,
          [0, Math.max(12, beatDurationFrames)],
          [zoom, zoomTo],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          }
        )
      : zoom;

  const effectiveStage =
    stageKind ||
    (framingMode === "full-overlay"
      ? "full-stage"
      : framingMode === "studio-card"
        ? "speaker-card"
        : "studio-blend");

  if (effectiveStage === "speaker-card" || effectiveStage === "browser-showcase") {
    const isBrowser = effectiveStage === "browser-showcase";
    const cardW = isBrowser ? 968 : hasLowerZoneOccupied ? 840 : 880;
    const cardH = isBrowser ? 592 : hasLowerZoneOccupied ? 605 : 635;
    const topPos = isBrowser ? 560 : hasLowerZoneOccupied ? 765 : 715;
    const radius = isBrowser ? 34 : 42;

    const pop = spring({
      frame: beatFrame,
      fps,
      config: { damping: 16, stiffness: 175 },
    });
    const settleScale = speakerSettle
      ? interpolate(beatFrame, [32, 62], [1.0, 0.92], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        })
      : 1;
    const settleY = speakerSettle
      ? interpolate(beatFrame, [32, 62], [0, 42], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        })
      : 0;

    const cropTopRatio = activeCrop?.topRatio ?? 0;
    const cropHeightRatio = activeCrop?.heightRatio ?? 1;
    const cropLeftRatio = activeCrop?.leftRatio ?? 0;
    const cropWidthRatio = activeCrop?.widthRatio ?? 1;
    const isLetterboxed = cropHeightRatio < 0.88 || cropWidthRatio < 0.88;

    const badgeColors =
      cardBadgeTone === "green"
        ? { bg: "#16A34A", text: "#FFFFFF", glow: "rgba(22,163,74,0.3)" }
        : cardBadgeTone === "red"
          ? { bg: "#EF4444", text: "#FFFFFF", glow: "rgba(239,68,68,0.3)" }
          : { bg: "#2563EB", text: "#FFFFFF", glow: "rgba(37,99,235,0.3)" };

    // Compute pixel-exact scaled source wrapper so active content box fills cardW x cardH without black bars
    const compAspect = width / height;
    let videoW = cardW;
    let videoH = Math.round(videoW / compAspect);
    let offsetLeft = 0;
    let offsetTop = 0;

    if (isLetterboxed) {
      const wByWidth = cardW / Math.max(0.25, cropWidthRatio);
      const hByHeight = cardH / Math.max(0.15, cropHeightRatio);
      const wByHeight = hByHeight * compAspect;
      videoW = Math.round(Math.max(wByWidth, wByHeight));
      videoH = Math.round(videoW / compAspect);
      const activeBoxW = videoW * cropWidthRatio;
      const activeBoxH = videoH * cropHeightRatio;
      offsetLeft = -Math.round(
        cropLeftRatio * videoW + Math.max(0, (activeBoxW - cardW) / 2)
      );
      offsetTop = -Math.round(
        cropTopRatio * videoH + Math.max(0, (activeBoxH - cardH) / 2)
      );
    }

    return (
      <div
        style={{
          position: "absolute",
          top: topPos,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          zIndex: 20,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            width: cardW,
            height: cardH,
            borderRadius: radius,
            backgroundColor: isBrowser ? "#111827" : "#FFFFFF",
            border: "8px solid #FFFFFF",
            boxShadow:
              "0 34px 88px rgba(15, 23, 42, 0.18), 0 8px 24px rgba(15, 23, 42, 0.08)",
            overflow: "hidden",
            position: "relative",
            scale: `${interpolate(pop, [0, 1], [0.94, 1]) * settleScale}`,
            translate: `0px ${settleY}px`,
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              scale: `${animatedZoom}`,
              transformOrigin: `${originX || "50%"} ${originY || "50%"}`,
            }}
          >
            {isLetterboxed ? (
              <div
                style={{
                  position: "absolute",
                  width: videoW,
                  height: videoH,
                  left: offsetLeft,
                  top: offsetTop,
                }}
              >
                <Video
                  src={resolved}
                  trimBefore={Math.max(0, trimBeforeFrames)}
                  muted
                  objectFit="cover"
                  style={{ width: "100%", height: "100%" }}
                />
              </div>
            ) : (
              <Video
                src={resolved}
                trimBefore={Math.max(0, trimBeforeFrames)}
                muted
                objectFit="cover"
                style={{
                  width: "100%",
                  height: "100%",
                  objectPosition: `50% ${Math.round(Math.max(18, Math.min(72, (headTopRatio + 0.22) * 100)))}%`,
                }}
              />
            )}

            {targetReticle && <DirectorTargetReticle reticle={targetReticle} />}
          </div>

          {cardBadgeText && (
            <div
              style={{
                position: "absolute",
                top: 22,
                right: 22,
                backgroundColor: badgeColors.bg,
                color: badgeColors.text,
                fontFamily: SANS_CLEAN,
                fontWeight: 800,
                fontSize: 22,
                padding: "9px 20px",
                borderRadius: 999,
                boxShadow: `0 10px 26px ${badgeColors.glow}`,
                zIndex: 25,
              }}
            >
              {cardBadgeText}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (framingMode === "full-overlay") {
    return (
      <AbsoluteFill style={{ zIndex: 10 }}>
        <AbsoluteFill
          style={{
            scale: `${animatedZoom}`,
            transformOrigin: `${originX || "50%"} 42%`,
          }}
        >
          <Video
            src={resolved}
            trimBefore={Math.max(0, trimBeforeFrames)}
            muted
            objectFit="cover"
            style={{ width: "100%", height: "100%" }}
          />
        </AbsoluteFill>
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 660,
            background:
              "linear-gradient(180deg, rgba(10,12,18,0.82) 0%, rgba(10,12,18,0.48) 58%, rgba(10,12,18,0) 100%)",
            pointerEvents: "none",
          }}
        />
      </AbsoluteFill>
    );
  }

  // Keep top feather cleanly in upper wall band above any raised hand/crown
  const headPx = Math.round(headTopRatio * height);
  const targetCrownY = 740;
  const topOffsetPx = Math.max(120, Math.min(320, targetCrownY - headPx));
  const localEnd = Math.min(540, Math.max(180, Math.round(headPx - 160)));
  const localStart = Math.max(40, localEnd - 200);

  const maskGradient = `linear-gradient(to bottom, rgba(0,0,0,0) 0px, rgba(0,0,0,0) ${localStart}px, rgba(0,0,0,0.65) ${Math.round(
    (localStart + localEnd) / 2
  )}px, rgba(0,0,0,1) ${localEnd}px, rgba(0,0,0,1) 100%)`;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: topOffsetPx,
        height,
        scale: `${animatedZoom}`,
        transformOrigin: `${originX || "50%"} 42%`,
        WebkitMaskImage: maskGradient,
        maskImage: maskGradient,
        pointerEvents: "none",
        zIndex: 12,
      }}
    >
      <Video
        src={resolved}
        trimBefore={Math.max(0, trimBeforeFrames)}
        muted
        objectFit="cover"
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
};

// ---------------------------------------------------------------------------
// 4. Kinetic Beat Visualizer (Titles, Glass Plates, Animated Charts, Images)
// ---------------------------------------------------------------------------
export const StudioTopProgressBar: React.FC<{
  readonly accent: string;
}> = ({ accent }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const pct = Math.min(100, Math.max(0, (frame / Math.max(1, durationInFrames - 1)) * 100));

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: 10,
        backgroundColor: "rgba(0,0,0,0.08)",
        zIndex: 95,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          height: "100%",
          width: `${pct}%`,
          backgroundColor: accent,
        }}
      />
    </div>
  );
};

const LayercutHalftoneBeat: React.FC<{
  readonly beat: BeatOverlay;
  readonly beatIndex: number;
  readonly theme: ThemePalette;
  readonly enter: number;
  readonly frame: number;
}> = ({ beat, beatIndex, theme, enter, frame }) => {
  const mode = beatIndex % 4;
  const drift = Math.sin(frame / 14) * 8;
  const laserOpacity =
    mode === 0 ? interpolate(frame, [16, 21, 27], [0, 0.92, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 35 }}>
      {/* Beat 0: Vertical Red Laser Streak Transition from AQOOYAb 0.73s */}
      {laserOpacity > 0.02 && (
        <div
          style={{
            position: "absolute",
            left: "49%",
            top: 220,
            width: 24,
            height: 1120,
            background: `linear-gradient(180deg, ${theme.accent} 0%, rgba(231,27,44,0.15) 100%)`,
            filter: "blur(6px)",
            opacity: laserOpacity,
            zIndex: 50,
          }}
        />
      )}

      {/* Beat 1: Left Crimson Halftone Edge Strip (AQOOYAb 2.20s) */}
      {mode === 1 && (
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 0,
            width: 58,
            backgroundImage: `radial-gradient(circle, ${theme.accent} 4.2px, transparent 4.8px)`,
            backgroundSize: "16px 18px",
            backgroundPosition: `0px ${(frame * 1.4) % 36}px`,
            opacity: 0.65,
            WebkitMaskImage:
              "linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)",
            maskImage:
              "linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)",
          }}
        />
      )}

      {/* Beat 2: Blurred Crimson Accent Pixel Squares (kept in upper margin clear of speaker face) */}
      {mode === 2 && (
        <>
          <div
            style={{
              position: "absolute",
              top: 215 + drift,
              left: 72,
              width: 52,
              height: 52,
              borderRadius: 10,
              backgroundColor: theme.accent,
              filter: "blur(4px)",
              opacity: 0.85,
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 410 - drift,
              right: 72,
              width: 34,
              height: 34,
              borderRadius: 8,
              backgroundColor: theme.accent,
              filter: "blur(2.5px)",
              opacity: 0.72,
            }}
          />
        </>
      )}

      {/* Beat 3: Clean Tilted Floating Takeaway Badges Above Head (replaces empty blurred shapes) */}
      {mode === 3 && (
        <div
          style={{
            position: "absolute",
            top: 235,
            left: 58,
            right: 58,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 20,
            pointerEvents: "none",
          }}
        >
          {(beat.microCards && beat.microCards.length >= 2
            ? beat.microCards.slice(0, 2)
            : [
                {
                  title: beat.hero,
                  subtitle: beat.lead || "Key Insight",
                  icon: "★",
                  tone: "neutral" as const,
                  rotateDeg: -3,
                },
                {
                  title: beat.badge || "Takeaway",
                  subtitle: beat.sub || "Keep Watching",
                  icon: "→",
                  tone: "blue" as const,
                  rotateDeg: 3,
                },
              ]
          ).map((mc, ci) => (
            <div
              key={ci}
              style={{
                flex: 1,
                backgroundColor: ci === 1 ? "#141416" : "#FFFFFF",
                color: ci === 1 ? "#FFFFFF" : "#141416",
                borderRadius: 24,
                padding: "18px 22px",
                border: `2px solid ${ci === 1 ? theme.accent : "#E5E7EB"}`,
                boxShadow: "0 20px 44px rgba(15,23,42,0.14)",
                rotate: `${mc.rotateDeg ?? (ci === 0 ? -3 : 3)}deg`,
                translate: `0px ${ci === 0 ? drift * 0.45 : -drift * 0.45}px`,
                scale: `${interpolate(enter, [0, 1], [0.85, 1])}`,
                display: "flex",
                alignItems: "center",
                gap: 14,
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  backgroundColor: ci === 1 ? theme.accent : "rgba(231,27,44,0.12)",
                  color: ci === 1 ? "#FFFFFF" : theme.accent,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                  fontWeight: 800,
                  fontFamily: SANS_CLEAN,
                  flexShrink: 0,
                }}
              >
                {mc.icon || "•"}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 2, textAlign: "left" }}>
                <div style={{ fontFamily: SANS_CLEAN, fontWeight: 800, fontSize: 23, lineHeight: 1.15 }}>
                  {mc.title}
                </div>
                <div
                  style={{
                    fontFamily: SANS_CLEAN,
                    fontWeight: 600,
                    fontSize: 17,
                    color: ci === 1 ? "rgba(255,255,255,0.75)" : "#6B7280",
                  }}
                >
                  {mc.subtitle}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main Studio Lockup Above Head (Clean AQOOYAb Typography, Zero Dark Pill Clutter) */}
      <div
        style={{
          position: "absolute",
          top: mode === 3 ? 425 : 250,
          left: 64,
          right: 64,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          gap: 12,
        }}
      >
        {/* Tilted Twin Cards Above Head on Beat 1 (uses AI microCards when available) */}
        {mode === 1 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 24,
              marginBottom: 8,
              scale: `${interpolate(enter, [0, 1], [0.84, 1])}`,
            }}
          >
            <div
              style={{
                width: 270,
                minHeight: 270,
                backgroundColor: "#FFFFFF",
                borderRadius: 20,
                padding: 18,
                border: "3px solid #E5E7EB",
                boxShadow: "0 22px 50px rgba(0,0,0,0.16)",
                rotate: "-6deg",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                textAlign: "left",
              }}
            >
              <div style={{ fontFamily: MONO_TAG, fontSize: 15, color: "#6B7280" }}>
                {beat.microCards?.[0]?.icon || "//"} {beat.topPillLabel || beat.badge}
              </div>
              <div style={{ fontFamily: SANS_CLEAN, fontWeight: 800, fontSize: 27, lineHeight: 1.15, color: "#141416" }}>
                {beat.microCards?.[0]?.title || beat.hero}
              </div>
              <div style={{ fontFamily: SANS_CLEAN, fontWeight: 700, fontSize: 19, color: theme.accent }}>
                {beat.microCards?.[0]?.subtitle || beat.metricValue || beat.lead}
              </div>
            </div>

            <div
              style={{
                position: "relative",
                width: 270,
                minHeight: 270,
                background: "linear-gradient(145deg,#18181B,#27272A)",
                borderRadius: 20,
                padding: 18,
                border: "3px solid #FFFFFF",
                boxShadow: "0 24px 55px rgba(0,0,0,0.22)",
                rotate: "5deg",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
                gap: 10,
              }}
            >
              <div
                style={{
                  fontFamily: IMPACT_DISPLAY,
                  fontSize: 40,
                  color: "#FFFFFF",
                  lineHeight: 1.06,
                  textTransform: "uppercase",
                  textAlign: "center",
                }}
              >
                {beat.microCards?.[1]?.title || beat.hero}
              </div>
              <div
                style={{
                  fontFamily: SANS_CLEAN,
                  fontWeight: 600,
                  fontSize: 18,
                  color: "rgba(255,255,255,0.78)",
                  textAlign: "center",
                }}
              >
                {beat.microCards?.[1]?.subtitle || beat.lead}
              </div>
              <div
                style={{
                  position: "absolute",
                  right: -16,
                  bottom: 26,
                  backgroundColor: theme.accent,
                  color: "#FFFFFF",
                  fontFamily: IMPACT_DISPLAY,
                  fontSize: 32,
                  padding: "6px 18px",
                  borderRadius: 12,
                  boxShadow: "0 10px 24px rgba(225, 29, 72, 0.35)",
                }}
              >
                {beat.microCards?.[1]?.icon || "?"}
              </div>
            </div>
          </div>
        )}

        {/* Lead Text (Crisp Small Black Sans) */}
        {beat.lead && (
          <div
            style={{
              fontFamily: SANS_CLEAN,
              fontWeight: 700,
              fontSize: 42,
              lineHeight: 1.15,
              letterSpacing: "-0.03em",
              color: "#141416",
              translate: `0px ${interpolate(enter, [0, 1], [14, 0])}px`,
            }}
          >
            {beat.lead}
          </div>
        )}

        {/* Impact Crimson Display Text (Pure Accent Color, Zero Black Outline) */}
        {mode !== 1 && (
          <div
            style={{
              position: "relative",
              display: "inline-flex",
              alignItems: "center",
              fontFamily: mode === 2 ? IMPACT_DISPLAY : SANS_CLEAN,
              fontWeight: 800,
              fontSize: mode === 2 ? 98 : mode === 3 ? 58 : 84,
              lineHeight: 0.98,
              letterSpacing: mode === 2 ? "0.015em" : "-0.04em",
              color: theme.accent,
              textTransform: mode === 2 ? "uppercase" : "lowercase",
              scale: `${interpolate(enter, [0, 1], [0.84, 1])}`,
            }}
          >
            <span>{beat.hero}</span>
            {mode === 2 && (
              <svg
                width="40"
                height="46"
                viewBox="0 0 34 42"
                fill="none"
                style={{
                  position: "absolute",
                  right: -44,
                  bottom: -12,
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
        )}
      </div>
    </AbsoluteFill>
  );
};

const DirectorTopStatusPill: React.FC<{
  readonly label: string;
  readonly dotColor?: string;
  readonly rightTag?: string | null;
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
          border: "1.5px solid rgba(17, 24, 39, 0.08)",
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
            fontFamily: SANS_CLEAN,
            fontWeight: 700,
            fontSize: 25,
            letterSpacing: "-0.02em",
            color: "#111827",
          }}
        >
          {label}
        </span>
        {rightTag && (
          <span
            style={{
              fontFamily: SANS_CLEAN,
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

const DirectorBigStepNumber: React.FC<{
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
        top: 148,
        left: side === "left" ? 56 : undefined,
        right: side === "right" ? 56 : undefined,
        fontFamily: SANS_CLEAN,
        fontWeight: 800,
        fontSize: 210,
        lineHeight: 0.85,
        letterSpacing: "-0.06em",
        backgroundImage:
          "linear-gradient(180deg, #166534 0%, #16A34A 45%, #22C55E 100%)",
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
        scale: `${interpolate(pop, [0, 1], [0.55, 1])}`,
        opacity: interpolate(frame, [0, 6], [0, 0.24], {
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

const DirectorHeroTitle: React.FC<{
  readonly primary: string;
  readonly secondary?: string;
  readonly eyebrow?: string | null;
  readonly secondaryColor?: "green" | "red" | "blue" | "dark" | "accent" | null;
  readonly accentHex: string;
  readonly condensed?: boolean;
  readonly hasStepBadge?: boolean;
}> = ({
  primary,
  secondary,
  eyebrow,
  secondaryColor = "green",
  accentHex,
  condensed = false,
  hasStepBadge = false,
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
          : secondaryColor === "accent"
            ? `linear-gradient(180deg, ${accentHex} 0%, #111827 120%)`
            : "linear-gradient(180deg, #1F2937 0%, #111827 100%)";

  const primaryLen = primary.length;
  const primarySize = condensed
    ? primaryLen > 12
      ? 100
      : 128
    : primaryLen > 12
      ? 86
      : primaryLen > 9
        ? 104
        : 124;
  const secondarySize = secondary && secondary.length > 26 ? 50 : 60;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        padding: hasStepBadge ? "0 120px" : "0 56px",
        filter: `blur(${blurPx}px)`,
      }}
    >
      {eyebrow && (
        <div
          style={{
            fontFamily: SERIF_ITALIC,
            fontSize: 36,
            fontWeight: 600,
            color: "#6B7280",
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
          fontFamily: condensed ? CONDENSED_HERO : SANS_CLEAN,
          fontWeight: condensed ? 700 : 800,
          fontSize: primarySize,
          lineHeight: condensed ? 0.98 : 1.04,
          letterSpacing: condensed ? "0.12em" : "-0.045em",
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
            fontFamily: SANS_CLEAN,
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

const DirectorFloatingMicroCard: React.FC<{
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
  width = 435,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localFrame = Math.max(0, frame - delayFrames);

  if (frame < delayFrames) return null;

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
        border: "1.5px solid rgba(17, 24, 39, 0.08)",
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
          fontSize: 28,
          fontWeight: 800,
          fontFamily: SANS_CLEAN,
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <div
          style={{
            fontFamily: SANS_CLEAN,
            fontWeight: 800,
            fontSize: 27,
            letterSpacing: "-0.02em",
            color: "#111827",
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontFamily: SANS_CLEAN,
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

const DirectorBypassToggle: React.FC<{
  readonly offLabel: string;
  readonly onLabel: string;
  readonly switchFrame: number;
}> = ({ offLabel, onLabel, switchFrame }) => {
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
        border: "1.5px solid rgba(17, 24, 39, 0.08)",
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
          fontFamily: SANS_CLEAN,
          fontWeight: 700,
          fontSize: 25,
          color: !isOn ? "#FFFFFF" : "#6B7280",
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
          fontFamily: SANS_CLEAN,
          fontWeight: 700,
          fontSize: 25,
          color: isOn ? "#FFFFFF" : "#6B7280",
          zIndex: 2,
        }}
      >
        {onLabel}
      </div>
    </div>
  );
};

const DirectorSaveThisSticker: React.FC = () => {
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
        backgroundColor: "#E11D48",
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

const StudioDirectorBeat: React.FC<{
  readonly beat: BeatOverlay;
  readonly theme: ThemePalette;
  readonly fps: number;
}> = ({ beat, theme, fps }) => {
  const frame = useCurrentFrame();
  const flipFrame = beat.altHero ? Math.round((beat.altHeroDelaySec ?? 1.9) * fps) : -1;
  const isAltPhase = flipFrame > 0 && frame >= flipFrame;
  const activeHero = isAltPhase && beat.altHero ? beat.altHero : beat.hero;
  const activeLead = isAltPhase && beat.altLead ? beat.altLead : beat.lead;
  const aboveCards = (beat.microCards || []).filter((c) => c.position !== "below");
  const belowCards = (beat.microCards || []).filter((c) => c.position === "below");

  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 35 }}>
      <DirectorTopStatusPill
        label={beat.topPillLabel || beat.badge}
        dotColor={isAltPhase ? "#EF4444" : (beat.topPillDot || theme.accent || "#3B82F6")}
        rightTag={beat.topPillTag}
      />

      {beat.stepNumber && (
        <DirectorBigStepNumber
          num={beat.stepNumber}
          side={beat.stepSide || "right"}
        />
      )}

      <div
        key={isAltPhase ? "alt-hero" : "main-hero"}
        style={{
          position: "absolute",
          top: 205,
          left: 0,
          right: 0,
          zIndex: 25,
        }}
      >
        <DirectorHeroTitle
          primary={activeHero}
          secondary={activeLead}
          eyebrow={beat.eyebrow}
          secondaryColor={isAltPhase ? "red" : beat.secondaryColor}
          accentHex={theme.accent}
          condensed={Boolean(beat.condensedHero)}
          hasStepBadge={Boolean(beat.stepNumber)}
        />
      </div>

      {beat.saveSticker && beat.stageKind !== "browser-showcase" && frame >= 24 && (
        <div style={{ position: "absolute", top: 515, right: 78, zIndex: 38 }}>
          <DirectorSaveThisSticker />
        </div>
      )}

      {beat.togglePill && (
        <div
          style={{
            position: "absolute",
            top: 520,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            zIndex: 32,
          }}
        >
          <DirectorBypassToggle
            offLabel={beat.togglePill.offLabel}
            onLabel={beat.togglePill.onLabel}
            switchFrame={Math.round((beat.togglePill.switchDelaySec ?? 1.8) * fps)}
          />
        </div>
      )}

      {/* Micro-cards popping above speaker card (skipped on full-stage which renders a dedicated center showcase) */}
      {beat.stageKind !== "full-stage" && aboveCards.length === 1 && (
        <div style={{ position: "absolute", top: 530, left: 0, right: 0, display: "flex", justifyContent: "center", zIndex: 33 }}>
          <DirectorFloatingMicroCard
            title={aboveCards[0].title}
            subtitle={aboveCards[0].subtitle}
            icon={aboveCards[0].icon}
            tone={aboveCards[0].tone}
            rotateDeg={aboveCards[0].rotateDeg ?? -2}
            delayFrames={aboveCards[0].delayFrames ?? 18}
            width={aboveCards[0].width ?? 490}
          />
        </div>
      )}

      {beat.stageKind !== "full-stage" && aboveCards.length >= 2 && (
        <>
          <div style={{ position: "absolute", top: 505, left: 66, zIndex: 32 }}>
            <DirectorFloatingMicroCard
              title={aboveCards[0].title}
              subtitle={aboveCards[0].subtitle}
              icon={aboveCards[0].icon}
              tone={aboveCards[0].tone}
              rotateDeg={aboveCards[0].rotateDeg ?? -3.5}
              delayFrames={aboveCards[0].delayFrames ?? 16}
              width={aboveCards[0].width ?? 440}
            />
          </div>
          <div style={{ position: "absolute", top: 560, right: 62, zIndex: 33 }}>
            <DirectorFloatingMicroCard
              title={aboveCards[1].title}
              subtitle={aboveCards[1].subtitle}
              icon={aboveCards[1].icon}
              tone={aboveCards[1].tone}
              rotateDeg={aboveCards[1].rotateDeg ?? 3.5}
              delayFrames={aboveCards[1].delayFrames ?? 48}
              width={aboveCards[1].width ?? 440}
            />
          </div>
        </>
      )}

      {/* Full-Stage Center Editorial Showcase when speaker cutout is hidden (prevents empty white void) */}
      {beat.stageKind === "full-stage" && beat.kind !== "chart-card" && (
        <div
          style={{
            position: "absolute",
            top: 565,
            left: 72,
            right: 72,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 28,
            zIndex: 30,
          }}
        >
          {beat.imageSrc ? (
            <div
              style={{
                width: 860,
                backgroundColor: "#FFFFFF",
                borderRadius: 34,
                padding: 20,
                border: `2.5px solid ${theme.accent || "#22C55E"}`,
                boxShadow: "0 30px 72px rgba(15, 23, 42, 0.16)",
                scale: `${interpolate(spring({ frame, fps, config: { damping: 14, stiffness: 185 } }), [0, 1], [0.88, 1])}`,
              }}
            >
              <div style={{ width: "100%", height: 560, borderRadius: 24, overflow: "hidden" }}>
                <Img
                  src={resolveMediaSrc(beat.imageSrc)}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              </div>
            </div>
          ) : beat.checklistItems && beat.checklistItems.length >= 2 ? (
            <div
              style={{
                width: 860,
                backgroundColor: "#FFFFFF",
                borderRadius: 34,
                padding: "34px 38px",
                border: "1.5px solid rgba(17, 24, 39, 0.10)",
                boxShadow: "0 28px 66px rgba(15, 23, 42, 0.14)",
                display: "flex",
                flexDirection: "column",
                gap: 20,
              }}
            >
              {beat.checklistItems.slice(0, 4).map((item, idx) => {
                const lf = Math.max(0, frame - idx * 14);
                const rowPop = spring({ frame: lf, fps, config: { damping: 15, stiffness: 190 } });
                return (
                  <div
                    key={`${idx}-${item}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 20,
                      padding: "18px 22px",
                      borderRadius: 22,
                      backgroundColor: idx === 0 ? "rgba(34, 197, 94, 0.08)" : "#F8FAFC",
                      border: `1.5px solid ${idx === 0 ? "rgba(34, 197, 94, 0.25)" : "#E2E8F0"}`,
                      scale: `${interpolate(rowPop, [0, 1], [0.9, 1])}`,
                      opacity: interpolate(lf, [0, 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
                    }}
                  >
                    <div
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 16,
                        backgroundColor: theme.accent || "#22C55E",
                        color: "#FFFFFF",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 26,
                        fontWeight: 800,
                        flexShrink: 0,
                      }}
                    >
                      ✓
                    </div>
                    <div style={{ fontFamily: SANS_CLEAN, fontWeight: 700, fontSize: 32, color: "#111827" }}>
                      {item}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            (beat.microCards && beat.microCards.length > 0
              ? beat.microCards.slice(0, 2)
              : [
                  {
                    title: beat.hero,
                    subtitle: beat.lead || "Key Insight",
                    icon: "→",
                    tone: "blue" as const,
                    rotateDeg: -1.8,
                    delayFrames: 8,
                  },
                ]
            ).map((mc, ci) => {
            const delay = mc.delayFrames ?? ci * 14 + 6;
            const lf = Math.max(0, frame - delay);
            const cardPop = spring({
              frame: lf,
              fps,
              config: { damping: 14, stiffness: 185 },
            });
            const cardToneColor =
              mc.tone === "green"
                ? "#15803D"
                : mc.tone === "red"
                  ? "#DC2626"
                  : "#1D4ED8";
            const cardToneBg =
              mc.tone === "green"
                ? "rgba(34, 197, 94, 0.14)"
                : mc.tone === "red"
                  ? "rgba(239, 68, 68, 0.14)"
                  : "rgba(37, 99, 235, 0.14)";
            const isDarkHighlight = ci === 1;
            return (
              <div
                key={`${mc.title}-${ci}`}
                style={{
                  width: 860,
                  backgroundColor: isDarkHighlight ? "#141416" : "#FFFFFF",
                  color: isDarkHighlight ? "#FFFFFF" : "#111827",
                  borderRadius: 34,
                  padding: "36px 40px",
                  border: `2px solid ${isDarkHighlight ? theme.accent || "#22C55E" : "rgba(17, 24, 39, 0.10)"}`,
                  boxShadow: "0 28px 64px rgba(15, 23, 42, 0.14)",
                  display: "flex",
                  alignItems: "center",
                  gap: 26,
                  rotate: `${mc.rotateDeg ?? (ci === 0 ? -1.5 : 1.5)}deg`,
                  scale: `${interpolate(cardPop, [0, 1], [0.84, 1])}`,
                  translate: `0px ${interpolate(cardPop, [0, 1], [38, 0])}px`,
                  opacity: interpolate(lf, [0, 6], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                }}
              >
                <div
                  style={{
                    width: 84,
                    height: 84,
                    borderRadius: 24,
                    backgroundColor: isDarkHighlight ? theme.accent || "#22C55E" : cardToneBg,
                    color: isDarkHighlight ? "#FFFFFF" : cardToneColor,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 38,
                    fontWeight: 800,
                    fontFamily: SANS_CLEAN,
                    flexShrink: 0,
                  }}
                >
                  {mc.icon || "•"}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
                  <div
                    style={{
                      fontFamily: MONO_TAG,
                      fontSize: 18,
                      fontWeight: 700,
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      color: isDarkHighlight ? theme.accent || "#22C55E" : cardToneColor,
                    }}
                  >
                    {ci === 0 ? (beat.topPillLabel || "Key Focus") : "Result"}
                  </div>
                  <div
                    style={{
                      fontFamily: SANS_CLEAN,
                      fontWeight: 800,
                      fontSize: 40,
                      lineHeight: 1.12,
                      letterSpacing: "-0.025em",
                    }}
                  >
                    {mc.title}
                  </div>
                  {mc.subtitle && (
                    <div
                      style={{
                        fontFamily: SANS_CLEAN,
                        fontWeight: 600,
                        fontSize: 27,
                        lineHeight: 1.25,
                        color: isDarkHighlight ? "rgba(255,255,255,0.78)" : "#4B5563",
                      }}
                    >
                      {mc.subtitle}
                    </div>
                  )}
                </div>
              </div>
            );
          })
          )}
        </div>
      )}

      {/* Below-stage cards (under BrowserShowcase or bottom finale row) */}
      {beat.stageKind !== "full-stage" && (belowCards.length > 0 || (beat.saveSticker && beat.stageKind === "browser-showcase")) && (
        <div
          style={{
            position: "absolute",
            top: 1225,
            left: 66,
            right: 66,
            display: "flex",
            justifyContent:
              (beat.saveSticker && beat.stageKind === "browser-showcase") || belowCards.length >= 2
                ? "space-between"
                : "flex-start",
            alignItems: "center",
            gap: 18,
            zIndex: 36,
          }}
        >
          {beat.saveSticker && beat.stageKind === "browser-showcase" && frame >= 24 && (
            <DirectorSaveThisSticker />
          )}
          {belowCards.slice(0, 2).map((c, idx) => (
            <DirectorFloatingMicroCard
              key={`${c.title}-${idx}`}
              title={c.title}
              subtitle={c.subtitle}
              icon={c.icon}
              tone={c.tone}
              rotateDeg={c.rotateDeg ?? (idx === 0 ? -1.5 : 1.5)}
              delayFrames={c.delayFrames ?? (idx === 0 ? 16 : 56)}
              width={
                c.width ??
                (beat.saveSticker ? 620 : belowCards.length >= 2 ? 450 : 520)
              }
            />
          ))}
        </div>
      )}

      {/* Optional Animated Bar Chart / Image Card in Studio Director when stageKind is full-stage */}
      {beat.stageKind === "full-stage" && beat.kind === "chart-card" && (
        <div
          style={{
            position: "absolute",
            top: 560,
            left: 100,
            right: 100,
            backgroundColor: "#FFFFFF",
            borderRadius: 32,
            padding: 36,
            border: "1.5px solid #E5E7EB",
            boxShadow: "0 30px 70px rgba(15, 23, 42, 0.12)",
            display: "flex",
            flexDirection: "column",
            gap: 20,
            zIndex: 28,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontFamily: SANS_CLEAN, fontWeight: 800, fontSize: 30, color: "#111827" }}>
              {beat.lead || beat.hero}
            </span>
            {beat.metricValue && (
              <span
                style={{
                  fontFamily: MONO_TAG,
                  fontWeight: 800,
                  fontSize: 26,
                  color: "#15803D",
                  backgroundColor: "rgba(34,197,94,0.14)",
                  padding: "6px 18px",
                  borderRadius: 999,
                }}
              >
                {beat.metricValue}
              </span>
            )}
          </div>
          <div style={{ height: 340, display: "flex", alignItems: "flex-end", gap: 20 }}>
            {(beat.chartBars && beat.chartBars.length > 0
              ? beat.chartBars
              : [26, 44, 62, 82, 98]
            ).map((val, i) => {
              const grow = interpolate(frame - i * 4, [0, 18], [0.1, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.out(Easing.cubic),
              });
              const isLast = i === (beat.chartBars?.length ?? 5) - 1;
              return (
                <div
                  key={`${i}-${val}`}
                  style={{
                    flex: 1,
                    height: `${Math.max(12, Math.min(100, val)) * grow}%`,
                    borderRadius: 16,
                    background: isLast
                      ? "linear-gradient(180deg, #22C55E 0%, #15803D 100%)"
                      : "#CBD5E1",
                  }}
                />
              );
            })}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const DynamicBeatStage: React.FC<{
  readonly beat: BeatOverlay;
  readonly beatIndex?: number;
  readonly theme: ThemePalette;
  readonly isOverDarkVideo: boolean;
  readonly archetype?: string;
}> = ({ beat, beatIndex = 0, theme, isOverDarkVideo, archetype = "layercut" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 195 },
  });

  if (archetype === "layercut-halftone") {
    if (beat.stageKind === "full-stage" || beat.layout === "full-stage") {
      return (
        <div
          style={{
            position: "absolute",
            top: 190,
            left: 56,
            right: 56,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 24,
            zIndex: 38,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              backgroundColor: "#FFFFFF",
              border: "1.5px solid #E5E7EB",
              padding: "10px 24px",
              borderRadius: 999,
              fontFamily: MONO_TAG,
              fontWeight: 700,
              fontSize: 20,
              color: "#141416",
              boxShadow: "0 12px 28px rgba(0,0,0,0.08)",
              scale: `${interpolate(enter, [0, 1], [0.88, 1])}`,
            }}
          >
            <span style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: theme.accent }} />
            <span>{beat.topPillLabel || beat.badge}</span>
          </div>

          <div style={{ textAlign: "center" }}>
            {beat.lead && (
              <div style={{ fontFamily: SANS_CLEAN, fontWeight: 700, fontSize: 44, color: "#141416", lineHeight: 1.15 }}>
                {beat.lead}
              </div>
            )}
            <div
              style={{
                fontFamily: IMPACT_DISPLAY,
                fontSize: 92,
                color: theme.accent,
                lineHeight: 0.98,
                textTransform: "uppercase",
                marginTop: 6,
                scale: `${interpolate(enter, [0, 1], [0.86, 1])}`,
              }}
            >
              {beat.hero}
            </div>
          </div>

          {beat.microCards && beat.microCards.length >= 2 ? (
            <div style={{ display: "flex", gap: 22, width: "100%", justifyContent: "center", marginTop: 18 }}>
              {beat.microCards.slice(0, 2).map((mc, ci) => (
                <div
                  key={ci}
                  style={{
                    flex: 1,
                    maxWidth: 440,
                    backgroundColor: ci === 1 ? "#141416" : "#FFFFFF",
                    color: ci === 1 ? "#FFFFFF" : "#141416",
                    borderRadius: 28,
                    padding: "32px 28px",
                    border: `2.5px solid ${ci === 1 ? theme.accent : "#E5E7EB"}`,
                    boxShadow: "0 28px 60px rgba(0,0,0,0.16)",
                    rotate: `${ci === 0 ? -2.2 : 2.2}deg`,
                    scale: `${interpolate(enter, [0, 1], [0.88, 1])}`,
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 16,
                      backgroundColor: ci === 1 ? theme.accent : "rgba(231,27,44,0.12)",
                      color: ci === 1 ? "#FFFFFF" : theme.accent,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 28,
                      fontWeight: 800,
                      fontFamily: SANS_CLEAN,
                    }}
                  >
                    {mc.icon}
                  </div>
                  <div style={{ fontFamily: SANS_CLEAN, fontWeight: 800, fontSize: 34, lineHeight: 1.12 }}>
                    {mc.title}
                  </div>
                  <div
                    style={{
                      fontFamily: SANS_CLEAN,
                      fontWeight: 600,
                      fontSize: 24,
                      color: ci === 1 ? "rgba(255,255,255,0.78)" : "#555866",
                    }}
                  >
                    {mc.subtitle}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{
                width: "100%",
                maxWidth: 840,
                backgroundColor: "#FFFFFF",
                borderRadius: 30,
                padding: "34px 36px",
                border: `2px solid ${theme.accent}`,
                boxShadow: "0 28px 65px rgba(0,0,0,0.14)",
                marginTop: 14,
                display: "flex",
                flexDirection: "column",
                gap: 16,
                scale: `${interpolate(enter, [0, 1], [0.9, 1])}`,
              }}
            >
              <div style={{ fontFamily: SANS_CLEAN, fontWeight: 800, fontSize: 34, color: "#141416" }}>
                {beat.microCards?.[0]?.title || beat.lead || beat.hero}
              </div>
              <div style={{ fontFamily: SANS_CLEAN, fontWeight: 600, fontSize: 26, color: "#555866" }}>
                {beat.microCards?.[0]?.subtitle || beat.sub || beat.badge}
              </div>
            </div>
          )}
        </div>
      );
    }

    return (
      <LayercutHalftoneBeat
        beat={beat}
        beatIndex={beatIndex}
        theme={theme}
        enter={enter}
        frame={frame}
      />
    );
  }

  if (
    archetype === "studio-director" ||
    beat.kind.startsWith("studio-") ||
    Boolean(beat.microCards?.length || beat.togglePill || beat.stepNumber)
  ) {
    return <StudioDirectorBeat beat={beat} theme={theme} fps={fps} />;
  }

  const accentTextOnPill = isLightHex(theme.accent) ? "#141416" : "#FFFFFF";
  const heroHasLightFill = isLightHex(theme.accent);
  const leadColor = isOverDarkVideo ? "#FFFFFF" : theme.ink;
  const subColor = isOverDarkVideo ? "rgba(255,255,255,0.82)" : theme.inkMuted;

  if (archetype === "studio-card-explainer" && beat.layout === "full-stage") {
    const ringProgress = interpolate(frame, [4, 28], [0, 0.78], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    });

    return (
      <div
        style={{
          position: "absolute",
          top: 205,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          paddingLeft: 64,
          paddingRight: 64,
          gap: 18,
          zIndex: 35,
          pointerEvents: "none",
        }}
      >
        {/* Top Step Label & Pill (matches AQO7Ma style ref) */}
        <div
          style={{
            fontFamily: SANS_CLEAN,
            fontWeight: 600,
            fontSize: 22,
            color: theme.inkMuted,
          }}
        >
          {beat.badge}
        </div>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            backgroundColor: "#FFFFFF",
            color: "#141416",
            padding: "12px 28px",
            borderRadius: 999,
            border: "1.5px solid #E5E7EB",
            boxShadow: "0 12px 28px rgba(15, 23, 42, 0.08)",
            fontFamily: SANS_CLEAN,
            fontWeight: 800,
            fontSize: 30,
            scale: `${interpolate(enter, [0, 1], [0.88, 1])}`,
          }}
        >
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: 99,
              backgroundColor: theme.accent,
            }}
          />
          <span>{beat.lead || beat.hero}</span>
        </div>

        {/* Center Elevated White Explainer UI Card */}
        <div
          style={{
            width: 880,
            backgroundColor: "#FFFFFF",
            borderRadius: 32,
            padding: 36,
            border: "2px solid #E5E7EB",
            boxShadow: "0 30px 70px rgba(15, 23, 42, 0.11)",
            display: "flex",
            flexDirection: "column",
            gap: 26,
            scale: `${interpolate(enter, [0, 1], [0.9, 1])}`,
            translate: `0px ${interpolate(enter, [0, 1], [28, 0])}px`,
          }}
        >
          {/* Card Mock Toolbar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "1.5px solid #F1F5F9",
              paddingBottom: 18,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  backgroundColor: theme.accent,
                  opacity: 0.16,
                }}
              />
              <span
                style={{
                  fontFamily: SANS_CLEAN,
                  fontWeight: 700,
                  fontSize: 26,
                  color: "#141416",
                }}
              >
                {beat.hero}
              </span>
            </div>
            <span
              style={{
                fontFamily: MONO_TAG,
                fontWeight: 700,
                fontSize: 18,
                color: theme.accent,
                backgroundColor: "rgba(0,0,0,0.04)",
                padding: "6px 14px",
                borderRadius: 999,
              }}
            >
              {beat.metricValue || beat.badge}
            </span>
          </div>

          {/* Card Center Visual Payload */}
          {beat.kind === "image-card" && beat.imageSrc ? (
            <div
              style={{
                width: "100%",
                height: 540,
                borderRadius: 22,
                overflow: "hidden",
                border: "1.5px solid #E5E7EB",
              }}
            >
              <Img
                src={resolveMediaSrc(beat.imageSrc)}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </div>
          ) : beat.kind === "chart-card" ? (
            <div
              style={{
                height: 380,
                display: "flex",
                alignItems: "flex-end",
                gap: 22,
                padding: "24px 18px",
                backgroundColor: "#F8FAFC",
                borderRadius: 22,
                border: "1.5px solid #E2E8F0",
              }}
            >
              {(beat.chartBars && beat.chartBars.length > 0
                ? beat.chartBars
                : [30, 48, 66, 82, 96]
              ).map((val, i) => {
                const grow = interpolate(frame - i * 4, [0, 18], [0.1, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: Easing.out(Easing.cubic),
                });
                const isLast = i === (beat.chartBars?.length ?? 5) - 1;
                return (
                  <div
                    key={`${i}-${val}`}
                    style={{
                      flex: 1,
                      height: `${Math.max(12, Math.min(100, val)) * grow}%`,
                      borderRadius: 14,
                      backgroundColor: isLast ? theme.accent : "#CBD5E1",
                    }}
                  />
                );
              })}
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 22,
                padding: "24px 16px",
              }}
            >
              <svg width="210" height="210" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r="48"
                  fill="none"
                  stroke="#E5E7EB"
                  strokeWidth="12"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="48"
                  fill="none"
                  stroke={theme.accent}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={`${Math.round(301 * ringProgress)} 302`}
                  transform="rotate(-90 60 60)"
                />
              </svg>
              <div
                style={{
                  fontFamily: SANS_CLEAN,
                  fontWeight: 800,
                  fontSize: 44,
                  color: "#141416",
                  textAlign: "center",
                  lineHeight: 1.15,
                }}
              >
                {beat.hero}
              </div>
            </div>
          )}

          {/* Bottom Green-Bordered Highlight Action Row */}
          <div
            style={{
              border: `2px solid ${theme.accent}`,
              backgroundColor: "rgba(0,0,0,0.02)",
              borderRadius: 18,
              padding: "16px 24px",
              fontFamily: SANS_CLEAN,
              fontWeight: 700,
              fontSize: 24,
              color: theme.accent,
              textAlign: "center",
            }}
          >
            {beat.sub || beat.lead}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        position: "absolute",
        top: 205,
        left: 0,
        right: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        paddingLeft: 56,
        paddingRight: 56,
        gap: 14,
        zIndex: 35,
        pointerEvents: "none",
      }}
    >
      {/* Top Pill Badge */}
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          backgroundColor: theme.accent,
          color: accentTextOnPill,
          border: heroHasLightFill ? "2.5px solid #141416" : "none",
          padding: "6px 18px",
          borderRadius: 999,
          fontFamily: MONO_TAG,
          fontWeight: 700,
          fontSize: 18,
          letterSpacing: "0.09em",
          boxShadow: "0 10px 24px rgba(0, 0, 0, 0.16)",
          scale: `${interpolate(enter, [0, 1], [0.84, 1])}`,
        }}
      >
        {beat.badge}
      </div>

      {/* Lead + Impact Hero Lockup */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 4,
        }}
      >
        {beat.lead && (
          <div
            style={{
              fontFamily: SANS_CLEAN,
              fontWeight: 800,
              fontSize: 40,
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              color: leadColor,
              translate: `0px ${interpolate(enter, [0, 1], [16, 0])}px`,
              textShadow: isOverDarkVideo
                ? "0 4px 16px rgba(0,0,0,0.45)"
                : "none",
            }}
          >
            {beat.lead}
          </div>
        )}

        <div
          style={{
            fontFamily: IMPACT_DISPLAY,
            fontWeight: 900,
            fontSize: beat.hero.length > 14 ? 82 : 96,
            lineHeight: 0.96,
            letterSpacing: "0.015em",
            color: theme.accent,
            WebkitTextStroke: "3.5px #141416",
            paintOrder: "stroke fill",
            textTransform: "uppercase",
            scale: `${interpolate(enter, [0, 1], [0.8, 1])}`,
            textShadow:
              "0 5px 0 rgba(20,20,22,0.82), 0 12px 26px rgba(0,0,0,0.24)",
          }}
        >
          {beat.hero}
        </div>

        {beat.sub && (
          <div
            style={{
              fontFamily: SERIF_ITALIC,
              fontWeight: 600,
              fontSize: 30,
              lineHeight: 1.24,
              color: subColor,
              marginTop: 4,
              opacity: interpolate(frame, [4, 14], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            {beat.sub}
          </div>
        )}
      </div>

      {/* Specialized Visual Card Payload */}
      {beat.kind === "glass-plate" && (
        <div
          style={{
            marginTop: beat.layout === "full-stage" ? 44 : 8,
            width: beat.layout === "full-stage" ? 760 : 700,
            backgroundColor: theme.surface,
            backdropFilter: "blur(14px)",
            borderRadius: 24,
            padding: "22px 28px",
            border: `2px solid ${theme.accent}`,
            boxShadow: "0 22px 50px rgba(0,0,0,0.24)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 20,
            scale: `${interpolate(enter, [0, 1], [0.88, 1])}`,
          }}
        >
          <div style={{ textAlign: "left" }}>
            <div
              style={{
                fontFamily: MONO_TAG,
                fontWeight: 700,
                fontSize: 16,
                color: theme.accent,
                letterSpacing: "0.08em",
              }}
            >
              {beat.badge}
            </div>
            <div
              style={{
                fontFamily: SANS_CLEAN,
                fontWeight: 800,
                fontSize: 30,
                color: "#FFFFFF",
                marginTop: 4,
              }}
            >
              {beat.lead || beat.hero}
            </div>
          </div>
          {beat.metricValue && (
            <div
              style={{
                backgroundColor: theme.accent,
                color: accentTextOnPill,
                fontFamily: IMPACT_DISPLAY,
                fontSize: 44,
                padding: "8px 20px",
                borderRadius: 16,
                flexShrink: 0,
              }}
            >
              {beat.metricValue}
            </div>
          )}
        </div>
      )}

      {beat.kind === "chart-card" && (
        <div
          style={{
            marginTop: beat.layout === "full-stage" ? 38 : 8,
            width: beat.layout === "full-stage" ? 780 : 680,
            backgroundColor: theme.surface,
            backdropFilter: "blur(14px)",
            borderRadius: 24,
            padding: "20px 26px",
            border: "2px solid rgba(255,255,255,0.16)",
            boxShadow: "0 24px 55px rgba(0,0,0,0.24)",
            display: "flex",
            flexDirection: "column",
            gap: 14,
            scale: `${interpolate(enter, [0, 1], [0.88, 1])}`,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span
              style={{
                fontFamily: SANS_CLEAN,
                fontWeight: 700,
                fontSize: 24,
                color: "#FFFFFF",
              }}
            >
              {beat.lead || "Growth Signal"}
            </span>
            <span
              style={{
                fontFamily: MONO_TAG,
                fontWeight: 700,
                fontSize: 22,
                color: theme.accent,
              }}
            >
              {beat.metricValue || "+140%"}
            </span>
          </div>

          <div
            style={{
              height: beat.layout === "full-stage" ? 260 : 120,
              display: "flex",
              alignItems: "flex-end",
              gap: 16,
              paddingTop: 10,
            }}
          >
            {(beat.chartBars && beat.chartBars.length > 0
              ? beat.chartBars
              : [32, 48, 66, 84, 98]
            ).map((val, i) => {
              const barGrow = interpolate(frame - i * 4, [0, 18], [0.1, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.out(Easing.cubic),
              });
              const clamped = Math.max(12, Math.min(100, val));
              const isLast =
                i === ((beat.chartBars?.length ?? 5) - 1);
              return (
                <div
                  key={`${i}-${val}`}
                  style={{
                    flex: 1,
                    height: `${clamped * barGrow}%`,
                    borderRadius: 12,
                    backgroundColor: isLast
                      ? theme.accent
                      : "rgba(255,255,255,0.22)",
                  }}
                />
              );
            })}
          </div>
        </div>
      )}

      {beat.kind === "image-card" && beat.imageSrc && (
        <div
          style={{
            marginTop: 28,
            width: beat.layout === "full-stage" ? 700 : 520,
            backgroundColor: "#FFFFFF",
            borderRadius: 26,
            padding: 14,
            border: `3px solid ${theme.accent}`,
            boxShadow: "0 26px 60px rgba(0,0,0,0.22)",
            rotate: "-2deg",
            scale: `${interpolate(enter, [0, 1], [0.82, 1])}`,
          }}
        >
          <div
            style={{
              width: "100%",
              height: beat.layout === "full-stage" ? 620 : 380,
              borderRadius: 18,
              overflow: "hidden",
              backgroundColor: "#F3F4F6",
            }}
          >
            <Img
              src={resolveMediaSrc(beat.imageSrc)}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>
          {beat.sub && (
            <div
              style={{
                fontFamily: SANS_CLEAN,
                fontWeight: 800,
                fontSize: 22,
                color: "#141416",
                paddingTop: 10,
                paddingBottom: 2,
              }}
            >
              {beat.sub}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 5. Kinetic Phrase Captions (italic accent keyword highlighting)
// ---------------------------------------------------------------------------
export const DynamicCaptionBar: React.FC<{
  readonly caption?: CaptionPhrase;
  readonly theme: ThemePalette;
  readonly fontSize: number;
  readonly bottomPx: number;
  readonly captionStyle?:
    | "floating-mixed"
    | "kinetic-word-pop"
    | "light-pill"
    | "dark-pill";
  readonly captionPlacement?: "above-head" | "bottom";
  readonly captionTheme?: "dark-pill" | "light-pill" | "floating";
  readonly overDarkVideo?: boolean;
  readonly headTopRatio?: number;
}> = ({
  caption,
  theme,
  fontSize,
  bottomPx,
  captionStyle = "floating-mixed",
  captionPlacement = "bottom",
  captionTheme = "floating",
  overDarkVideo = false,
  headTopRatio = 0.34,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!caption || !caption.text.trim()) return null;

  const words = caption.text.split(/\s+/);
  const hlTokens = (caption.highlightWord ?? "")
    .split(/\s+/)
    .map((t) => t.replace(/[^\p{L}\p{N}\p{M}]/gu, "").toLowerCase())
    .filter((t) => t.length >= 2);
  const effectiveStyle =
    captionTheme === "light-pill"
      ? "light-pill"
      : captionTheme === "dark-pill" && captionStyle === "dark-pill"
        ? "dark-pill"
        : captionStyle;

  const pop = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 220 },
  });

  // Unboxed Reference-Matched Captions ("floating-mixed" like AQOOYA, "kinetic-word-pop" like Video-18341)
  if (effectiveStyle === "floating-mixed" || effectiveStyle === "kinetic-word-pop") {
    const canSitAboveHead = captionPlacement === "above-head" && headTopRatio >= 0.45;
    const baseColor =
      !canSitAboveHead || overDarkVideo || theme.isDark || effectiveStyle === "kinetic-word-pop"
        ? "#FFFFFF"
        : "#141416";
    const strokeShadow =
      baseColor === "#FFFFFF"
        ? "0 4px 18px rgba(0,0,0,0.82), 0 2px 6px rgba(0,0,0,0.92)"
        : "0 2px 14px rgba(255,255,255,0.96), 0 4px 16px rgba(255,255,255,0.85)";

    return (
      <div
        style={{
          position: "absolute",
          ...(canSitAboveHead
            ? { top: 650 }
            : { bottom: Math.max(205, bottomPx) }),
          left: 56,
          right: 56,
          display: "flex",
          justifyContent: "center",
          pointerEvents: "none",
          zIndex: 82,
          scale: `${interpolate(pop, [0, 1], [0.86, 1])}`,
        }}
      >
        <div
          style={{
            fontFamily: SANS_CLEAN,
            fontWeight: 700,
            fontSize: Math.max(42, fontSize),
            lineHeight: 1.18,
            letterSpacing: "-0.02em",
            color: baseColor,
            textAlign: "center",
            maxWidth: 920,
            textShadow: strokeShadow,
          }}
        >
          {words.map((w, idx) => {
            const stripped = w.replace(/[^\p{L}\p{N}\p{M}]/gu, "").toLowerCase();
            const isMatch = hlTokens.length > 0 && hlTokens.includes(stripped);
            return (
              <React.Fragment key={`${idx}-${w}`}>
                {idx > 0 ? " " : ""}
                <span
                  style={
                    isMatch
                      ? effectiveStyle === "kinetic-word-pop"
                        ? {
                            fontFamily: IMPACT_DISPLAY,
                            fontSize: Math.round(Math.max(46, fontSize) * 1.32),
                            color: theme.accent,
                            WebkitTextStroke: "3px #141416",
                            paintOrder: "stroke fill",
                            letterSpacing: "0.02em",
                            textShadow: "0 5px 0 rgba(20,20,22,0.85)",
                          }
                        : {
                            fontFamily: SERIF_ITALIC,
                            fontWeight: 700,
                            fontSize: Math.round(Math.max(46, fontSize) * 1.24),
                            color: theme.accent,
                            textShadow: "0 6px 20px rgba(0,0,0,0.22)",
                          }
                      : undefined
                  }
                >
                  {w}
                </span>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    );
  }

  const isLightPill = effectiveStyle === "light-pill";

  return (
    <div
      style={{
        position: "absolute",
        bottom: bottomPx,
        left: 56,
        right: 56,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        zIndex: 80,
      }}
    >
      <div
        style={{
          backgroundColor: isLightPill
            ? "rgba(255, 255, 255, 0.96)"
            : "rgba(14, 15, 20, 0.88)",
          color: isLightPill ? "#111827" : "#FFFFFF",
          fontFamily: SANS_CLEAN,
          fontWeight: 700,
          fontSize,
          lineHeight: 1.28,
          letterSpacing: "-0.02em",
          padding: isLightPill ? "16px 32px" : "16px 28px",
          borderRadius: isLightPill ? 24 : 18,
          border: isLightPill
            ? "1.5px solid rgba(17, 24, 39, 0.08)"
            : "none",
          borderLeft: isLightPill ? "1.5px solid rgba(17, 24, 39, 0.08)" : `8px solid ${theme.accent}`,
          boxShadow: isLightPill
            ? "0 18px 46px rgba(15, 23, 42, 0.14)"
            : "0 14px 36px rgba(0, 0, 0, 0.28)",
          textAlign: "center",
          maxWidth: 920,
          opacity: interpolate(frame, [0, 3], [0.88, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        {words.map((w, idx) => {
          const stripped = w.replace(/[^\p{L}\p{N}\p{M}]/gu, "").toLowerCase();
          const isMatch = hlTokens.length > 0 && hlTokens.includes(stripped);
          return (
            <React.Fragment key={`${idx}-${w}`}>
              {idx > 0 ? " " : ""}
              <span
                style={
                  isMatch
                    ? isLightPill
                      ? {
                          color: isLightHex(theme.accent) ? "#16A34A" : theme.accent,
                          fontWeight: 800,
                        }
                      : {
                          fontFamily: SERIF_ITALIC,
                          fontWeight: 700,
                          fontSize: Math.round(fontSize * 1.14),
                          color: theme.accent,
                        }
                    : undefined
                }
              >
                {w}
              </span>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 6. Configurable Beat Transitions (whip-streak / halftone-dots / flash-cut)
// ---------------------------------------------------------------------------
export const DynamicTransitionWipe: React.FC<{
  readonly triggerFrames: ReadonlyArray<number>;
  readonly styleType: "whip-streak" | "halftone-dots" | "flash-cut" | "none";
  readonly theme: ThemePalette;
}> = ({ triggerFrames, styleType, theme }) => {
  const frame = useCurrentFrame();
  if (styleType === "none") return null;
  let active = 0;
  for (const t of triggerFrames) {
    if (t <= 0) continue;
    const d = frame - t;
    if (d >= -4 && d <= 4) {
      active = 1 - Math.abs(d) / 4.5;
      break;
    }
  }
  if (active <= 0.02) return null;

  if (styleType === "flash-cut") {
    return (
      <AbsoluteFill
        style={{
          zIndex: 90,
          pointerEvents: "none",
          backgroundColor: `rgba(255, 255, 255, ${active * 0.55})`,
        }}
      />
    );
  }

  if (styleType === "halftone-dots") {
    // Keep speaker face 100% unobstructed: subtle side halftone ribbons + brief white whip flash
    return (
      <AbsoluteFill style={{ zIndex: 90, pointerEvents: "none" }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: `rgba(255, 255, 255, ${active * 0.36})`,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 0,
            width: 96,
            opacity: active * 0.78,
            backgroundImage: `radial-gradient(circle, ${theme.accent} 4px, transparent 4.8px)`,
            backgroundSize: "16px 18px",
            WebkitMaskImage: "linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)",
            maskImage: "linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            right: 0,
            width: 96,
            opacity: active * 0.78,
            backgroundImage: `radial-gradient(circle, ${theme.accent} 4px, transparent 4.8px)`,
            backgroundSize: "16px 18px",
            WebkitMaskImage: "linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)",
            maskImage: "linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)",
          }}
        />
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill
      style={{
        zIndex: 90,
        pointerEvents: "none",
        opacity: active * 0.88,
        background: `linear-gradient(108deg, rgba(255,255,255,${active * 0.15}) 15%, rgba(75,75,255,${active * 0.25}) 50%, rgba(250,204,21,${active * 0.22}) 85%)`,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: -180,
          right: -180,
          top: "44%",
          height: 140,
          background: `linear-gradient(90deg, transparent 0%, ${theme.secondaryAccent} 36%, ${theme.accent} 68%, transparent 100%)`,
          filter: "blur(28px)",
          transform: "rotate(-6deg)",
          opacity: active * 0.85,
        }}
      />
    </AbsoluteFill>
  );
};
