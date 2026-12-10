import React, { useEffect, useRef } from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { ProjectTimeline, ReelInputProps, Scene, StyleDNA } from "../types/reel";

function StageBackground({ dna }: { dna: StyleDNA }) {
  const bg = dna.backgroundEngine;
  const glowColor = bg.glowColor ?? dna.palette.accent;
  const glowAlphaHex = Math.round(Math.min(1, Math.max(0, bg.glowOpacity ?? 0.55)) * 72)
    .toString(16)
    .padStart(2, "0");

  return (
    <AbsoluteFill
      style={{
        background:
          bg.kind === "flat"
            ? dna.palette.background
            : `radial-gradient(120% 90% at 50% 0%, ${glowColor}${glowAlphaHex} 0%, ${dna.palette.background} 58%)`,
      }}
    >
      {bg.kind === "radial_glow_dither" && (
        <svg
          width="100%"
          height="100%"
          style={{ opacity: bg.dither ?? 0.04, mixBlendMode: "overlay", pointerEvents: "none" }}
        >
          <filter id="reel-dither">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" />
          </filter>
          <rect width="100%" height="100%" filter="url(#reel-dither)" />
        </svg>
      )}
      {bg.kind === "grain" && (
        <svg
          width="100%"
          height="100%"
          style={{ opacity: bg.grain ?? 0.04, mixBlendMode: "multiply", pointerEvents: "none" }}
        >
          <filter id="reel-grain">
            <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="3" />
          </filter>
          <rect width="100%" height="100%" filter="url(#reel-grain)" />
        </svg>
      )}
      {bg.kind === "torn_paper" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `radial-gradient(${dna.palette.hairline} 1px, transparent 1px)`,
            backgroundSize: "18px 18px",
            opacity: 0.35,
            pointerEvents: "none",
          }}
        />
      )}
    </AbsoluteFill>
  );
}

/**
 * Persistent HTML5 <video> layer synced cleanly to Remotion's current frame.
 * Avoids Remotion's `#t=start,end` media fragments on `blob:` URLs (which
 * trigger `Code 4 MEDIA_ELEMENT_ERROR` / `NotSupportedError` in Chromium) and
 * avoids unmounting/remounting `<video>` across hook/kinetic/outro scenes.
 */
function SyncedBlobVideo({
  src,
  targetTimeSec,
  muted,
  zoom = 1,
  visible,
  isPlaying,
}: {
  src: string;
  targetTimeSec: number;
  muted: boolean;
  zoom?: number;
  visible: boolean;
  isPlaying: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastTargetRef = useRef<number>(-1);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = muted;
  }, [muted]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const dur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 9999;
    const clamped = Math.max(0, Math.min(targetTimeSec, Math.max(0, dur - 0.04)));

    // Keep camera audio playing seamlessly across middle cards when no separate voiceover overrides it
    const keepAudioPlaying = !muted;
    if (!visible && !keepAudioPlaying) {
      if (!v.paused) v.pause();
      return;
    }

    if (isPlaying) {
      // Detect scene jump or large scrub (>0.45s drift) while playing smoothly
      const jumped =
        lastTargetRef.current < 0 ||
        Math.abs(clamped - lastTargetRef.current) > 0.35 ||
        Math.abs(v.currentTime - clamped) > 0.45;
      if (jumped) {
        try {
          v.currentTime = clamped;
        } catch {
          // ignore if metadata not ready
        }
      }
      if (v.paused) {
        v.play().catch(() => {
          // Autoplay with audio may be blocked before user gesture; fallback muted play
          v.muted = true;
          v.play().catch(() => {});
        });
      }
    } else {
      if (!v.paused) v.pause();
      if (Math.abs(v.currentTime - clamped) > 0.05) {
        try {
          v.currentTime = clamped;
        } catch {
          // ignore
        }
      }
    }
    lastTargetRef.current = clamped;
  }, [targetTimeSec, visible, isPlaying, muted]);

  return (
    <video
      ref={videoRef}
      src={src}
      muted={muted}
      playsInline
      preload="auto"
      onLoadedMetadata={(e) => {
        const v = e.currentTarget;
        const dur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 9999;
        const clamped = Math.max(0, Math.min(targetTimeSec, Math.max(0, dur - 0.04)));
        try {
          v.currentTime = clamped;
        } catch {
          // ignore
        }
      }}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        transform: `scale(${zoom})`,
        opacity: visible ? 1 : 0,
        pointerEvents: "none",
      }}
    />
  );
}

