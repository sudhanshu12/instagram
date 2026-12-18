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
  HERO_DISPLAY,
  HERO_ITALIC,
  MONO_TAG,
  SANS_CLEAN,
  SANS_ITALIC,
} from "./fonts";

export const REF_STYLE = {
  magenta: "#FF2A9D",
  magentaGlow: "rgba(255, 42, 157, 0.42)",
  yellow: "#FFE600",
  yellowGlow: "rgba(255, 230, 0, 0.38)",
  white: "#FFFFFF",
  glassBg: "rgba(16, 16, 22, 0.56)",
  glassLight: "rgba(255, 255, 255, 0.22)",
  glassBorder: "rgba(255, 255, 255, 0.28)",
  darkInk: "#111116",
} as const;

// ---------------------------------------------------------------------------
// 1. Full-Bleed Speaker Video Layer (Video-18341 camera punch & editorial grade)
// ---------------------------------------------------------------------------
export const FullBleedSpeaker: React.FC<{
  readonly trimBefore: number;
  readonly zoomFrom?: number;
  readonly zoomTo?: number;
  readonly originY?: string;
  readonly scrimStrength?: number;
}> = ({
  trimBefore,
  zoomFrom = 1.0,
  zoomTo = 1.06,
  originY = "36%",
  scrimStrength = 0.38,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const zoom = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [zoomFrom, zoomTo], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#0D0D10" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          scale: `${zoom}`,
          transformOrigin: `50% ${originY}`,
          filter: "contrast(1.06) saturate(1.10) brightness(1.02)",
        }}
      >
        <Video
          name="Speaker Footage (father.m4v)"
          src={staticFile("parenting-father/father.m4v")}
          trimBefore={trimBefore}
          muted
          objectFit="cover"
          style={{ width: "100%", height: "100%" }}
        />
      </div>

      {/* Subtle mid-chest readability scrim (keeps face bright & untouched) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `linear-gradient(to bottom,
            rgba(0,0,0,0.06) 0%,
            rgba(0,0,0,0.0) 32%,
            rgba(0,0,0,${scrimStrength * 0.55}) 48%,
            rgba(0,0,0,${scrimStrength}) 64%,
            rgba(0,0,0,${scrimStrength * 0.65}) 86%,
            rgba(0,0,0,0.28) 100%)`,
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 2. Whip-Pan Directional Motion Blur Transition (matches 4.44s & 27.76s)
// ---------------------------------------------------------------------------
export const WhipPanBlurOverlay: React.FC<{
  readonly triggerFrames: ReadonlyArray<number>;
}> = ({ triggerFrames }) => {
  const frame = useCurrentFrame();

  let intensity = 0;
  let signedOffset = 0;
  for (const t of triggerFrames) {
    const d = frame - t;
    if (d >= -3 && d <= 3) {
      intensity = 1 - Math.abs(d) / 3.4;
      signedOffset = d;
      break;
    }
  }

  if (intensity <= 0.02) return null;

  const shiftX = signedOffset * -45;
  const blurAmount = Math.round(intensity * 36);

  return (
    <AbsoluteFill
      style={{
        zIndex: 90,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {/* Horizontal directional smear backdrop */}
      <div
        style={{
          position: "absolute",
          inset: -60,
          opacity: intensity * 0.92,
          backdropFilter: `blur(${blurAmount}px) brightness(1.08) saturate(1.25)`,
          background: `linear-gradient(96deg,
            rgba(255, 42, 157, ${intensity * 0.24}) 10%,
            rgba(255, 255, 255, ${intensity * 0.30}) 50%,
            rgba(255, 230, 0, ${intensity * 0.28}) 88%)`,
          translate: `${shiftX}px 0px`,
        }}
      />

      {/* High-velocity color light-streak band */}
      <div
        style={{
          position: "absolute",
          left: -240,
          right: -240,
          top: "43%",
          height: 190,
          opacity: intensity,
          background:
            "linear-gradient(90deg, transparent 0%, rgba(255,42,157,0.75) 32%, rgba(255,230,0,0.85) 68%, transparent 100%)",
          filter: "blur(32px)",
          translate: `${shiftX * 1.4}px 0px`,
          rotate: "-4deg",
        }}
      />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 3. Stacked Mixed-Scale Hero Lockup (matches Video-18341 magenta/yellow/white)
