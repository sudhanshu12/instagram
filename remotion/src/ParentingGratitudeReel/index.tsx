import React from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  interpolate,
  Sequence,
  spring,
  staticFile,
  Track,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  BlendedPersonLayer,
  CrimsonHalftoneWipe,
  DarkPillarCard,
  HalftoneDotRing,
  HalftoneEdgeStrip,
  RedAccentPixels,
  REF_PALETTE,
  RefHeroTitle,
  StudioCaptionPill,
  StudioWhiteBg,
  TiltedPhotoCard,
} from "./components";
import { IMPACT_DISPLAY, MONO_TAG, SANS_CLEAN } from "./fonts";
import { BedtimeWindowSvg } from "./illustrations";

export const PARENTING_REEL_FPS = 30;
export const PARENTING_REEL_DURATION = 2340; // 78.0s @ 30fps

export interface ParentingGratitudeProps {
  readonly showCaptions?: boolean;
}

interface CaptionCue {
  readonly startSec: number;
  readonly endSec: number;
  readonly text: string;
}

const CAPTIONS: ReadonlyArray<CaptionCue> = [
  { startSec: 0.0, endSec: 2.6, text: "Aapka bachcha aaj raat kya soch ke soyega," },
  { startSec: 2.6, endSec: 5.4, text: "yeh aapke haath mein hai." },
  {
    startSec: 5.4,
    endSec: 9.1,
    text: "Sone se pehle use yeh 3 baatein zaroor sikhayein:",
  },
  { startSec: 9.1, endSec: 11.4, text: "Pehla — Gratitude." },
  { startSec: 11.4, endSec: 14.3, text: "Sone se pehle usse ek sawal poochhein:" },
  {
    startSec: 14.3,
    endSec: 17.5,
    text: "'Aaj tumhare din ki sabse acchi baat kya thi?'",
  },
  {
    startSec: 17.5,
    endSec: 21.1,
    text: "Use chhoti-chhoti khushiyon ki qadar karna sikhayein.",
  },
  { startSec: 21.1, endSec: 24.0, text: "Doosra point hai — Kindness." },
  {
    startSec: 24.0,
    endSec: 27.6,
    text: "Kisi ki help karna, share karna, pyaar se baat karna —",
  },
  { startSec: 27.6, endSec: 29.9, text: "yeh kamzori nahi, taaqat hai." },
  {
    startSec: 29.9,
    endSec: 34.8,
    text: "Ek din koi bachcha akele baitha hoga, aur aapka bachcha",
  },
  {
    startSec: 34.8,
    endSec: 39.2,
    text: "uske paas jaake baithega — kyunki yeh aapne sikhaya tha.",
  },
  { startSec: 39.2, endSec: 42.6, text: "Teesra point hai — Self-Confidence." },
  {
    startSec: 42.6,
    endSec: 46.2,
    text: "Roz batayein: galti karna buri baat nahi hai.",
  },
  {
    startSec: 46.2,
    endSec: 49.1,
    text: "Hum galtiyon se hi seekhte hain — guilt-free try karo.",
  },
  {
    startSec: 49.1,
    endSec: 54.0,
    text: "Jis bachche ko pata ho galti se kuch nahi bigadta,",
  },
  {
    startSec: 54.0,
    endSec: 59.1,
    text: "woh bada hokar kabhi naya try karna nahi chhodta.",
  },
  { startSec: 59.1, endSec: 62.6, text: "Bedtime sirf sone ka time nahi hai —" },
  {
    startSec: 62.6,
    endSec: 66.6,
    text: "yeh woh 5 minute hain jab bachche ka dil sabse khula hota hai.",
  },
  {
    startSec: 66.6,
    endSec: 72.2,
    text: "Jo baat aaj raat dil mein bitha denge, kal uski zindagi banegi.",
  },
  {
    startSec: 72.2,
    endSec: 78.0,
    text: "Toh aaj raat hi yeh 3 baatein zaroor sikhayein.",
  },
];

const WIPE_FRAMES = [162, 276, 426, 633, 894, 1176, 1470, 1773, 1995] as const;