function WordTimedCaptions({
  styleDNA: dna,
  timeline,
}: Pick<ReelInputProps, "styleDNA" | "timeline">) {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  const cap = dna.captionStyle;
  const rawActive = timeline.captions.filter((c) => frame >= c.startFrame && frame < c.endFrame);
  if (rawActive.length === 0) return null;
  const active = rawActive.slice(-(cap.maxWordsPerLine ?? 3));

  const sz = cap.safeZonePx ?? { top: 80, bottom: 140, left: 48, right: 48 };
  const anchorTop = cap.position === "top";
  const scaleFactor = width / 1080;
  const baseFontSize = anchorTop ? Math.min(42, cap.fontSize ?? 42) : (cap.fontSize ?? 56);

  return (
    <div
      style={{
        position: "absolute",
        left: sz.left,
        right: sz.right,
        bottom: anchorTop ? undefined : sz.bottom,
        top: anchorTop ? Math.min(5, sz.top) : undefined,
        textAlign: "center",
        fontFamily: dna.typography.headlineFont,
        fontWeight: dna.typography.headlineWeight ?? 800,
        fontSize: Math.round(baseFontSize * Math.max(0.75, Math.min(1.15, scaleFactor))),
        lineHeight: 1.12,
        letterSpacing: `${dna.typography.letterSpacing ?? -0.02}em`,
        color: dna.palette.text,
        textShadow: cap.scrim
          ? anchorTop
            ? "0 2px 10px rgba(0,0,0,0.45)"
            : "0 4px 24px rgba(0,0,0,0.72)"
          : undefined,
        pointerEvents: "none",
      }}
    >
      {active.map((c) => (
        <span
          key={`${c.startFrame}-${c.word}`}
          style={{ color: c.emphasis ? cap.wordHighlight : dna.palette.text }}
        >
          {c.word}{" "}
        </span>
      ))}
    </div>
  );
}

function resolveKineticCutFrames(scene: Scene, timeline: ProjectTimeline): number[] {
  const p = scene.props as Record<string, any>;
  if (Array.isArray(p.cutFrames) && p.cutFrames.length > 1) {
    return p.cutFrames
      .filter((n: unknown) => typeof n === "number" && n >= 0)
      .sort((a: number, b: number) => a - b);
  }
  const fracs = timeline.editRhythm?.cutFractions;
  if (!Array.isArray(fracs) || fracs.length === 0) return [];
  const total = Math.max(1, (scene.endFrame ?? 0) - (scene.startFrame ?? 0));
  const cuts = [0];
  for (const f of fracs) {
    if (typeof f === "number" && f > 0 && f < 1) {
      const idx = Math.round(f * total);
      if (idx - cuts[cuts.length - 1] >= 6 && total - idx >= 6) {
        cuts.push(idx);
      }
    }
  }
  return cuts;
}

