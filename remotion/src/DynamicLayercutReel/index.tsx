import React from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  type CalculateMetadataFunction,
  Sequence,
  staticFile,
  Track,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  DynamicAccentRing,
  DynamicBeatStage,
  DynamicCaptionBar,
  DynamicStudioCanvas,
  DynamicTransitionWipe,
  resolveMediaSrc,
  SpeakerVideoFrame,
  StudioTopProgressBar,
} from "./components";
import {
  DEFAULT_DYNAMIC_PROJECT,
  type DynamicReelProject,
} from "./schema";

export type { DynamicReelProject } from "./schema";
export { BUILTIN_PRESETS, DEFAULT_DYNAMIC_PROJECT, DynamicReelProjectSchema } from "./schema";

const SFX_MAP: Record<string, string> = {
  whoosh: "sfx/whoosh-short.mp3",
  pop: "sfx/pop.mp3",
  chime: "sfx/chime.mp3",
  impact: "sfx/click-soft.mp3",
  switch: "sfx/switch.wav",
  "mouse-click": "sfx/mouse-click.wav",
  ding: "sfx/ding.wav",
  "click-soft": "sfx/click-soft.mp3",
};

export const calculateDynamicReelMetadata: CalculateMetadataFunction<
  DynamicReelProject
> = ({ props }) => {
  return {
    durationInFrames: Math.max(30, Math.round(props.durationInFrames)),
    fps: props.fps || 30,
    width: props.width || 1080,
    height: props.height || 1920,
  };
};