const SFX_CUES: ReadonlyArray<{ readonly frame: number; readonly file: string; readonly vol: number }> = [
  { frame: 158, file: "sfx/whoosh-short.mp3", vol: 0.16 },
  { frame: 175, file: "sfx/pop.mp3", vol: 0.18 },
  { frame: 205, file: "sfx/pop.mp3", vol: 0.18 },
  { frame: 235, file: "sfx/pop.mp3", vol: 0.18 },
  { frame: 274, file: "sfx/whoosh-short.mp3", vol: 0.14 },
  { frame: 424, file: "sfx/chime.mp3", vol: 0.18 },
  { frame: 631, file: "sfx/whoosh-short.mp3", vol: 0.14 },
  { frame: 892, file: "sfx/chime.mp3", vol: 0.18 },
  { frame: 1174, file: "sfx/whoosh-short.mp3", vol: 0.14 },
  { frame: 1468, file: "sfx/chime.mp3", vol: 0.18 },
  { frame: 1771, file: "sfx/whoosh-short.mp3", vol: 0.16 },
  { frame: 1993, file: "sfx/chime.mp3", vol: 0.2 },
];

const TagBadge: React.FC<{
  readonly text: string;
  readonly variant?: "dark" | "crimson";
  readonly delay?: number;
}> = ({ text, variant = "dark", delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({
    frame: Math.max(0, frame - delay),
    fps,
    config: { damping: 14, stiffness: 200 },
  });

  return (
      <div
        style={{
          backgroundColor:
            variant === "crimson" ? REF_PALETTE.crimson : REF_PALETTE.darkCard,
          color: variant === "crimson" ? "#141414" : "#FFFFFF",
          border: variant === "crimson" ? "2px solid #141414" : "none",
          fontFamily: SANS_CLEAN,
          fontWeight: 700,
          fontSize: 25,
          padding: "10px 22px",
          borderRadius: 999,
          letterSpacing: "-0.01em",
          boxShadow:
            variant === "crimson"
              ? "0 12px 26px rgba(245, 183, 0, 0.30)"
              : "0 10px 24px rgba(0, 0, 0, 0.16)",
          scale: `${interpolate(pop, [0, 1], [0.8, 1])}`,
          opacity: interpolate(Math.max(0, frame - delay), [0, 6], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        {text}
      </div>
  );
};

const ActionTakeawayCard: React.FC<{
  readonly tag: string;
  readonly prompt: string;
  readonly delay?: number;
}> = ({ tag, prompt, delay = 18 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({
    frame: Math.max(0, frame - delay),
    fps,
    config: { damping: 15, stiffness: 185 },
  });

  return (
    <div
      style={{
        width: 720,
        backgroundColor: "#FFFFFF",
        borderRadius: 22,
        padding: "18px 26px",
        border: `2px solid ${REF_PALETTE.polaroidBorder}`,
        borderLeft: `8px solid ${REF_PALETTE.crimson}`,
        boxShadow: "0 18px 40px rgba(0,0,0,0.09)",
        display: "flex",
        flexDirection: "column",
        gap: 6,
        scale: `${interpolate(pop, [0, 1], [0.9, 1])}`,
        translate: `0px ${interpolate(pop, [0, 1], [20, 0])}px`,
        opacity: interpolate(Math.max(0, frame - delay), [0, 8], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      <div
        style={{
          fontFamily: MONO_TAG,
          fontWeight: 700,
          fontSize: 17,
          letterSpacing: "0.08em",
          color: REF_PALETTE.crimsonBright,
          backgroundColor: REF_PALETTE.darkCard,
          alignSelf: "flex-start",
          padding: "4px 12px",
          borderRadius: 8,
        }}
      >
        {tag}
      </div>
      <div
        style={{
          fontFamily: SANS_CLEAN,
          fontWeight: 700,
          fontSize: 27,
          lineHeight: 1.28,
          color: REF_PALETTE.ink,
          letterSpacing: "-0.02em",
        }}
      >
        {prompt}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Scene 1: 0.0s–5.4s (Person Blended + Hook Title Above Head)
// ---------------------------------------------------------------------------
const HookPersonScene: React.FC = () => {
  return (
    <AbsoluteFill>
      <StudioWhiteBg />
      <HalftoneEdgeStrip side="left" />
      <HalftoneDotRing cx={540} cy={490} size={740} />
      <RedAccentPixels />

      <div
        style={{
          position: "absolute",
          top: 215,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 16,
          zIndex: 35,
        }}
      >
        <div
          style={{
            fontFamily: MONO_TAG,
            fontWeight: 700,
            fontSize: 20,
            letterSpacing: "0.14em",
            color: REF_PALETTE.crimsonBright,
            backgroundColor: REF_PALETTE.darkCard,
            padding: "6px 16px",
            borderRadius: 999,
          }}
        >
          {"// NIGHTLY PARENTING HABIT"}
        </div>

        <RefHeroTitle
          leadText="Aapke haath mein hai"
          impactText="AAJ RAAT KI SOCH"
          subText="Jo aaj soyega soch kar, kal wahi banega"
          impactSize={94}
          showCursor
        />
      </div>

      <BlendedPersonLayer
        trimBefore={0}
        topOffsetPx={235}
        fadeStartPx={530}
        fadeEndPx={775}
      />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 2: 5.4s–9.2s (Full Studio Graphics — 3 Dark Pillar Overview)
// ---------------------------------------------------------------------------
const ThreePillarsOverviewScene: React.FC = () => {
  return (
    <AbsoluteFill>
      <StudioWhiteBg />
      <HalftoneEdgeStrip side="right" />
      <HalftoneDotRing cx={540} cy={1120} size={920} />
      <RedAccentPixels />

      <div
        style={{
          position: "absolute",
          top: 205,
          left: 0,
          right: 0,
          zIndex: 35,
        }}
      >
        <RefHeroTitle
          leadText="Sone se pehle zaroor sikhayein"
          impactText="3 BEDTIME BAATEIN"
          impactSize={92}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 445,
          left: 72,
          right: 72,
          display: "flex",
          flexDirection: "column",
          gap: 24,
          zIndex: 30,
        }}
      >
        <DarkPillarCard
          num="01"
          title="GRATITUDE"
          subtitle="Chhoti khushiyon ki qadar aur shukr karna"
          imageSrc="parenting-reel/img-gratitude.jpg"
          delayFrames={4}
          active
        />
        <DarkPillarCard
          num="02"
          title="KINDNESS"
          subtitle="Madad, sharing aur pyaar se pesh aana"
          imageSrc="parenting-reel/img-kindness.jpg"
          delayFrames={18}
        />
        <DarkPillarCard
          num="03"
          title="SELF-CONFIDENCE"
          subtitle="Galti se darna nahi, koshish se seekhna"
          imageSrc="parenting-reel/img-confidence.jpg"
          delayFrames={32}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 3: 9.2s–14.2s (Point 01 Gratitude — Blended Speaker + Question Above)
// ---------------------------------------------------------------------------
const GratitudePersonScene: React.FC = () => {
  return (
    <AbsoluteFill>
      <StudioWhiteBg />
      <HalftoneEdgeStrip side="left" />
      <HalftoneDotRing cx={540} cy={470} size={720} />

      <div
        style={{
          position: "absolute",
          top: 210,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 18,
          zIndex: 35,
        }}
      >
        <RefHeroTitle
          leadText="PEHLA POINT // 01"
          impactText="GRATITUDE"
          impactSize={114}
        />
        <TagBadge
          text="Ek sawal: 'Aaj sabse acchi baat kya thi?'"
          variant="crimson"
          delay={16}
        />
      </div>

      <BlendedPersonLayer
        trimBefore={276}
        topOffsetPx={235}
        fadeStartPx={530}
        fadeEndPx={775}
      />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 4: 14.2s–21.1s (Point 01 Gratitude — Storybook Illustration Card)
// ---------------------------------------------------------------------------
const GratitudeStoryScene: React.FC = () => {
  return (
    <AbsoluteFill>
      <StudioWhiteBg />
      <HalftoneEdgeStrip side="right" />
      <HalftoneDotRing cx={540} cy={1040} size={880} />
      <RedAccentPixels />

      <div
        style={{
          position: "absolute",
          top: 210,
          left: 0,
          right: 0,
          zIndex: 35,
        }}
      >
        <RefHeroTitle
          leadText="Har din ki ek acchi yaad"
          impactText="CHHOTI KHUSHIYAN"
          subText="Jab shukr aadat banta hai, sukoon khud aata hai"
          impactSize={90}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 525,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 28,
          zIndex: 30,
        }}
      >
        <TiltedPhotoCard
          imageSrc="parenting-reel/img-gratitude.jpg"
          tag="// BEDTIME CONVERSATION"
          caption="'Aaj din ki sabse acchi baat kya thi?'"
          badgeText="01"
          rotateDeg={-2.5}
          width={680}
          height={680}
        />

        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
          <TagBadge text="Shukrguzaari" variant="dark" delay={24} />
          <TagBadge text="Chhoti Jeet" variant="crimson" delay={36} />
          <TagBadge text="Peaceful Sleep" variant="dark" delay={48} />
        </div>

        <ActionTakeawayCard
          tag="TONIGHT'S QUESTION // 01"
          prompt="Sone se pehle poochhein: 'Aaj tumhari sabse favourite moment kaunsi thi?'"
          delay={34}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 5: 21.1s–29.8s (Point 02 Kindness — Blended Speaker + Action Chips)
// ---------------------------------------------------------------------------
const KindnessPersonScene: React.FC = () => {
  return (
    <AbsoluteFill>
      <StudioWhiteBg />
      <HalftoneEdgeStrip side="left" />
      <HalftoneDotRing cx={540} cy={460} size={740} />
      <RedAccentPixels />

      <div
        style={{
          position: "absolute",
          top: 205,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
          zIndex: 35,
        }}
      >
        <RefHeroTitle
          leadText="DOOSRA POINT // 02"
          impactText="KINDNESS"
          impactSize={112}
        />

        <div
          style={{
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            justifyContent: "center",
            paddingLeft: 60,
            paddingRight: 60,
          }}
        >
          <TagBadge text="Help Karna" variant="dark" delay={14} />
          <TagBadge text="Share Karna" variant="dark" delay={28} />
          <TagBadge text="Pyaar Se Baat" variant="dark" delay={42} />
        </div>

        <TagBadge text="Kamzori nahi — TAAQAT hai" variant="crimson" delay={65} />
      </div>

      <BlendedPersonLayer
        trimBefore={633}
        topOffsetPx={235}
        fadeStartPx={530}
        fadeEndPx={775}
        scale={1.03}
      />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 6: 29.8s–39.2s (Point 02 Kindness — Bench Story Illustration)
// ---------------------------------------------------------------------------
const KindnessStoryScene: React.FC = () => {
  return (
    <AbsoluteFill>
      <StudioWhiteBg />
      <HalftoneEdgeStrip side="right" />
      <HalftoneDotRing cx={540} cy={1040} size={880} />
      <RedAccentPixels />

      <div
        style={{
          position: "absolute",
          top: 210,
          left: 0,
          right: 0,
          zIndex: 35,
        }}
      >
        <RefHeroTitle
          leadText="Kyunki yeh aapne sikhaya tha"
          impactText="REAL KINDNESS"
          subText="Jab koi akela hoga, aapka bachcha uske saath baithega"
          impactSize={96}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 525,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 26,
          zIndex: 30,
        }}
      >
        <TiltedPhotoCard
          imageSrc="parenting-reel/img-kindness.jpg"
          tag="// SCHOOLYARD MOMENT"
          caption="Ek chhoti si muskaan kisi ka din badal deti hai"
          badgeText="02"
          rotateDeg={2}
          width={680}
          height={680}
        />

        <div style={{ display: "flex", gap: 14, justifyContent: "center" }}>
          <TagBadge text="Empathy" variant="crimson" delay={20} />
          <TagBadge text="True Strength" variant="dark" delay={36} />
        </div>

        <ActionTakeawayCard
          tag="TONIGHT'S REMINDER // 02"
          prompt="Kisi ki help karna ya apni cheez share karna kamzori nahi, asli taaqat hai."
          delay={30}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 7: 39.2s–49.0s (Point 03 Self-Confidence — Blended Speaker)
// ---------------------------------------------------------------------------
const ConfidencePersonScene: React.FC = () => {
  return (
    <AbsoluteFill>
      <StudioWhiteBg />
      <HalftoneEdgeStrip side="left" />
      <HalftoneDotRing cx={540} cy={475} size={730} />

      <div
        style={{
          position: "absolute",
          top: 205,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
          zIndex: 35,
        }}
      >
        <RefHeroTitle
          leadText="TEESRA POINT // 03"
          impactText="SELF-CONFIDENCE"
          impactSize={86}
        />

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
          <TagBadge text="Mistakes = Learning" variant="dark" delay={18} />
          <TagBadge text="Guilt-Free Try" variant="crimson" delay={44} />
        </div>
      </div>

      <BlendedPersonLayer
        trimBefore={1176}
        topOffsetPx={235}
        fadeStartPx={530}
        fadeEndPx={775}
      />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 8: 49.0s–59.1s (Point 03 Self-Confidence — Growth Illustration)
// ---------------------------------------------------------------------------
const ConfidenceStoryScene: React.FC = () => {
  return (
    <AbsoluteFill>
      <StudioWhiteBg />
      <HalftoneEdgeStrip side="right" />
      <HalftoneDotRing cx={540} cy={1040} size={880} />
      <RedAccentPixels />

      <div
        style={{
          position: "absolute",
          top: 210,
          left: 0,
          right: 0,
          zIndex: 35,
        }}
      >
        <RefHeroTitle
          leadText="Galtiyon se seekhne waala bachcha"
          impactText="NEVER STOPS TRYING"
          subText="Nayi koshish hi kal ka confidence banti hai"
          impactSize={82}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 525,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 26,
          zIndex: 30,
        }}
      >
        <TiltedPhotoCard
          imageSrc="parenting-reel/img-confidence.jpg"
          tag="// FEARLESS GROWTH"
          caption="Galti se nahi, koshish se seekhna"
          badgeText="03"
          rotateDeg={-2}
          width={680}
          height={680}
        />

        <div style={{ display: "flex", gap: 14, justifyContent: "center" }}>
          <TagBadge text="Try Without Fear" variant="crimson" delay={18} />
          <TagBadge text="Resilience" variant="dark" delay={34} />
        </div>

        <ActionTakeawayCard
          tag="TONIGHT'S MINDSET // 03"
          prompt="Galti karne se kuch nahi bigadta — har galti ek naya lesson sikhaati hai."
          delay={28}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 9: 59.1s–66.5s (5-Minute Golden Bedtime Window — Animated Graphic)
// ---------------------------------------------------------------------------
const GoldenFiveMinutesScene: React.FC = () => {
  return (
    <AbsoluteFill>
      <StudioWhiteBg />
      <HalftoneEdgeStrip side="left" />
      <HalftoneDotRing cx={540} cy={980} size={880} />
      <RedAccentPixels />

      <div
        style={{
          position: "absolute",
          top: 210,
          left: 0,
          right: 0,
          zIndex: 35,
        }}
      >
        <RefHeroTitle
          leadText="Sirf sone ka waqt nahi"
          impactText="GOLDEN 5 MINUTES"
          subText="Jab bachche ka dil sabse zyada khula hota hai"
          impactSize={88}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 525,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 28,
          zIndex: 30,
        }}
      >
        <TiltedPhotoCard
          tag="// NIGHTLY CONNECTION"
          caption="5 minute jo poori zindagi badal sakte hain"
          badgeText="5 MIN"
          rotateDeg={0}
          width={680}
          height={590}
        >
          <BedtimeWindowSvg />
        </TiltedPhotoCard>

        <div style={{ display: "flex", gap: 14, justifyContent: "center" }}>
          <TagBadge text="Open Heart Window" variant="crimson" delay={16} />
          <TagBadge text="Lifelong Values" variant="dark" delay={30} />
        </div>

        <ActionTakeawayCard
          tag="THE GOLDEN 5 MINUTES"
          prompt="Bedtime par bachche ka dil sabse khula hota hai — bina lecture ke pyaar se baat karein."
          delay={24}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 10: 66.5s–78.0s (Outro — Blended Speaker Close-Up + 3-Baatein Recap)
// ---------------------------------------------------------------------------
const OutroRecapScene: React.FC = () => {
  return (
    <AbsoluteFill>
      <StudioWhiteBg />
      <HalftoneEdgeStrip side="right" />
      <HalftoneDotRing cx={540} cy={470} size={740} />
      <RedAccentPixels />

      <div
        style={{
          position: "absolute",
          top: 205,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
          zIndex: 35,
        }}
      >
        <RefHeroTitle
          leadText="Aaj raat ki seekh = Kal ki zindagi"
          impactText="AAJ RAAT SE SHURU"
          impactSize={82}
          showCursor
        />

        <div
          style={{
            display: "flex",
            gap: 10,
            flexWrap: "wrap",
            justifyContent: "center",
            paddingLeft: 52,
            paddingRight: 52,
          }}
        >
          <TagBadge text="01 Gratitude" variant="dark" delay={14} />
          <TagBadge text="02 Kindness" variant="dark" delay={30} />
          <TagBadge text="03 Confidence" variant="crimson" delay={46} />
        </div>

        <div
          style={{
            fontFamily: IMPACT_DISPLAY,
            fontSize: 32,
            color: REF_PALETTE.ink,
            letterSpacing: "0.04em",
            marginTop: 4,
          }}
        >
          SAVE & SHARE WITH A PARENT
        </div>
      </div>

      <BlendedPersonLayer
        trimBefore={1995}
        topOffsetPx={235}
        fadeStartPx={530}
        fadeEndPx={775}
        scale={1.06}
        transformOrigin="50% 42%"
      />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Master Composition: ParentingGratitudeReel
// ---------------------------------------------------------------------------
export const ParentingGratitudeReel: React.FC<ParentingGratitudeProps> = ({
  showCaptions = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  const activeCaption =
    CAPTIONS.find((c) => currentSec >= c.startSec && currentSec < c.endSec)
      ?.text ?? "";

  return (
    <AbsoluteFill style={{ backgroundColor: REF_PALETTE.bgTop }}>
      <Track name="Master Voiceover">
        <Audio src={staticFile("parenting-reel/gratitude.m4v")} />
      </Track>

      <Track name="Sound Effects">
        {SFX_CUES.map((sfx, idx) => (
          <Sequence
            key={`${sfx.file}-${sfx.frame}-${idx}`}
            from={sfx.frame}
            durationInFrames={45}
          >
            <Audio src={staticFile(sfx.file)} volume={sfx.vol} />
          </Sequence>
        ))}
      </Track>

      <Track name="Visual Timeline">
        <Sequence name="01 Hook Person" durationInFrames={162}>
          <HookPersonScene />
        </Sequence>
        <Sequence name="02 Three Pillars" from={162} durationInFrames={114}>
          <ThreePillarsOverviewScene />
        </Sequence>
        <Sequence name="03 Gratitude Person" from={276} durationInFrames={150}>
          <GratitudePersonScene />
        </Sequence>
        <Sequence name="04 Gratitude Story" from={426} durationInFrames={207}>
          <GratitudeStoryScene />
        </Sequence>
        <Sequence name="05 Kindness Person" from={633} durationInFrames={261}>
          <KindnessPersonScene />
        </Sequence>
        <Sequence name="06 Kindness Story" from={894} durationInFrames={282}>
          <KindnessStoryScene />
        </Sequence>
        <Sequence name="07 Confidence Person" from={1176} durationInFrames={294}>
          <ConfidencePersonScene />
        </Sequence>
        <Sequence name="08 Confidence Story" from={1470} durationInFrames={303}>
          <ConfidenceStoryScene />
        </Sequence>
        <Sequence name="09 Golden 5 Minutes" from={1773} durationInFrames={222}>
          <GoldenFiveMinutesScene />
        </Sequence>
        <Sequence name="10 Outro Recap" from={1995} durationInFrames={345}>
          <OutroRecapScene />
        </Sequence>
      </Track>

      <CrimsonHalftoneWipe triggerFrames={WIPE_FRAMES} />

      {showCaptions && <StudioCaptionPill text={activeCaption} />}
    </AbsoluteFill>
  );
};