function KineticCaptionsOverlay({
  scene,
  dna,
  timeline,
}: {
  scene: Scene;
  dna: StyleDNA;
  timeline: ProjectTimeline;
}) {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const p = (scene.props ?? {}) as Record<string, any>;
  const sceneStart = scene.startFrame ?? 0;
  const sceneEnd = scene.endFrame ?? sceneStart + 90;
  const durationInFrames = Math.max(1, sceneEnd - sceneStart);

  const cap = dna.captionStyle;
  const sceneCues = timeline.captions.filter(
    (c) => c.startFrame >= sceneStart && c.startFrame < sceneEnd
  );
  const fallbackWords =
    sceneCues.length === 0 && typeof p.headline === "string" && p.headline.trim()
      ? p.headline
          .trim()
          .split(/\s+/)
          .map((w: string, i: number, arr: string[]) => {
            const per = durationInFrames / Math.max(1, arr.length);
            return {
              word: w,
              startFrame: sceneStart + Math.floor(i * per),
              endFrame: sceneStart + Math.floor((i + 1) * per),
              emphasis: i % 3 === 1,
            };
          })
      : sceneCues;

  const activeIdx = fallbackWords.findIndex((c) => frame >= c.startFrame && frame < c.endFrame);
  const prevCount = Math.max(0, (cap.maxWordsPerLine ?? 3) - 1);
  const visible =
    activeIdx >= 0 ? fallbackWords.slice(Math.max(0, activeIdx - prevCount), activeIdx + 1) : [];
  const active = activeIdx >= 0 ? fallbackWords[activeIdx] : null;

  let emphasisOrder = 0;
  if (activeIdx >= 0) {
    for (let i = 0; i <= activeIdx; i++) {
      if (fallbackWords[i].emphasis) emphasisOrder++;
    }
  }
  const activeColor = !active
    ? dna.palette.text
    : !active.emphasis
      ? dna.palette.text
      : emphasisOrder % 2 === 1
        ? dna.palette.accent
        : dna.palette.highlight;

  const wordEnter = spring({
    frame: Math.max(0, frame - (active?.startFrame ?? 0)),
    fps,
    config: { damping: dna.motionProfile.springDamping, stiffness: dna.motionProfile.springStiffness },
  });
  const wordScale = interpolate(wordEnter, [0, 1], [0.85, 1]);
  const giantFontSize = Math.round(122 * (width >= 1600 ? 0.92 : 1));

  if (visible.length === 0) return null;

  return (
    <div
      style={{
        position: "absolute",
        left: cap.safeZonePx?.left ?? 48,
        right: cap.safeZonePx?.right ?? 48,
        top: cap.safeZonePx?.top ?? 80,
        bottom: cap.safeZonePx?.bottom ?? 140,
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        alignContent: "center",
        justifyContent: "center",
        textAlign: "center",
        columnGap: "0.3em",
        rowGap: "0.08em",
        fontFamily: dna.typography.headlineFont,
        fontWeight: dna.typography.headlineWeight ?? 800,
        fontSize: giantFontSize,
        lineHeight: 1.06,
        letterSpacing: `${dna.typography.letterSpacing ?? -0.02}em`,
        color: dna.palette.text,
        textShadow: "0 6px 28px rgba(0,0,0,0.72)",
        pointerEvents: "none",
      }}
    >
      {visible.map((c, i) => {
        const isActive = i === visible.length - 1;
        return (
          <span
            key={`${c.startFrame}-${c.word}`}
            style={{
              color: isActive ? activeColor : dna.palette.text,
              display: "inline-block",
              transform: isActive ? `scale(${wordScale})` : undefined,
            }}
          >
            {c.word}
          </span>
        );
      })}
    </div>
  );
}

