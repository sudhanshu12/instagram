import React from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import {
  CoralStarburst,
  DisplayHeadlineBehind,
  MosaicPixelCluster,
  RedPillBadge,
  ShreyaForeground,
  StudioBottomCaption,
  StudioCycloramaBg,
  TiltedCrimsonCard,
} from "./components";
import {
  SFX_CUES,
  SHREYA_REEL_DURATION,
} from "./timeline";

export type ShreyaStyleReelProps = {
  readonly showCaptions: boolean;
};

export const ShreyaStyleReel: React.FC<ShreyaStyleReelProps> = ({
  showCaptions,
}) => {
  const frame = useCurrentFrame();

  // Subtle camera breath / red pulse flash at major climax (frame 255)
  const climaxFlash =
    frame >= 255 && frame <= 263
      ? Math.sin(((frame - 255) / 8) * Math.PI) * 0.14
      : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#E9E3E2" }}>
      {/* Speech Track — clean jump-cut + loudness-matched track */}
      <Audio src={staticFile("shreya-style-reel/speech.wav")} volume={1.0} />

      {/* Crisp SFX Cues matched to motion punches */}
      {SFX_CUES.map((cue, idx) => (
        <Sequence key={idx} from={cue.frame} durationInFrames={45}>
          <Audio src={staticFile(cue.file)} volume={cue.volume} />
        </Sequence>
      ))}

      {/* LAYER 0: Studio Cyclorama Background + Hairline Grid + Sparkles */}
      <StudioCycloramaBg />

      {/* LAYER 5: Behind-subject Mosaic Sweeps & 9-Point Coral Starbursts */}
      <div style={{ position: "absolute", inset: 0, zIndex: 5 }}>
        {/* Beat 1 mosaic burst ("Hello everyone") */}
        <MosaicPixelCluster
          originX={150}
          originY={225}
          startFrame={1}
          duration={11}
          pattern="wipe"
        />
        <MosaicPixelCluster
          originX={780}
          originY={360}
          startFrame={36}
          duration={15}
          pattern="scatter"
        />

        {/* Beat 2 coral starburst ("and today I will tell you about") */}
        <CoralStarburst
          x={845}
          y={490}
          size={195}
          enterFrame={66}
          exitFrame={105}
        />
        <MosaicPixelCluster
          originX={195}
          originY={310}
          startFrame={58}
          duration={16}
          pattern="wipe"
        />

        {/* Beat 3 coral starburst on "present father" */}
        <CoralStarburst
          x={850}
          y={480}
          size={200}
          enterFrame={156}
          exitFrame={189}
        />
        <MosaicPixelCluster
          originX={680}
          originY={250}
          startFrame={146}
          duration={16}
          pattern="scatter"
        />

        {/* Beat 4/5 climax coral starburst + mosaic wipe ("NOT AVAILABLE.") */}
        <MosaicPixelCluster
          originX={120}
          originY={295}
          startFrame={189}
          duration={16}
          pattern="wipe"
        />
        <MosaicPixelCluster
          originX={760}
          originY={280}
          startFrame={254}
          duration={20}
          pattern="wipe"
        />
        <CoralStarburst
          x={205}
          y={475}
          size={195}
          enterFrame={224}
          exitFrame={SHREYA_REEL_DURATION}
        />
      </div>

      {/* LAYER 10: Giant Display Typography & Tilted Cards BEHIND Shreya */}
      <div style={{ position: "absolute", inset: 0, zIndex: 10 }}>
        {/* Beat 1a: "HELLO everyone" (f=0..35) */}
        <DisplayHeadlineBehind
          lines={[
            [{ text: "Hello ", italic: true }, { text: "EVERYONE" }],
            [{ text: "welcome", italic: true }],
          ]}
          top={245}
          fontSize={106}
          startFrame={0}
          endFrame={35}
        />

        {/* Beat 1b: "This is SHREYA" + right tilted smile card (f=33..59) */}
        <DisplayHeadlineBehind
          lines={[
            [{ text: "This " }, { text: "is", italic: true }],
            [{ text: "SHREYA" }],
          ]}
          top={225}
          fontSize={128}
          startFrame={33}
          endFrame={59}
        />
        <TiltedCrimsonCard
          x={748}
          y={490}
          width={265}
          height={335}
          rotateDeg={5.5}
          startFrame={36}
          endFrame={59}
          imageSrc="shreya-style-reel/card_smile.png"
          badgeLabel="HOST"
        />

        {/* Beat 2: "Today I'll TELL YOU" (f=58..105) */}
        <DisplayHeadlineBehind
          lines={[
            [{ text: "Today " }, { text: "I will", italic: true }],
            [{ text: "TELL YOU" }],
          ]}
          top={235}
          fontSize={114}
          startFrame={58}
          endFrame={105}
        />
        <TiltedCrimsonCard
          x={48}
          y={495}
          width={255}
          height={315}
          rotateDeg={-5}
          startFrame={64}
          endFrame={105}
          imageSrc="shreya-style-reel/card_explain.png"
          badgeLabel="TOPIC"
          title="FATHERHOOD"
          subtitle="Absent vs. Present"
        />

        {/* Beat 3a: "What is ABSENT FATHER" (f=105..148) */}
        <DisplayHeadlineBehind
          lines={[
            [{ text: "What is " }, { text: "an", italic: true }],
            [{ text: "ABSENT" }],
            [{ text: "father?", italic: true }],
          ]}
          top={182}
          fontSize={118}
          startFrame={105}
          endFrame={149}
        />
        <TiltedCrimsonCard
          x={48}
          y={510}
          width={255}
          height={335}
          rotateDeg={-5.5}
          startFrame={112}
          endFrame={149}
          imageSrc="shreya-style-reel/card_explain.png"
          darkMode
          badgeLabel="01"
          title="ABSENT"
          subtitle="Disconnected"
        />

        {/* Beat 3b: "And what is PRESENT FATHER" (f=148..189) */}
        <DisplayHeadlineBehind
          lines={[
            [{ text: "And " }, { text: "what is", italic: true }],
            [{ text: "PRESENT" }],
            [{ text: "father?", italic: true }],
          ]}
          top={182}
          fontSize={112}
          startFrame={148}
          endFrame={190}
        />
        <TiltedCrimsonCard
          x={795}
          y={480}
          width={240}
          height={315}
          rotateDeg={5}
          startFrame={154}
          endFrame={190}
          imageSrc="shreya-style-reel/card_smile.png"
          badgeLabel="02"
          title="PRESENT"
          subtitle="Shows up daily"
        />

        {/* Beat 4a: "ABSENT FATHER IS ONE" (f=189..255) */}
        <DisplayHeadlineBehind
          lines={[
            [{ text: "ABSENT" }],
            [{ text: "Father ", italic: true }, { text: "IS ONE" }],
          ]}
          top={235}
          fontSize={114}
          startFrame={189}
          endFrame={255}
        />
        <TiltedCrimsonCard
          x={754}
          y={505}
          width={260}
          height={325}
          rotateDeg={4.5}
          startFrame={196}
          endFrame={255}
          imageSrc="shreya-style-reel/card_explain.png"
          darkMode
          badgeLabel="KEY RULE"
          title="01"
          subtitle="Core definition"
        />

        {/* Beat 4b/5: Climax "WHO IS NOT AVAILABLE." (f=254..306) */}
        <DisplayHeadlineBehind
          lines={[
            [{ text: "Who is ", italic: true }, { text: "NOT" }],
            [{ text: "AVAILABLE." }],
          ]}
          top={210}
          fontSize={122}
          startFrame={254}
          endFrame={SHREYA_REEL_DURATION + 2}
        />
      </div>

      {/* LAYER 20: Pre-cut RGBA Shreya Foreground (overlaps headlines & cards cleanly!) */}
      <div style={{ position: "absolute", inset: 0, zIndex: 20 }}>
        <ShreyaForeground />
      </div>

      {/* LAYER 30: Foreground Crisp Crimson Pill Badges & Synchronized Captions */}
      <div style={{ position: "absolute", inset: 0, zIndex: 30 }}>
        <RedPillBadge
          label="SHREYA"
          x={190}
          y={735}
          startFrame={39}
          endFrame={58}
          dotMatrix
          rotateDeg={-3}
          fontSize={32}
        />
        <RedPillBadge
          label="TODAY'S TOPIC"
          x={840}
          y={715}
          startFrame={68}
          endFrame={104}
          rotateDeg={2.5}
          fontSize={24}
        />
        <RedPillBadge
          label="VS"
          x={205}
          y={455}
          startFrame={149}
          endFrame={188}
          dotMatrix
          rotateDeg={-6}
          fontSize={38}
        />
        <RedPillBadge
          label="ABSENT FATHER"
          x={840}
          y={740}
          startFrame={256}
          endFrame={SHREYA_REEL_DURATION}
          dotMatrix
          fontSize={24}
          rotateDeg={3}
        />

        {showCaptions && <StudioBottomCaption />}
      </div>

      {/* Subtle climax crimson flash pulse */}
      {climaxFlash > 0 && (
        <AbsoluteFill
          style={{
            backgroundColor: `rgba(227, 15, 15, ${climaxFlash})`,
            pointerEvents: "none",
            zIndex: 40,
          }}
        />
      )}
    </AbsoluteFill>
  );
};