export const DynamicLayercutReel: React.FC<DynamicReelProject> = (rawProps) => {
  const props: DynamicReelProject = {
    ...DEFAULT_DYNAMIC_PROJECT,
    ...rawProps,
  };

  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;
  const resolvedVideoSrc = resolveMediaSrc(props.videoSrc);

  const activeCaption = props.captions.find(
    (c) => currentSec >= c.startSec && currentSec < c.endSec
  );

  const transitionFrames = props.beats
    .map((b) => Math.round(b.startSec * fps))
    .filter((f) => f > 5);

  const beat1EndSec = props.beats[0]?.endSec ?? 3.0;
  const showHalftoneNow =
    props.hasHalftoneRing &&
    (props.archetype !== "layercut-halftone" || currentSec < beat1EndSec);

  // Pair each speech segment with overlapping beats so every beat can customize
  // framing, crop & zoom without audio drift, while merging consecutive identical camera
  // shots so <Video> never unnecessarily re-seeks across beat boundaries.
  const rawSlices = props.segments.flatMap((seg) => {
    const overlapping = props.beats.filter(
      (b) => b.endSec > seg.timelineStartSec && b.startSec < seg.timelineEndSec
    );
    if (overlapping.length === 0) {
      return [
        {
          key: `vid-${seg.id}`,
          segId: seg.id,
          timelineStartSec: seg.timelineStartSec,
          timelineEndSec: seg.timelineEndSec,
          sourceStartSec: seg.sourceStartSec,
          zoom: seg.zoom,
          zoomTo: seg.zoomTo,
          originX: seg.originX,
          originY: seg.originY,
          stageKind: seg.stageKind === "auto" ? undefined : (seg.stageKind ?? undefined),
          activeCrop: seg.activeCrop,
          beat: undefined as DynamicReelProject["beats"][number] | undefined,
          beatFrameOffset: 0,
        },
      ];
    }

    return overlapping
      .map((beat, idx) => {
        const s0 = Math.max(seg.timelineStartSec, beat.startSec);
        const s1 = Math.min(seg.timelineEndSec, beat.endSec);
        if (s1 - s0 < 0.04) return null;
        return {
          key: `vid-${seg.id}-${beat.id}-${idx}`,
          segId: seg.id,
          timelineStartSec: s0,
          timelineEndSec: s1,
          sourceStartSec: seg.sourceStartSec + (s0 - seg.timelineStartSec),
          zoom: beat.zoomFrom ?? seg.zoom ?? 1,
          zoomTo: beat.zoomTo ?? seg.zoomTo,
          originX: beat.zoomOriginX ?? seg.originX,
          originY: beat.zoomOriginY ?? seg.originY,
          stageKind:
            beat.stageKind ??
            (seg.stageKind && seg.stageKind !== "auto" ? seg.stageKind : undefined),
          activeCrop: beat.activeCrop ?? seg.activeCrop,
          beat,
          beatFrameOffset: Math.max(0, Math.round((s0 - beat.startSec) * fps)),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  });

  const videoSlices: typeof rawSlices = [];
  for (const sl of rawSlices) {
    const prev = videoSlices[videoSlices.length - 1];
    const sameContinuousCamera =
      prev &&
      prev.segId === sl.segId &&
      Math.abs(prev.timelineEndSec - sl.timelineStartSec) < 0.03 &&
      prev.stageKind === sl.stageKind &&
      sl.stageKind !== "full-stage" &&
      sl.stageKind !== "browser-showcase" &&
      !sl.beat?.cardBadgeText &&
      !sl.beat?.targetReticle &&
      JSON.stringify(prev.activeCrop || {}) === JSON.stringify(sl.activeCrop || {});
    if (sameContinuousCamera) {
      prev.timelineEndSec = sl.timelineEndSec;
    } else {
      videoSlices.push({ ...sl });
    }
  }

  // Gentle accent SFX only on genuine full-stage / browser transitions or toggle switches
  // spaced >= 3s apart so background effects never break or drown the speaker's voice.
  const accentSfxEvents = props.beats.flatMap((beat, idx) => {
    const events: Array<{ key: string; frame: number; src: string; vol: number }> = [];
    if (idx > 0 && (beat.stageKind === "full-stage" || beat.stageKind === "browser-showcase")) {
      const sfxRel = SFX_MAP[beat.sfx] || "sfx/click-soft.mp3";
      events.push({
        key: `stage-sfx-${beat.id}`,
        frame: Math.round(beat.startSec * fps),
        src: sfxRel,
        vol: 0.07,
      });
    }
    if (beat.togglePill) {
      events.push({
        key: `tog-${beat.id}`,
        frame:
          Math.round(beat.startSec * fps) +
          Math.round((beat.togglePill.switchDelaySec ?? 1.6) * fps),
        src: "sfx/switch.wav",
        vol: 0.09,
      });
    }
    return events;
  });

  return (
    <AbsoluteFill style={{ backgroundColor: props.theme.bgTop }}>
      <DynamicStudioCanvas theme={props.theme} archetype={props.archetype} />
      {showHalftoneNow && <DynamicAccentRing theme={props.theme} />}

      {/* Continuous Trimmed Speech Audio Track */}
      <Track name="Speech Audio">
        {props.segments.map((seg) => {
          const fromFrame = Math.round(seg.timelineStartSec * fps);
          const durFrames = Math.max(
            1,
            Math.round((seg.timelineEndSec - seg.timelineStartSec) * fps)
          );
          const trimBefore = Math.max(0, Math.round(seg.sourceStartSec * fps));
          return (
            <Sequence
              key={`aud-${seg.id}`}
              from={fromFrame > 0 ? fromFrame : undefined}
              durationInFrames={durFrames}
            >
              <Audio src={resolvedVideoSrc} trimBefore={trimBefore} volume={1} />
            </Sequence>
          );
        })}
      </Track>

      {/* Optional Auto-Ducked Background Music */}
      {props.bgmVolume > 0 && (
        <Track name="Ducked BGM">
          <Audio src={staticFile("sfx/chime.mp3")} volume={0} />
        </Track>
      )}

      {/* Subtle Scene-Change SFX Layer (non-intrusive over continuous voice) */}
      {accentSfxEvents.length > 0 && (
        <Track name="SFX">
          {accentSfxEvents.map((ev) => (
            <Sequence
              key={ev.key}
              from={ev.frame > 0 ? ev.frame : undefined}
              durationInFrames={36}
            >
              <Audio src={staticFile(ev.src)} volume={ev.vol} />
            </Sequence>
          ))}
        </Track>
      )}

      {/* Speaker / Screen Showcase Visual Track */}
      <Track name="Speaker Footage">
        {videoSlices.map((sl) => {
          if (sl.stageKind === "full-stage") return null;
          const fromFrame = Math.round(sl.timelineStartSec * fps);
          const durFrames = Math.max(
            1,
            Math.round((sl.timelineEndSec - sl.timelineStartSec) * fps)
          );
          const trimBefore = Math.max(0, Math.round(sl.sourceStartSec * fps));
          const beatDurFrames = sl.beat
            ? Math.max(12, Math.round((sl.beat.endSec - sl.beat.startSec) * fps))
            : durFrames;
          const hasAboveCards = Boolean(
            sl.beat &&
              ((sl.beat.microCards || []).some((c) => c.position !== "below") ||
                sl.beat.togglePill)
          );

          return (
            <Sequence
              key={sl.key}
              from={fromFrame > 0 ? fromFrame : undefined}
              durationInFrames={durFrames}
            >
              <SpeakerVideoFrame
                videoSrc={props.videoSrc}
                trimBeforeFrames={trimBefore}
                zoom={sl.zoom}
                zoomTo={sl.zoomTo}
                originX={sl.originX}
                originY={sl.originY}
                framingMode={props.framingMode}
                stageKind={sl.stageKind}
                activeCrop={sl.activeCrop}
                cardBadgeText={sl.beat?.cardBadgeText}
                cardBadgeTone={sl.beat?.cardBadgeTone}
                targetReticle={sl.beat?.targetReticle}
                hasLowerZoneOccupied={hasAboveCards}
                speakerSettle={sl.beat?.speakerSettle}
                beatFrameOffset={sl.beatFrameOffset}
                beatDurationFrames={beatDurFrames}
                headTopRatio={props.headTopRatio}
              />
            </Sequence>
          );
        })}
      </Track>

      {/* Dynamic Graphic Beats / Overlays */}
      <Track name="Visual Beats">
        {props.beats.map((beat, idx) => {
          const fromFrame = Math.round(beat.startSec * fps);
          const durFrames = Math.max(
            1,
            Math.round((beat.endSec - beat.startSec) * fps)
          );
          const isStudioFullStage =
            beat.layout === "full-stage" &&
            props.framingMode !== "full-overlay" &&
            beat.stageKind !== "speaker-card" &&
            beat.stageKind !== "browser-showcase";

          return (
            <Sequence
              key={`beat-${beat.id}`}
              from={fromFrame > 0 ? fromFrame : undefined}
              durationInFrames={durFrames}
            >
              {isStudioFullStage ? (
                <AbsoluteFill style={{ zIndex: 28 }}>
                  <DynamicStudioCanvas theme={props.theme} archetype={props.archetype} />
                  {props.archetype !== "studio-director" && (
                    <DynamicAccentRing theme={props.theme} cy={960} size={880} />
                  )}
                  <DynamicBeatStage
                    beat={beat}
                    beatIndex={idx}
                    theme={props.theme}
                    isOverDarkVideo={props.theme.isDark}
                    archetype={props.archetype}
                  />
                </AbsoluteFill>
              ) : (
                <DynamicBeatStage
                  beat={beat}
                  beatIndex={idx}
                  theme={props.theme}
                  isOverDarkVideo={
                    props.framingMode === "full-overlay" || props.theme.isDark
                  }
                  archetype={props.archetype}
                />
              )}
            </Sequence>
          );
        })}
      </Track>

      <DynamicTransitionWipe
        triggerFrames={transitionFrames}
        styleType={props.transitionStyle}
        theme={props.theme}
      />

      {props.showTopProgress && (
        <StudioTopProgressBar accent={props.theme.accent} />
      )}

      {props.showCaptions && (
        <DynamicCaptionBar
          caption={activeCaption}
          theme={props.theme}
          fontSize={props.captionFontSize}
          bottomPx={props.captionBottomPx}
          captionStyle={props.captionStyle}
          captionPlacement={props.captionPlacement}
          captionTheme={props.captionTheme}
          headTopRatio={props.headTopRatio}
          overDarkVideo={
            props.framingMode === "full-overlay" || props.theme.isDark
          }
        />
      )}
    </AbsoluteFill>
  );
};
