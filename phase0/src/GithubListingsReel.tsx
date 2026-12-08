// phase0/src/GithubListingsReel.tsx — adapted copy of
// reel-saas-engine/src/GithubListingsReel.tsx (original untouched).
// Audio: the uploaded voiceover when timeline.audioFile is set
// (public/voiceover-<id>.mp3, converted from the user's audio upload),
// otherwise the silent placeholder (public/silence.mp3) so the rendered
// MP4 always has an audio stream and passes qa.mjs.
// Slice 4 — video_clip scenes play the user's raw video as
// ffmpeg-extracted JPEG frames (public/frames-<id>-<scene>/frame-%06d.jpg)
// + a clip-audio MP3 when no voiceover exists — NOT <OffthreadVideo>.
// Remotion's compositor binary needs glibc 2.35; the VPS has 2.34, so
// any render containing a video element died at frame 0/1. Frames are
// extracted at build time and deleted after the render finishes. When
// a voiceover exists no clip audio is extracted (the voiceover is the
// only audio). The <Audio> track (voiceover or silence) runs underneath
// throughout.

import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { ProjectTimeline, ReelInputProps, Scene, StyleDNA } from "./types";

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
  // Slice 9 — the small caption band must ALWAYS anchor to the DNA
  // safe zone, never the frame edge. "top" → top edge at safeZone.top;
  // "bottom" → bottom edge at safeZone.bottom; "middle" (or anything
  // else) → the bottom safe zone as the safe default — small captions
  // must never cover the speaker's face and never clip. The centred
  // position is reserved for the giant kinetic words (KineticVideo).
  // Before this, "middle" set neither top nor bottom, so the band sat
  // at the top edge. Fall back to the standard safe zone when the DNA
  // carries none.
  const sz = cap.safeZonePx ?? { top: 80, bottom: 140, left: 48, right: 48 };
  const anchorTop = cap.position === "top";
  return (
    <div
      style={{
        position: "absolute",
        left: sz.left,
        right: sz.right,
        bottom: anchorTop ? undefined : sz.bottom,
        top: anchorTop ? sz.top : undefined,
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

//---------------------------------------------------------------------------
// Kinetic scene (Slice 7). The reference's look is giant kinetic type
// OVER full-bleed footage — not cards on a flat background. This scene
// plays the raw video's ffmpeg-extracted frames full-bleed (same
// mechanism as video_clip: <Img> frames + <Audio> in a <Sequence>) and
// renders the caption words active in this scene's frame range as
// giant words: the current word plus the previous (maxWordsPerLine - 1)
// words of the same scene, one line, centred on the middle. No card,
// no headline, no panel. Colours: the current word is palette.text,
// or — when it is an emphasis word — palette.accent / palette.highlight
// alternating by emphasis order in this scene; previous words stay
// white. Each word springs in (scale from ~0.85) when it becomes
// current. A soft text shadow keeps the words readable over video.
// Words stay inside the DNA safe zone. The frame index is clamped so
// a short sequence freezes on its last frame instead of breaking.
//---------------------------------------------------------------------------
function KineticVideo({ scene, dna, timeline }: { scene: Scene; dna: StyleDNA; timeline: ProjectTimeline }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = scene.props as Record<string, any>;
  const local = Math.max(0, frame - (scene.startFrame ?? 0));
  const frameIdx = Math.min(Math.max(0, local), p.frameCount - 1);
  const frameName = `frame-${String(frameIdx + 1).padStart(6, "0")}.jpg`;
  // Slice 8 — punch-in zoom keyed to the reference's cut rhythm
  // (p.cutFrames: scene-local frame indices where each segment starts).
  // Within a segment the scale ramps 1.0 → 1.15 over the first ~10
  // frames, holds, and snaps back to 1.0 at the next cut — the cut
  // masks the reset, exactly how a punch-in edit works. No cutFrames
  // (or [0] only) means no zoom at all: Slice 7 behaviour, unchanged.
  const rawCuts = (p as Record<string, unknown>).cutFrames;
  const cutFrames = Array.isArray(rawCuts)
    ? rawCuts.filter((n) => typeof n === "number" && n >= 0).sort((a, b) => a - b)
    : [];
  const hasCuts = cutFrames.length > 1;
  let segStart = 0;
  if (hasCuts) for (const cf of cutFrames) if (cf <= local) segStart = cf;
  const segLocal = Math.max(0, local - segStart);
  const zoom = hasCuts
    ? interpolate(segLocal, [0, 10], [1, 1.15], { extrapolateRight: "clamp" })
    : 1;
  const cap = dna.captionStyle;
  // Caption words of THIS scene only: cues whose start falls inside
  // the scene's frame range. The global WordTimedCaptions is suppressed
  // during kinetic scenes (see GithubListingsReel) so the words are
  // never rendered twice.
  const sceneCues = timeline.captions.filter(
    (c) => c.startFrame >= (scene.startFrame ?? 0) && c.startFrame < (scene.endFrame ?? 0)
  );
  const activeIdx = sceneCues.findIndex((c) => frame >= c.startFrame && frame < c.endFrame);
  const prevCount = Math.max(0, (cap.maxWordsPerLine ?? 3) - 1);
  const visible = activeIdx >= 0 ? sceneCues.slice(Math.max(0, activeIdx - prevCount), activeIdx + 1) : [];
  const active = activeIdx >= 0 ? sceneCues[activeIdx] : null;
  // Emphasis order in this scene (1st, 2nd, 3rd ... emphasis word).
  let emphasisOrder = 0;
  if (activeIdx >= 0) {
    for (let i = 0; i <= activeIdx; i++) if (sceneCues[i].emphasis) emphasisOrder++;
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

  return (
    <div style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "hidden" }}>
      <Sequence from={scene.startFrame ?? 0} durationInFrames={(scene.endFrame ?? 0) - (scene.startFrame ?? 0)}>
        <Img
          src={staticFile(`${p.frameDir}/${frameName}`)}
          // objectFit cover = uniform scaling only, never stretched.
          // Slice 8: the punch-in zoom scales the video only (the
          // kinetic captions are a sibling, outside the Sequence).
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `scale(${zoom})` }}
        />
        {/* Clip audio: only present when no voiceover was uploaded
            (a voiceover is the only audio then, so no clip audio is
            extracted at all). The Sequence mounts it only during
            this scene. */}
        {p.audioSrc && <Audio src={staticFile(p.audioSrc)} volume={1} />}
      </Sequence>
      {visible.length > 0 && (
        <div
          style={{
            position: "absolute",
            left: cap.safeZonePx.left,
            right: cap.safeZonePx.right,
            top: cap.safeZonePx.top,
            bottom: cap.safeZonePx.bottom,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            alignContent: "center",
            justifyContent: "center",
            textAlign: "center",
            // Each word is its own flex item, and a trailing space
            // inside a flex item collapses — so the word gap is an
            // explicit column gap, not the {" "} after each word.
            // flexWrap: a 3-word line at 128px can be wider than the
            // safe zone (e.g. "kinetic captions keep" ≈ 1550px vs
            // 984px) — without wrapping it clips at the frame edges.
            columnGap: "0.3em",
            fontFamily: dna.typography.headlineFont,
            fontWeight: dna.typography.headlineWeight ?? 800,
            fontSize: 128,
            lineHeight: 1.08,
            color: dna.palette.text,
            textShadow: "0 4px 24px rgba(0,0,0,0.45)",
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
                {c.word}{" "}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Scene dispatch. Each card reads StyleDNA for look, scene.props for content.
// Add a new card type here; never add a new hard-coded scene in the timeline.
// ---------------------------------------------------------------------------
function SceneCard({ scene, dna, timeline }: { scene: Scene; dna: StyleDNA; timeline: ProjectTimeline }) {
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
      // Slice 4 — real footage as ffmpeg-extracted JPEG frames, NOT
      // <OffthreadVideo>: Remotion's compositor binary needs glibc
      // 2.35 and the VPS has 2.34, so any render containing a video
      // element dies at frame 0/1. The server extracts each clip's
      // frames (1080x1920, 30fps, frame-%06d.jpg) into public/frameDir
      // and the matching audio into audioSrc before the render; this
      // case just plays frame-by-frame. The frame index is clamped so
      // a short sequence freezes on its last frame instead of breaking.
      // Defensive: no frameDir/frameCount → speaker card (old timeline).
      if (!p.frameDir || !p.frameCount) {
        return (
          <div style={{ ...card, textAlign: "center" }}>
            <h1 style={{ fontFamily: dna.typography.headlineFont, fontSize: 64 }}>{p.headline}</h1>
            {p.subhead && <p style={{ color: dna.palette.mutedText, fontSize: 32 }}>{p.subhead}</p>}
          </div>
        );
      }
      const frameIdx = Math.min(Math.max(0, local), p.frameCount - 1);
      const frameName = `frame-${String(frameIdx + 1).padStart(6, "0")}.jpg`;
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
            <Img
              src={staticFile(`${p.frameDir}/${frameName}`)}
              // objectFit cover = uniform scaling only, never stretched.
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
            />
            {/* Clip audio: only present when no voiceover was uploaded
                (a voiceover is the only audio then, so no clip audio is
                extracted at all). The Sequence mounts it only during
                this scene. */}
            {p.audioSrc && <Audio src={staticFile(p.audioSrc)} volume={1} />}
          </Sequence>
        </div>
      );
    }
    case "kinetic": {
      // Slice 7 — giant kinetic type over full-bleed raw video (see
      // KineticVideo). Defensive: no frameDir/frameCount → speaker
      // card (old timeline), centred in the frame since kinetic scenes
      // render full-bleed with no inset wrapper.
      if (!p.frameDir || !p.frameCount) {
        return (
          <div style={{ position: "absolute", inset: 48, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ ...card, textAlign: "center" }}>
              <h1 style={{ fontFamily: dna.typography.headlineFont, fontSize: 64 }}>{p.headline}</h1>
              {p.subhead && <p style={{ color: dna.palette.mutedText, fontSize: 32 }}>{p.subhead}</p>}
            </div>
          </div>
        );
      }
      return <KineticVideo scene={scene} dna={dna} timeline={timeline} />;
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
  // Slice 7 — a kinetic scene is full-bleed: it renders outside the
  // inset-48 wrapper the card scenes use, and the small global caption
  // band is suppressed while it plays (the giant words ARE the captions).
  const isKinetic = activeScene?.kind === "kinetic";

  return (
    <AbsoluteFill style={{ background: styleDNA.palette.background, fontFamily: styleDNA.typography.bodyFont }}>
      {/* Audio: uploaded voiceover when timeline.audioFile is set, else the silence placeholder — see header comment. */}
      <Audio src={staticFile(timeline.audioFile || "silence.mp3")} />
      <StageBackground dna={styleDNA} />
      {isKinetic ? (
        activeScene && <SceneCard scene={activeScene} dna={styleDNA} timeline={timeline} />
      ) : (
        <div style={{ position: "absolute", inset: 48, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {activeScene && <SceneCard scene={activeScene} dna={styleDNA} timeline={timeline} />}
        </div>
      )}
      {!isKinetic && <WordTimedCaptions styleDNA={styleDNA} timeline={timeline} />}
    </AbsoluteFill>
  );
}