// ---------------------------------------------------------------------------
export interface LockupWord {
  readonly text: string;
  readonly color?: "white" | "yellow" | "magenta";
  readonly size?: number;
  readonly italic?: boolean;
  readonly delay?: number;
}

export const KineticHeroLockup: React.FC<{
  readonly lines: ReadonlyArray<ReadonlyArray<LockupWord>>;
  readonly topPx?: number;
  readonly zIndex?: number;
}> = ({ lines, topPx = 1020, zIndex = 40 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div
      style={{
        position: "absolute",
        top: topPx,
        left: 48,
        right: 48,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        pointerEvents: "none",
        zIndex,
      }}
    >
      {lines.map((row, rIdx) => {
        const prevRow = rIdx > 0 ? lines[rIdx - 1] : null;
        const prevIsHero = prevRow
          ? prevRow.some((pw) => (pw.size ?? 54) >= 74)
          : false;
        const currIsHero = row.some((cw) => (cw.size ?? 54) >= 74);
        return (
        <div
          key={rIdx}
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            alignItems: "baseline",
            gap: 14,
            marginTop: rIdx === 0 ? 0 : prevIsHero && currIsHero ? -8 : 4,
          }}
        >
          {row.map((w, wIdx) => {
            const d = w.delay ?? rIdx * 4 + wIdx * 2;
            const lf = Math.max(0, frame - d);
            const pop = spring({
              frame: lf,
              fps,
              config: { damping: 14, stiffness: 230, mass: 0.7 },
            });

            const isHero = (w.size ?? 54) >= 78 || w.color === "yellow" || w.color === "magenta";
            const fontSize = w.size ?? (isHero ? 104 : 52);
            const fill =
              w.color === "yellow"
                ? REF_STYLE.yellow
                : w.color === "magenta"
                  ? REF_STYLE.magenta
                  : REF_STYLE.white;
            const fontFamily = w.italic
              ? isHero
                ? HERO_ITALIC
                : SANS_ITALIC
              : isHero
                ? HERO_DISPLAY
                : SANS_CLEAN;

            const textShadow =
              w.color === "yellow"
                ? `0 8px 26px rgba(0,0,0,0.62), 0 0 28px ${REF_STYLE.yellowGlow}`
                : w.color === "magenta"
                  ? `0 8px 26px rgba(0,0,0,0.62), 0 0 28px ${REF_STYLE.magentaGlow}`
                  : "0 6px 20px rgba(0,0,0,0.72), 0 2px 6px rgba(0,0,0,0.55)";

            return (
              <span
                key={wIdx}
                style={{
                  display: "inline-block",
                  fontFamily,
                  fontWeight: isHero ? 900 : w.italic ? 600 : 800,
                  fontSize,
                  lineHeight: isHero ? 0.94 : 1.08,
                  letterSpacing: isHero ? "-0.035em" : "-0.02em",
                  color: fill,
                  textShadow,
                  scale: `${interpolate(pop, [0, 1], [0.74, 1])}`,
                  translate: `0px ${interpolate(pop, [0, 1], [18, 0])}px`,
                  opacity: interpolate(lf, [0, 4], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                }}
              >
                {w.text}
              </span>
            );
          })}
        </div>
        );
      })}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 4. Clean Center Word-Flow Caption (matches Video-18341 "waiting" / "retargeting")
// ---------------------------------------------------------------------------
export interface WordTiming {
  readonly text: string;
  readonly startSec: number;
  readonly endSec: number;
  readonly accent?: "yellow" | "magenta";
  readonly italic?: boolean;
}

export const CenterKineticCaption: React.FC<{
  readonly words: ReadonlyArray<WordTiming>;
  readonly topPx?: number;
  readonly fontSize?: number;
  readonly italicDefault?: boolean;
}> = ({ words, topPx = 1150, fontSize = 60, italicDefault = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  // Group into short 1-3 word visual beats based on natural flow
  const activeIdx = words.findIndex(
    (w) => currentSec >= w.startSec && currentSec < w.endSec + 0.14
  );

  if (activeIdx === -1) return null;

  // Show a rolling window of up to 3 words around the active word
  const chunkStart = Math.floor(activeIdx / 3) * 3;
  const chunk = words.slice(chunkStart, chunkStart + 3);
  const chunkTriggerFrame = Math.round(words[chunkStart].startSec * fps);
  const localFrame = Math.max(0, frame - chunkTriggerFrame);
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 16, stiffness: 250, mass: 0.65 },
  });

  return (
    <div
      style={{
        position: "absolute",
        top: topPx,
        left: 64,
        right: 64,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "baseline",
        gap: 14,
        textAlign: "center",
        pointerEvents: "none",
        zIndex: 42,
        scale: `${interpolate(pop, [0, 1], [0.9, 1])}`,
        opacity: interpolate(localFrame, [0, 3], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      {chunk.map((w, i) => {
        const spoken = currentSec >= w.startSec;
        const isCurrent = currentSec >= w.startSec && currentSec < w.endSec + 0.08;
        const color =
          w.accent === "yellow"
            ? REF_STYLE.yellow
            : w.accent === "magenta"
              ? REF_STYLE.magenta
              : "#FFFFFF";
        const useItalic = w.italic ?? italicDefault;

        return (
          <span
            key={`${chunkStart}-${i}`}
            style={{
              fontFamily: w.accent
                ? HERO_DISPLAY
                : useItalic
                  ? SANS_ITALIC
                  : SANS_CLEAN,
              fontWeight: w.accent ? 900 : isCurrent ? 800 : 600,
              fontSize: w.accent ? fontSize + 14 : fontSize,
              lineHeight: 1.12,
              letterSpacing: w.accent ? "-0.03em" : "-0.015em",
              color,
              opacity: spoken ? 1 : 0.45,
              textShadow: w.accent
                ? "0 8px 24px rgba(0,0,0,0.68)"
                : "0 5px 20px rgba(0,0,0,0.75), 0 2px 6px rgba(0,0,0,0.5)",
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 5. Frosted Glass Callout Pill (clones $1,650,000 / $1,700,000 pills at 1.10s)
// ---------------------------------------------------------------------------
export const GlassCalloutPill: React.FC<{
  readonly label?: string;
  readonly text: string;
  readonly accent?: "none" | "yellow" | "magenta";
  readonly delay?: number;
  readonly rotateDeg?: number;
  readonly style?: React.CSSProperties;
}> = ({ label, text, accent = "none", delay = 0, rotateDeg = 0, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lf = Math.max(0, frame - delay);
  const pop = spring({
    frame: lf,
    fps,
    config: { damping: 14, stiffness: 205 },
  });
  const drift = Math.sin((frame + delay * 3) / 18) * 5;

  const borderColor =
    accent === "yellow"
      ? "rgba(255, 230, 0, 0.72)"
      : accent === "magenta"
        ? "rgba(255, 42, 157, 0.75)"
        : REF_STYLE.glassBorder;

  const bg =
    accent === "yellow"
      ? "rgba(255, 230, 0, 0.92)"
      : accent === "magenta"
        ? "rgba(255, 42, 157, 0.90)"
        : REF_STYLE.glassBg;

  const fg = accent === "yellow" ? REF_STYLE.darkInk : "#FFFFFF";

  return (
    <div
      style={{
        backgroundColor: bg,
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        border: `2px solid ${borderColor}`,
        borderRadius: 20,
        padding: "12px 22px",
        boxShadow: "0 16px 36px rgba(0, 0, 0, 0.34)",
        scale: `${interpolate(pop, [0, 1], [0.75, 1])}`,
        translate: `0px ${interpolate(pop, [0, 1], [24, 0]) + drift}px`,
        rotate: `${rotateDeg}deg`,
        opacity: interpolate(lf, [0, 6], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        ...style,
      }}
    >
      {label && (
        <div
          style={{
            fontFamily: MONO_TAG,
            fontWeight: 700,
            fontSize: 15,
            letterSpacing: "0.08em",
            color: accent === "yellow" ? "rgba(17,17,22,0.72)" : REF_STYLE.yellow,
            marginBottom: 2,
          }}
        >
          {label}
        </div>
      )}
      <div
        style={{
          fontFamily: SANS_CLEAN,
          fontWeight: 800,
          fontSize: 27,
          lineHeight: 1.2,
          color: fg,
          letterSpacing: "-0.02em",
          whiteSpace: "nowrap",
        }}
      >
        {text}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 6. Glossy 3D-Style Parenting Badges (clones YouTube/IG badges at 8.88s)
// ---------------------------------------------------------------------------
export type ParentingBadgeKind =
  | "heart"
  | "phoneDown"
  | "drawing"
  | "cycle"
  | "trip"
  | "tiffin"
  | "homework"
  | "story";

const BADGE_META: Record<
  ParentingBadgeKind,
  { readonly bg: string; readonly label: string }
> = {
  heart: { bg: "linear-gradient(145deg, #FF4DB2 0%, #E11D74 100%)", label: "EMPATHY" },
  phoneDown: { bg: "linear-gradient(145deg, #FFE600 0%, #F59E0B 100%)", label: "NO PHONE" },
  drawing: { bg: "linear-gradient(145deg, #FF3B9A 0%, #C026D3 100%)", label: "ART WIN" },
  cycle: { bg: "linear-gradient(145deg, #FFE600 0%, #EAB308 100%)", label: "CYCLE" },
  trip: { bg: "linear-gradient(145deg, #38BDF8 0%, #2563EB 100%)", label: "TRIP" },
  tiffin: { bg: "linear-gradient(145deg, #FB923C 0%, #EA580C 100%)", label: "TIFFIN" },
  homework: { bg: "linear-gradient(145deg, #FFE600 0%, #F59E0B 100%)", label: "HOMEWORK" },
  story: { bg: "linear-gradient(145deg, #A855F7 0%, #6D28D9 100%)", label: "STORY" },
};

const BadgeIconSvg: React.FC<{ readonly kind: ParentingBadgeKind }> = ({ kind }) => {
  const strokeDark = kind === "phoneDown" || kind === "cycle" || kind === "homework";
  const fg = strokeDark ? "#141418" : "#FFFFFF";

  switch (kind) {
    case "heart":
      return (
        <svg width="62" height="62" viewBox="0 0 64 64" fill="none">
          <path
            d="M32 53C32 53 11 39.5 11 24.5C11 17.6 16.4 12.5 22.8 12.5C27.1 12.5 30.6 14.9 32 18.2C33.4 14.9 36.9 12.5 41.2 12.5C47.6 12.5 53 17.6 53 24.5C53 39.5 32 53 32 53Z"
            fill={fg}
          />
        </svg>
      );
    case "phoneDown":
      return (
        <svg width="60" height="60" viewBox="0 0 64 64" fill="none">
          <rect x="20" y="10" width="24" height="44" rx="5" stroke={fg} strokeWidth="4.5" />
          <circle cx="32" cy="47" r="2.2" fill={fg} />
          <path d="M12 14L52 50" stroke="#FF2A9D" strokeWidth="5.5" strokeLinecap="round" />
        </svg>
      );
    case "drawing":
      return (
        <svg width="60" height="60" viewBox="0 0 64 64" fill="none">
          <rect x="13" y="12" width="38" height="40" rx="5" fill="rgba(255,255,255,0.22)" stroke={fg} strokeWidth="3.5" />
          <circle cx="24" cy="24" r="4.5" fill="#FFE600" />
          <path d="M18 42L27 32L34 39L40 31L46 42H18Z" fill={fg} />
        </svg>
      );
    case "cycle":
      return (
        <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
          <circle cx="18" cy="42" r="9.5" stroke={fg} strokeWidth="4" />
          <circle cx="46" cy="42" r="9.5" stroke={fg} strokeWidth="4" />
          <path d="M18 42L28 24H40L46 42M28 24L34 42H18" stroke={fg} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "trip":
      return (
        <svg width="60" height="60" viewBox="0 0 64 64" fill="none">
          <path
            d="M12 36L28 31L36 13L42 15L38 30L51 28L55 32L38 38L34 51L28 49L30 37L15 41L12 36Z"
            fill={fg}
          />
        </svg>
      );
    case "tiffin":
      return (
        <svg width="60" height="60" viewBox="0 0 64 64" fill="none">
          <rect x="15" y="21" width="34" height="29" rx="6" stroke={fg} strokeWidth="4" />
          <path d="M15 31H49M15 40H49" stroke={fg} strokeWidth="3.5" />
          <path d="M24 21V15C24 13 26 12 28 12H36C38 12 40 13 40 15V21" stroke={fg} strokeWidth="4" />
        </svg>
      );
    case "homework":
      return (
        <svg width="60" height="60" viewBox="0 0 64 64" fill="none">
          <path d="M14 16C22 16 28 18 32 22C36 18 42 16 50 16V46C42 46 36 48 32 51C28 48 22 46 14 46V16Z" stroke={fg} strokeWidth="4" strokeLinejoin="round" />
          <path d="M32 22V51" stroke={fg} strokeWidth="3.5" />
        </svg>
      );
    case "story":
      return (
        <svg width="60" height="60" viewBox="0 0 64 64" fill="none">
          <path
            d="M39 14C29.6 15.2 22.5 23.2 22.5 32.8C22.5 43.2 31 51.5 41.5 51.5C45.3 51.5 48.8 50.4 51.8 48.4C41.8 47.4 34.5 39 34.5 28.8C34.5 23.1 36.2 18 39 14Z"
            fill={fg}
          />
          <circle cx="48" cy="21" r="3" fill="#FFE600" />
          <circle cx="41" cy="30" r="2" fill="#FFE600" />
        </svg>
      );
  }
};

export const GlossyParentingBadge: React.FC<{
  readonly kind: ParentingBadgeKind;
  readonly delay?: number;
  readonly size?: number;
  readonly rotateDeg?: number;
  readonly x: number;
  readonly y: number;
  readonly showLabel?: boolean;
}> = ({
  kind,
  delay = 0,
  size = 124,
  rotateDeg = -6,
  x,
  y,
  showLabel = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lf = Math.max(0, frame - delay);
  const pop = spring({
    frame: lf,
    fps,
    config: { damping: 12, stiffness: 210, mass: 0.8 },
  });
  const floatY = Math.sin((frame + delay * 2) / 14) * 7;
  const meta = BADGE_META[kind];

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
        zIndex: 45,
        pointerEvents: "none",
        scale: `${interpolate(pop, [0, 1], [0.45, 1])}`,
        translate: `0px ${interpolate(pop, [0, 1], [32, 0]) + floatY}px`,
        rotate: `${rotateDeg}deg`,
        opacity: interpolate(lf, [0, 5], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      <div
        style={{
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.28),
          background: meta.bg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          boxShadow:
            "0 20px 44px rgba(0, 0, 0, 0.42), inset 0 2px 6px rgba(255, 255, 255, 0.55)",
          border: "2.5px solid rgba(255, 255, 255, 0.38)",
        }}
      >
        <BadgeIconSvg kind={kind} />
      </div>
      {showLabel && (
        <div
          style={{
            backgroundColor: "rgba(16, 16, 22, 0.84)",
            color: "#FFFFFF",
            fontFamily: MONO_TAG,
            fontWeight: 700,
            fontSize: 16,
            letterSpacing: "0.08em",
            padding: "4px 12px",
            borderRadius: 999,
            border: "1.5px solid rgba(255,255,255,0.22)",
          }}
        >
          {meta.label}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 7. Floating Corner Photo Card (clones 5.54s upper-corner UI card over video)
// ---------------------------------------------------------------------------
export const FloatingCornerPhoto: React.FC<{
  readonly imageSrc: string;
  readonly tag: string;
  readonly x?: number;
  readonly y?: number;
  readonly size?: number;
  readonly rotateDeg?: number;
  readonly delay?: number;
}> = ({
  imageSrc,
  tag,
  x = 42,
  y = 195,
  size = 330,
  rotateDeg = -3,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lf = Math.max(0, frame - delay);
  const pop = spring({
    frame: lf,
    fps,
    config: { damping: 14, stiffness: 195 },
  });
  const floatY = Math.sin((frame + delay) / 18) * 6;
  const imgZoom = interpolate(lf, [0, 150], [1.0, 1.09], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: size,
        backgroundColor: "rgba(18, 18, 24, 0.72)",
        backdropFilter: "blur(14px)",
        padding: 10,
        borderRadius: 24,
        border: "2px solid rgba(255, 255, 255, 0.30)",
        boxShadow: "0 24px 54px rgba(0, 0, 0, 0.45)",
        scale: `${interpolate(pop, [0, 1], [0.72, 1])}`,
        translate: `0px ${interpolate(pop, [0, 1], [28, 0]) + floatY}px`,
        rotate: `${rotateDeg}deg`,
        opacity: interpolate(lf, [0, 6], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        zIndex: 32,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          width: "100%",
          height: size - 20,
          borderRadius: 16,
          overflow: "hidden",
        }}
      >
        <Img
          src={staticFile(imageSrc)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            scale: `${imgZoom}`,
          }}
        />
      </div>
      <div
        style={{
          marginTop: 8,
          fontFamily: MONO_TAG,
          fontWeight: 700,
          fontSize: 15,
          letterSpacing: "0.08em",
          color: REF_STYLE.yellow,
          textAlign: "center",
        }}
      >
        {tag}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 8. Story Beat Illustration Showcase (Ken Burns B-Roll + Docked Speaker PiP)
// ---------------------------------------------------------------------------
export const StoryBeatShowcase: React.FC<{
  readonly imageSrc: string;
  readonly trimBefore: number;
  readonly badgeLabel: string;
  readonly accent?: "yellow" | "magenta";
  readonly zoomFrom?: number;
  readonly zoomTo?: number;
}> = ({
  imageSrc,
  trimBefore,
  badgeLabel,
  accent = "yellow",
  zoomFrom = 1.02,
  zoomTo = 1.12,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();

  const kenBurns = interpolate(
    frame,
    [0, Math.max(1, durationInFrames - 1)],
    [zoomFrom, zoomTo],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  const pipPop = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 16, stiffness: 200 },
  });

  const accentHex = accent === "magenta" ? REF_STYLE.magenta : REF_STYLE.yellow;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0D0D10", overflow: "hidden" }}>
      {/* Soft blurred ambient backing so 1:1 illustration fills 9:16 richly */}
      <Img
        src={staticFile(imageSrc)}
        style={{
          position: "absolute",
          inset: -40,
          width: "110%",
          height: "110%",
          objectFit: "cover",
          filter: "blur(36px) brightness(0.45) saturate(1.2)",
        }}
      />

      {/* Primary crisp animated illustration frame */}
      <div
        style={{
          position: "absolute",
          top: 200,
          left: 44,
          right: 44,
          height: 920,
          borderRadius: 34,
          overflow: "hidden",
          border: `3px solid ${accentHex}`,
          boxShadow: "0 30px 70px rgba(0, 0, 0, 0.55)",
        }}
      >
        <Img
          src={staticFile(imageSrc)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            scale: `${kenBurns}`,
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(to bottom, transparent 58%, rgba(0,0,0,0.62) 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 22,
            left: 22,
            backgroundColor: "rgba(16,16,22,0.78)",
            backdropFilter: "blur(10px)",
            padding: "8px 18px",
            borderRadius: 999,
            border: `2px solid ${accentHex}`,
            fontFamily: MONO_TAG,
            fontWeight: 700,
            fontSize: 18,
            color: accentHex,
            letterSpacing: "0.08em",
          }}
        >
          {badgeLabel}
        </div>
      </div>

      {/* Live Speaker PiP Window (keeps human connection alive!) */}
      <div
        style={{
          position: "absolute",
          right: 44,
          bottom: 135,
          width: 245,
          height: 325,
          borderRadius: 26,
          overflow: "hidden",
          border: "3px solid rgba(255,255,255,0.85)",
          boxShadow: "0 22px 50px rgba(0, 0, 0, 0.55)",
          scale: `${interpolate(pipPop, [0, 1], [0.75, 1])}`,
          opacity: interpolate(frame, [0, 8], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          zIndex: 38,
        }}
      >
        <Video
          name="Speaker PiP (father.m4v)"
          src={staticFile("parenting-father/father.m4v")}
          trimBefore={trimBefore}
          muted
          objectFit="cover"
          style={{
            width: "100%",
            height: "100%",
            scale: "1.22",
            transformOrigin: "50% 34%",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 9. Sleek Frosted Recap Stack Overlay (86.9s - 90.7s)
// ---------------------------------------------------------------------------
export const RecapGlassStack: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const items = [
    {
      num: "01",
      title: "NOTICES LITTLE THINGS",
      sub: "Phone neeche, poora dhyan",
      img: "parenting-father/img-notice.jpg",
      delay: 2,
      accent: REF_STYLE.yellow,
    },
    {
      num: "02",
      title: "ORDINARY DAYS MATTER",
      sub: "Tiffin • Homework • Kahaani",
      img: "parenting-father/img-ordinary.jpg",
      delay: 12,
      accent: REF_STYLE.magenta,
    },
    {
      num: "03",
      title: "HUGS BEFORE LECTURES",
      sub: "Pehle gale, phir samjhana",
      img: "parenting-father/img-hug.jpg",
      delay: 22,
      accent: REF_STYLE.yellow,
    },
  ];

  return (
    <div
      style={{
        position: "absolute",
        top: 165,
        left: 56,
        right: 56,
        display: "flex",
        flexDirection: "column",
        gap: 12,
        zIndex: 38,
        pointerEvents: "none",
      }}
    >
      {items.map((item) => {
        const lf = Math.max(0, frame - item.delay);
        const pop = spring({
          frame: lf,
          fps,
          config: { damping: 15, stiffness: 215 },
        });
        return (
          <div
            key={item.num}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              backgroundColor: "rgba(14, 14, 20, 0.78)",
              backdropFilter: "blur(16px)",
              WebkitBackdropFilter: "blur(16px)",
              padding: 11,
              borderRadius: 22,
              border: `2px solid ${item.accent}`,
              boxShadow: "0 20px 44px rgba(0, 0, 0, 0.45)",
              scale: `${interpolate(pop, [0, 1], [0.82, 1])}`,
              translate: `0px ${interpolate(pop, [0, 1], [24, 0])}px`,
              opacity: interpolate(lf, [0, 5], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            <div
              style={{
                width: 90,
                height: 90,
                borderRadius: 14,
                overflow: "hidden",
                flexShrink: 0,
              }}
            >
              <Img
                src={staticFile(item.img)}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  style={{
                    backgroundColor: item.accent,
                    color: item.accent === REF_STYLE.yellow ? "#141418" : "#FFFFFF",
                    fontFamily: MONO_TAG,
                    fontWeight: 700,
                    fontSize: 17,
                    padding: "2px 10px",
                    borderRadius: 8,
                  }}
                >
                  {item.num}
                </span>
                <span
                  style={{
                    fontFamily: HERO_DISPLAY,
                    fontWeight: 900,
                    fontSize: 30,
                    color: "#FFFFFF",
                    letterSpacing: "-0.02em",
                  }}
                >
                  {item.title}
                </span>
              </div>
              <span
                style={{
                  fontFamily: SANS_CLEAN,
                  fontWeight: 600,
                  fontSize: 22,
                  color: "rgba(255,255,255,0.82)",
                }}
              >
                {item.sub}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
