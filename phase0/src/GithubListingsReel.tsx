// phase0/src/GithubListingsReel.tsx — adapted copy of
// reel-saas-engine/src/GithubListingsReel.tsx (original untouched).
// Audio: the uploaded voiceover when timeline.audioFile is set
// (public/voiceover-<id>.mp3, converted from the user's audio upload),
// otherwise the silent placeholder (public/silence.mp3) so the rendered
// MP4 always has an audio stream and passes qa.mjs.
// Slice 2 — video_clip scenes play the user's raw video (public/raw-<id>.*).
// When a voiceover exists the clips are muted (volume 0) so the voiceover
// is the only audio; with no voiceover the clips play at volume 1, so the
// raw video's own sound is heard during its scenes. The <Audio> track
// (voiceover or silence) runs underneath throughout.

import React from "react";
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { ReelInputProps, Scene, StyleDNA } from "./types";

// ---------------------------------------------------------------------------
// Stage background: radial glow + SVG dither noise (prevents 8-bit banding).
// The dither amount is data (StyleDNA), not a magic number in CSS.
// ---------------------------------------------------------------------------
function StageBackground({ dna }: { dna: StyleDNA }) {
  const bg = dna.backgroundEngine;
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(120% 90% at 50% 0%, ${bg.glowColor ?? dna.palette.accent}22 0%, ${dna.palette.background} 55%)`,
      }}
    >
      {bg.kind === "radial_glow_dither" && (
        <svg width="100%" height="100%" style={{ opacity: bg.dither ?? 0.04, mixBlendMode: "overlay" }}>
          <filter id="dither">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" />
          </filter>
          <rect width="100%" height="100%" filter="url(#dither)" />
        </svg>
      )}
    </AbsoluteFill>
  );
}

// ---------------------------------------------------------------------------
// Word-timed captions. Highlight + position + safe zone come from StyleDNA.
// ---------------------------------------------------------------------------
function WordTimedCaptions({ styleDNA: dna, timeline }: Pick<ReelInputProps, "styleDNA" | "timeline">) {
  const frame = useCurrentFrame();
  const active = timeline.captions.filter((c) => frame >= c.startFrame && frame < c.endFrame);
  if (active.length === 0) return null;
  const cap = dna.captionStyle;
  return (
    <div
      style={{
        position: "absolute",
        left: cap.safeZonePx.left,
        right: cap.safeZonePx.right,
        bottom: cap.position === "bottom" ? cap.safeZonePx.bottom : undefined,
        top: cap.position === "top" ? cap.safeZonePx.top : undefined,
        textAlign: "center",
        fontFamily: dna.typography.headlineFont,
        fontWeight: dna.typography.headlineWeight ?? 800,
        fontSize: cap.fontSize ?? 56,
        lineHeight: 1.15,
        color: dna.palette.text,
        textShadow: cap.scrim ? "0 2px 24px rgba(0,0,0,0.6)" : undefined,
      }}
    >
      {active.map((c) => (
        <span key={`${c.startFrame}-${c.word}`} style={{ color: c.emphasis ? cap.wordHighlight : dna.palette.text }}>
          {c.word}{" "}
        </span>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Scene dispatch. Each card reads StyleDNA for look, scene.props for content.
// Add a new card type here; never add a new hard-coded scene in the timeline.
// ---------------------------------------------------------------------------
function SceneCard({ scene, dna, muted }: { scene: Scene; dna: StyleDNA; muted: boolean }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = Math.max(0, frame - (scene.startFrame ?? 0));
  const enter = spring({ frame: local, fps, config: { damping: dna.motionProfile.springDamping, stiffness: dna.motionProfile.springStiffness } });
  const p = scene.props as Record<string, any>;
  const card: React.CSSProperties = {
    background: dna.palette.surface,
    border: `${dna.speakerFraming.borderWidth ?? 1}px solid ${dna.palette.hairline}`,
    borderRadius: dna.speakerFraming.borderRadius,
    color: dna.palette.text,
    fontFamily: dna.typography.bodyFont,
    padding: 36,
    transform: `scale(${interpolate(enter, [0, 1], [0.96, 1])})`,
    opacity: enter,
  };

  switch (scene.kind) {
    case "speaker":
      return (
        <div style={{ ...card, textAlign: "center" }}>
          <h1 style={{ fontFamily: dna.typography.headlineFont, fontSize: 64 }}>{p.headline}</h1>
          {p.subhead && <p style={{ color: dna.palette.mutedText, fontSize: 32 }}>{p.subhead}</p>}
        </div>
      );
    case "image_card": {
      // Full-bleed photo + headline. Defensive: no imageSrc → speaker card.
      if (!p.imageSrc) {
        return (
          <div style={{ ...card, textAlign: "center" }}>
            <h1 style={{ fontFamily: dna.typography.headlineFont, fontSize: 64 }}>{p.headline}</h1>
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
          <Img src={staticFile(p.imageSrc)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          <div
            style={{
              position: "absolute",
              inset: 0,
              // Dark at the top (behind the headline) and at the very
              // bottom (behind the word captions); clear in the middle
              // so the photo shows. Headline sits at the TOP on purpose:
              // captions live at the bottom and would collide with it.
              background: "linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.10) 35%, rgba(0,0,0,0.10) 70%, rgba(0,0,0,0.55) 100%)",
            }}
          />
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, padding: 40, textAlign: "center" }}>
            <h1 style={{ fontFamily: dna.typography.headlineFont, fontSize: 64, color: "#FFFFFF", textShadow: "0 2px 24px rgba(0,0,0,0.6)", margin: 0 }}>{p.headline}</h1>
            {p.subhead && <p style={{ color: "rgba(255,255,255,0.85)", fontSize: 32, textShadow: "0 2px 16px rgba(0,0,0,0.6)", margin: "12px 0 0" }}>{p.subhead}</p>}
          </div>
        </div>
      );
    }
    case "video_clip": {
      // Real footage: a trim of the user's raw video, full-bleed.
      // Defensive: no videoSrc → speaker card with the headline.
      if (!p.videoSrc) {
        return (
          <div style={{ ...card, textAlign: "center" }}>
            <h1 style={{ fontFamily: dna.typography.headlineFont, fontSize: 64 }}>{p.headline}</h1>
            {p.subhead && <p style={{ color: dna.palette.mutedText, fontSize: 32 }}>{p.subhead}</p>}
          </div>
        );
      }
      // startFrom/endAt are COMPOSITION-fps frames (Remotion seeks by
      // currentTime = frame / composition fps — see getMediaTime in
      // remotion's use-media-playback). The source video's own fps does
      // NOT enter this conversion; using it would mistime the trim for
      // any non-30fps source. Trims are stored as seconds in props.
      // The <Sequence> wrapper is REQUIRED, not cosmetic: Remotion
      // implements startFrom/endAt by shifting the clip into a
      // Sequence from={-startFrom}, so the trimmed video is only
      // mounted during composition frames [0, endAt - startFrom).
      // Without this wrapper a clip whose trim starts mid-timeline
      // (e.g. the outro at 689–810) is never mounted while its scene
      // is active and renders black + silent — verified 2026-12-07
      // (hook at 0–162 worked, outro at 689–810 was black, -91 dB).
      // Wrapping in <Sequence from={scene.startFrame}> re-anchors the
      // trim so media time == composition time inside the scene.
      const startFrom = Math.max(0, Math.round((p.videoStartSec ?? 0) * fps));
      const endAt = Math.max(startFrom + 1, Math.round((p.videoEndSec ?? 0) * fps));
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
          <Sequence from={scene.startFrame ?? 0} durationInFrames={(scene.endFrame ?? 0) - (scene.startFrame ?? 0)}>
            <OffthreadVideo
              src={staticFile(p.videoSrc)}
              startFrom={startFrom}
              endAt={endAt}
              // Voiceover present → mute the clip (voiceover is the only
              // audio). No voiceover → the raw video's own sound plays.
              volume={muted ? 0 : 1}
              // objectFit cover = uniform scaling only, never stretched;
              // a landscape clip is cropped top/bottom, never squished.
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
            />
          </Sequence>
        </div>
      );
    }
    case "browser_product_card":
      return (
        <div style={card}>
          <div style={{ fontFamily: dna.typography.monoFont, color: dna.palette.mutedText }}>{p.url}</div>
          <h2 style={{ fontFamily: dna.typography.headlineFont, fontSize: 52 }}>{p.title}</h2>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            {(p.statPills ?? []).map((s: any) => (
              <span key={s.label} style={{ border: `1px solid ${dna.palette.hairline}`, borderRadius: 999, padding: "8px 16px" }}>
                <b style={{ color: dna.palette.accent }}>{s.value}</b> {s.label}
              </span>
            ))}
          </div>
          {p.ctaLabel && <div style={{ marginTop: 24, color: dna.palette.accent, fontWeight: 700 }}>{p.ctaLabel}</div>}
        </div>
      );
    case "terminal_command_card":
      return (
        <div style={{ ...card, fontFamily: dna.typography.monoFont, whiteSpace: "nowrap", overflow: "hidden" }}>
          <div style={{ color: dna.palette.accent }}>$ {p.prompt}</div>
          {(p.logLines ?? []).map((l: string) => (
            <div key={l} style={{ color: dna.palette.mutedText }}>{l}</div>
          ))}
        </div>
      );
    case "checklist_progress_card":
      return (
        <div style={card}>
          <h2 style={{ fontFamily: dna.typography.headlineFont }}>{p.title}</h2>
          {(p.rows ?? []).map((r: any) => (
            <div key={r.label} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0" }}>
              <span>{r.done ? "✓ " : "○ "}{r.label}</span>
              {r.count != null && <b>{r.count}</b>}
            </div>
          ))}
          <div style={{ height: 10, background: dna.palette.hairline, borderRadius: 999 }}>
            <div style={{ width: `${p.progressPct}%`, height: "100%", background: dna.palette.accent, borderRadius: 999 }} />
          </div>
        </div>
      );
    case "showcase_grid_card":
      return (
        <div style={card}>
          <h2 style={{ fontFamily: dna.typography.headlineFont }}>{p.title}</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            {(p.stats ?? []).map((s: any) => (
              <div key={s.label}>
                <div style={{ fontSize: 56, fontWeight: 800, color: dna.palette.accent }}>
                  {/* enter is a 0..1 spring; counter = enter * target value */}
                  {Math.round(enter * Number(s.value))}{s.suffix ?? ""}
                </div>
                <div style={{ color: dna.palette.mutedText }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      );
    case "comment_to_dm_card":
      return (
        <div style={{ ...card, textAlign: "center" }}>
          <h2 style={{ fontFamily: dna.typography.headlineFont, fontSize: 56 }}>Comment “{p.keyword}”</h2>
          <p style={{ color: dna.palette.mutedText }}>{p.prompt}</p>
          {p.dmText && <div style={{ marginTop: 20, padding: 16, border: `1px solid ${dna.palette.accent}`, borderRadius: 16 }}>{p.dmText}</div>}
        </div>
      );
    default:
      return <div style={card}>{p.headline ?? scene.id}</div>;
  }
}

export function GithubListingsReel({ styleDNA, timeline }: ReelInputProps) {
  const frame = useCurrentFrame();
  const activeScene = timeline.scenes.find((s) => frame >= s.startFrame && frame < s.endFrame)
    ?? timeline.scenes[timeline.scenes.length - 1];

  return (
    <AbsoluteFill style={{ background: styleDNA.palette.background, fontFamily: styleDNA.typography.bodyFont }}>
      {/* Audio: uploaded voiceover when timeline.audioFile is set, else the silence placeholder — see header comment. */}
      <Audio src={staticFile(timeline.audioFile || "silence.mp3")} />
      <StageBackground dna={styleDNA} />
      <div style={{ position: "absolute", inset: 48, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {activeScene && <SceneCard scene={activeScene} dna={styleDNA} muted={Boolean(timeline.audioFile)} />}
      </div>
      <WordTimedCaptions styleDNA={styleDNA} timeline={timeline} />
    </AbsoluteFill>
  );
}