function SceneCard({
  scene,
  dna,
  timeline,
  mediaUrls,
}: {
  scene: Scene;
  dna: StyleDNA;
  timeline: ProjectTimeline;
  mediaUrls?: ReelInputProps["mediaUrls"];
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sceneStart = scene.startFrame ?? 0;
  const sceneEnd = scene.endFrame ?? sceneStart + 90;
  const durationInFrames = Math.max(1, sceneEnd - sceneStart);
  const local = Math.max(0, frame - sceneStart);
  const enter = spring({
    frame: local,
    fps,
    config: { damping: dna.motionProfile.springDamping, stiffness: dna.motionProfile.springStiffness },
  });
  const p = (scene.props ?? {}) as Record<string, any>;

  const card: React.CSSProperties = {
    background: dna.palette.surface,
    border: dna.speakerFraming.borderWidth
      ? `${dna.speakerFraming.borderWidth}px solid ${dna.palette.hairline}`
      : "none",
    borderRadius: dna.speakerFraming.borderRadius,
    color: dna.palette.text,
    fontFamily: dna.typography.bodyFont,
    padding: dna.speakerFraming.borderWidth === 0 ? "52px 44px" : 40,
    width: "100%",
    maxWidth:
      scene.kind === "speaker"
        ? dna.speakerFraming.borderWidth === 0
          ? 780
          : 920
        : dna.speakerFraming.borderWidth === 0
          ? 860
          : 920,
    boxShadow: dna.speakerFraming.rimLight
      ? `0 24px 60px rgba(0,0,0,0.45), 0 0 0 1px ${dna.palette.accent}22`
      : dna.speakerFraming.borderWidth === 0
        ? "0 18px 44px rgba(0,0,0,0.22)"
        : "0 20px 44px rgba(0,0,0,0.22)",
    transform: `scale(${interpolate(enter, [0, 1], [0.96, 1])})`,
    opacity: enter,
    position: "relative",
    overflow: "hidden",
  };

  const sweepPct = dna.motionProfile.specularSweep
    ? interpolate(local, [0, 28], [-60, 140], { extrapolateRight: "clamp" })
    : -100;

  const specularOverlay = dna.motionProfile.specularSweep ? (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `linear-gradient(110deg, transparent ${sweepPct - 20}%, rgba(255,255,255,0.06) ${sweepPct}%, transparent ${sweepPct + 20}%)`,
        pointerEvents: "none",
      }}
    />
  ) : null;

  switch (scene.kind) {
    case "speaker":
      return (
        <div style={{ ...card, textAlign: "center" }}>
          {specularOverlay}
          <h1
            style={{
              fontFamily: dna.typography.headlineFont,
              fontWeight: dna.typography.headlineWeight ?? 800,
              fontSize: dna.speakerFraming.borderWidth === 0 ? 54 : 64,
              lineHeight: 1.12,
              letterSpacing: `${dna.typography.letterSpacing ?? -0.02}em`,
              margin: 0,
            }}
          >
            {p.headline || "Headline"}
          </h1>
          {dna.motionProfile.underlineReveal && (
            <div
              style={{
                width: `${interpolate(enter, [0, 1], [0, 140])}px`,
                height: 4,
                background: `linear-gradient(90deg, ${dna.palette.accentGradient[0]}, ${dna.palette.accentGradient[1]})`,
                borderRadius: 999,
                margin: "20px auto 0",
              }}
            />
          )}
          {p.subhead && (
            <p
              style={{
                color: dna.palette.mutedText,
                fontSize: dna.speakerFraming.borderWidth === 0 ? 28 : 32,
                marginTop: 18,
                marginBottom: 0,
              }}
            >
              {p.subhead}
            </p>
          )}
        </div>
      );

    case "image_card": {
      const imgUrl = p.imageDataUrl || (p.imageSrc && mediaUrls?.imagesByKey?.[p.imageSrc]) || p.imageSrc;
      if (!imgUrl) {
        return (
          <div style={{ ...card, textAlign: "center" }}>
            <h1 style={{ fontFamily: dna.typography.headlineFont, fontSize: 64, margin: 0 }}>{p.headline}</h1>
            {p.subhead && <p style={{ color: dna.palette.mutedText, fontSize: 32 }}>{p.subhead}</p>}
          </div>
        );
      }
      return (
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            borderRadius: dna.speakerFraming.borderRadius,
            overflow: "hidden",
            transform: `scale(${interpolate(enter, [0, 1], [0.96, 1])})`,
            opacity: enter,
          }}
        >
          <Img
            src={imgUrl}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: `scale(${interpolate(local, [0, durationInFrames], [1, 1.06])})`,
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.10) 35%, rgba(0,0,0,0.10) 70%, rgba(0,0,0,0.58) 100%)",
            }}
          />
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, padding: 48, textAlign: "center" }}>
            <h1
              style={{
                fontFamily: dna.typography.headlineFont,
                fontWeight: dna.typography.headlineWeight ?? 800,
                fontSize: 64,
                color: "#FFFFFF",
                textShadow: "0 2px 24px rgba(0,0,0,0.65)",
                margin: 0,
              }}
            >
              {p.headline}
            </h1>
            {p.subhead && (
              <p
                style={{
                  color: "rgba(255,255,255,0.88)",
                  fontSize: 32,
                  textShadow: "0 2px 16px rgba(0,0,0,0.65)",
                  margin: "12px 0 0",
                }}
              >
                {p.subhead}
              </p>
            )}
          </div>
        </div>
      );
    }

    case "video_clip": {
      const videoUrl = p.videoUrl || mediaUrls?.rawVideoUrl;
      if (!videoUrl) {
        return (
          <div style={{ ...card, textAlign: "center" }}>
            {specularOverlay}
            <div
              style={{
                display: "inline-block",
                padding: "6px 14px",
                borderRadius: 999,
                border: `1px solid ${dna.palette.hairline}`,
                color: dna.palette.accent,
                fontSize: 18,
                fontFamily: dna.typography.monoFont,
                marginBottom: 18,
              }}
            >
              VIDEO CLIP · UPLOAD RAW VIDEO TO PREVIEW FOOTAGE
            </div>
            <h1 style={{ fontFamily: dna.typography.headlineFont, fontSize: 60, margin: 0 }}>
              {p.headline || "Speaker Hook"}
            </h1>
            {p.subhead && (
              <p style={{ color: dna.palette.mutedText, fontSize: 30, marginTop: 14, marginBottom: 0 }}>
                {p.subhead}
              </p>
            )}
          </div>
        );
      }
      // Persistent video layer renders underneath; return transparent frame container here
      return null;
    }

    case "kinetic":
      // Persistent video layer renders underneath full-bleed; overlay gradient + giant captions
      return (
        <AbsoluteFill style={{ pointerEvents: "none" }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0.12) 45%, rgba(0,0,0,0.38) 100%)",
            }}
          />
          <KineticCaptionsOverlay scene={scene} dna={dna} timeline={timeline} />
        </AbsoluteFill>
      );

    case "browser_product_card": {
      const cursor = p.cursor as { x: number; y: number; clickFrame?: number } | undefined;
      const showCursor = cursor && typeof cursor.x === "number" && typeof cursor.y === "number";
      const clickLocal =
        cursor?.clickFrame != null ? cursor.clickFrame - sceneStart : Math.round(durationInFrames * 0.65);
      const clickProgress = showCursor
        ? interpolate(local, [Math.max(0, clickLocal - 4), clickLocal, clickLocal + 8], [1, 0.8, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        : 1;
      return (
        <div style={card}>
          {specularOverlay}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 18,
              paddingBottom: 14,
              borderBottom: `1px solid ${dna.palette.hairline}`,
            }}
          >
            <span style={{ width: 12, height: 12, borderRadius: 999, background: "#FF5F56" }} />
            <span style={{ width: 12, height: 12, borderRadius: 999, background: "#FFBD2E" }} />
            <span style={{ width: 12, height: 12, borderRadius: 999, background: "#27C93F" }} />
            <div
              style={{
                fontFamily: dna.typography.monoFont,
                color: dna.palette.mutedText,
                fontSize: 22,
                marginLeft: 10,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {p.url || "example.com"}
            </div>
          </div>
          <h2
            style={{
              fontFamily: dna.typography.headlineFont,
              fontWeight: dna.typography.headlineWeight ?? 800,
              fontSize: 52,
              margin: "0 0 22px",
            }}
          >
            {p.title || "Product Showcase"}
          </h2>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {(p.statPills ?? []).map((s: any) => (
              <span
                key={`${s.label}-${s.value}`}
                style={{
                  border: `1px solid ${dna.palette.hairline}`,
                  borderRadius: 999,
                  padding: "10px 20px",
                  fontSize: 26,
                }}
              >
                <b style={{ color: dna.palette.accent }}>{s.value}</b> {s.label}
              </span>
            ))}
          </div>
          {p.ctaLabel && (
            <div
              style={{
                marginTop: 28,
                display: "inline-block",
                background: `linear-gradient(90deg, ${dna.palette.accentGradient[0]}, ${dna.palette.accentGradient[1]})`,
                color: "#FFFFFF",
                padding: "14px 26px",
                borderRadius: Math.min(16, dna.speakerFraming.borderRadius),
                fontWeight: 700,
                fontSize: 26,
                transform: `scale(${clickProgress})`,
              }}
            >
              {p.ctaLabel}
            </div>
          )}
          {showCursor && (
            <div
              style={{
                position: "absolute",
                left: `${Math.min(88, Math.max(8, (cursor.x / 1080) * 100))}%`,
                top: `${Math.min(88, Math.max(12, (cursor.y / 1920) * 100))}%`,
                fontSize: 42,
                transform: `scale(${clickProgress})`,
                filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.6))",
                pointerEvents: "none",
              }}
            >
              👆
            </div>
          )}
        </div>
      );
    }

    case "terminal_command_card": {
      const lines: string[] = p.logLines ?? [];
      const visibleLines = lines.filter((_, idx) => local >= idx * 14);
      return (
        <div style={{ ...card, fontFamily: dna.typography.monoFont, overflow: "hidden" }}>
          {specularOverlay}
          {Array.isArray(p.badges) && p.badges.length > 0 && (
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 18 }}>
              {p.badges.map((b: string) => (
                <span
                  key={b}
                  style={{
                    fontSize: 20,
                    padding: "4px 12px",
                    borderRadius: 999,
                    border: `1px solid ${dna.palette.accent}66`,
                    color: dna.palette.accent,
                  }}
                >
                  {b}
                </span>
              ))}
            </div>
          )}
          <div style={{ color: dna.palette.accent, fontSize: 30, fontWeight: 700, marginBottom: 18 }}>
            $ {p.prompt || "run workflow"}
          </div>
          {visibleLines.map((l: string, idx: number) => (
            <div key={`${idx}-${l}`} style={{ color: dna.palette.mutedText, fontSize: 26, padding: "6px 0" }}>
              {l}
            </div>
          ))}
        </div>
      );
    }

    case "checklist_progress_card": {
      const pct = Math.round(
        interpolate(local, [0, Math.min(45, durationInFrames)], [0, Number(p.progressPct ?? 100)], {
          extrapolateRight: "clamp",
        })
      );
      return (
        <div style={card}>
          {specularOverlay}
          <h2
            style={{
              fontFamily: dna.typography.headlineFont,
              fontWeight: dna.typography.headlineWeight ?? 800,
              fontSize: 48,
              margin: "0 0 22px",
            }}
          >
            {p.title || "Checklist"}
          </h2>
          {(p.rows ?? []).map((r: any, idx: number) => (
            <div
              key={`${idx}-${r.label}`}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "14px 0",
                borderBottom: `1px solid ${dna.palette.hairline}`,
                fontSize: 30,
              }}
            >
              <span>
                <span style={{ color: r.done ? dna.palette.accent : dna.palette.mutedText }}>
                  {r.done ? "✓ " : "○ "}
                </span>
                {r.label}
              </span>
              {r.count != null && <b style={{ color: dna.palette.accent }}>{r.count}</b>}
            </div>
          ))}
          <div style={{ height: 12, background: dna.palette.hairline, borderRadius: 999, marginTop: 24, overflow: "hidden" }}>
            <div
              style={{
                width: `${pct}%`,
                height: "100%",
                background: `linear-gradient(90deg, ${dna.palette.accentGradient[0]}, ${dna.palette.accentGradient[1]})`,
                borderRadius: 999,
              }}
            />
          </div>
        </div>
      );
    }

    case "showcase_grid_card":
      return (
        <div style={card}>
          {specularOverlay}
          <h2
            style={{
              fontFamily: dna.typography.headlineFont,
              fontWeight: dna.typography.headlineWeight ?? 800,
              fontSize: 48,
              margin: "0 0 26px",
            }}
          >
            {p.title || "Verified Results"}
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
            {(p.stats ?? []).map((s: any, idx: number) => (
              <div
                key={`${idx}-${s.label}`}
                style={{
                  padding: 20,
                  borderRadius: Math.min(18, dna.speakerFraming.borderRadius),
                  border: `1px solid ${dna.palette.hairline}`,
                }}
              >
                <div style={{ fontSize: 58, fontWeight: 800, color: dna.palette.accent, lineHeight: 1.05 }}>
                  {Math.round(enter * Number(s.value || 0))}
                  {s.suffix ?? ""}
                </div>
                <div style={{ color: dna.palette.mutedText, fontSize: 24, marginTop: 6 }}>{s.label}</div>
              </div>
            ))}
          </div>
          {Array.isArray(p.tags) && p.tags.length > 0 && (
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 22 }}>
              {p.tags.map((t: string) => (
                <span
                  key={t}
                  style={{
                    fontSize: 22,
                    padding: "6px 14px",
                    borderRadius: 999,
                    background: `${dna.palette.accent}1a`,
                    color: dna.palette.text,
                    border: `1px solid ${dna.palette.hairline}`,
                  }}
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      );

    case "comment_to_dm_card":
      return (
        <div style={{ ...card, textAlign: "center" }}>
          {specularOverlay}
          <h2
            style={{
              fontFamily: dna.typography.headlineFont,
              fontWeight: dna.typography.headlineWeight ?? 800,
              fontSize: 58,
              margin: "0 0 14px",
            }}
          >
            Comment “<span style={{ color: dna.palette.accent }}>{p.keyword || "LINK"}</span>”
          </h2>
          <p style={{ color: dna.palette.mutedText, fontSize: 30, margin: 0 }}>{p.prompt}</p>
          {p.dmText && (
            <div
              style={{
                marginTop: 28,
                padding: "20px 24px",
                border: `1px solid ${dna.palette.accent}`,
                borderRadius: Math.min(20, dna.speakerFraming.borderRadius),
                fontSize: 28,
                background: `${dna.palette.accent}14`,
              }}
            >
              {p.dmText}
            </div>
          )}
          {p.handle && (
            <div style={{ marginTop: 18, color: dna.palette.mutedText, fontFamily: dna.typography.monoFont, fontSize: 24 }}>
              {p.handle}
            </div>
          )}
        </div>
      );

    default:
      return <div style={card}>{p.headline ?? scene.id}</div>;
  }
}

function SafeZoneOverlay({ dna }: { dna: StyleDNA }) {
  const sz = dna.captionStyle.safeZonePx ?? { top: 80, bottom: 140, left: 48, right: 48 };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: sz.top,
          bottom: sz.bottom,
          left: sz.left,
          right: sz.right,
          border: "2px dashed rgba(0, 209, 255, 0.55)",
          borderRadius: 12,
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 20,
          bottom: 220,
          width: 90,
          height: 360,
          border: "1px dashed rgba(255, 92, 140, 0.45)",
          borderRadius: 12,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "rgba(255, 92, 140, 0.7)",
          fontSize: 18,
          writingMode: "vertical-rl",
        }}
      >
        IG REELS UI
      </div>
    </AbsoluteFill>
  );
}

export const ReelComposition: React.FC<ReelInputProps> = ({ styleDNA, timeline, mediaUrls }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const activeScene =
    timeline.scenes.find((s) => frame >= s.startFrame && frame < s.endFrame) ??
    timeline.scenes[timeline.scenes.length - 1];

  const isKinetic = activeScene?.kind === "kinetic";
  const isVideoClip = activeScene?.kind === "video_clip";
  const rawVideoUrl = (activeScene?.props?.videoUrl as string | undefined) || mediaUrls?.rawVideoUrl;
  const showRawVideo = Boolean(rawVideoUrl && (isKinetic || isVideoClip));

  const sceneStart = activeScene?.startFrame ?? 0;
  const local = Math.max(0, frame - sceneStart);
  const videoStartSec = Number(activeScene?.props?.videoStartSec ?? 0);
  const targetTimeSec = videoStartSec + local / Math.max(1, fps);

  let zoom = 1;
  if (isKinetic && activeScene) {
    const cutFrames = resolveKineticCutFrames(activeScene, timeline);
    if (cutFrames.length > 1) {
      let segStart = 0;
      for (const cf of cutFrames) {
        if (cf <= local) segStart = cf;
      }
      const segLocal = Math.max(0, local - segStart);
      zoom = interpolate(segLocal, [0, 10], [1, 1.15], { extrapolateRight: "clamp" });
    }
  }

  const hasVoiceover = Boolean(timeline.audioFile || mediaUrls?.voiceoverUrl);

  return (
    <AbsoluteFill style={{ background: styleDNA.palette.background, fontFamily: styleDNA.typography.bodyFont }}>
      {mediaUrls?.voiceoverUrl && <Audio src={mediaUrls.voiceoverUrl} />}
      <StageBackground dna={styleDNA} />

      {/* Persistent video container — stays mounted across video_clip & kinetic scenes */}
      {rawVideoUrl && (
        <div
          style={{
            position: "absolute",
            top: isKinetic ? 0 : 48,
            bottom: isKinetic ? 0 : 48,
            left: isKinetic ? 0 : 48,
            right: isKinetic ? 0 : 48,
            borderRadius: isKinetic ? 0 : styleDNA.speakerFraming.borderRadius,
            border:
              !isKinetic && styleDNA.speakerFraming.borderWidth
                ? `${styleDNA.speakerFraming.borderWidth}px solid ${styleDNA.palette.hairline}`
                : undefined,
            overflow: "hidden",
            pointerEvents: "none",
          }}
        >
          <SyncedBlobVideo
            src={rawVideoUrl}
            targetTimeSec={targetTimeSec}
            muted={hasVoiceover}
            zoom={zoom}
            visible={showRawVideo}
            isPlaying={Boolean(mediaUrls?.isPlaying)}
          />
        </div>
      )}

      {isKinetic ? (
        activeScene && (
          <SceneCard scene={activeScene} dna={styleDNA} timeline={timeline} mediaUrls={mediaUrls} />
        )
      ) : (
        <div
          style={{
            position: "absolute",
            inset: 48,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {activeScene && (
            <SceneCard scene={activeScene} dna={styleDNA} timeline={timeline} mediaUrls={mediaUrls} />
          )}
        </div>
      )}

      {!isKinetic && <WordTimedCaptions styleDNA={styleDNA} timeline={timeline} />}
      {mediaUrls?.showSafeZones && <SafeZoneOverlay dna={styleDNA} />}
    </AbsoluteFill>
  );
};
