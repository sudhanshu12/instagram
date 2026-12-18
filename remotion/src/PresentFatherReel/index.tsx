import React from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Sequence,
  staticFile,
  Track,
} from "remotion";
import {
  CenterKineticCaption,
  FloatingCornerPhoto,
  FullBleedSpeaker,
  GlassCalloutPill,
  GlossyParentingBadge,
  KineticHeroLockup,
  RecapGlassStack,
  StoryBeatShowcase,
  WhipPanBlurOverlay,
  type WordTiming,
} from "./components";

export const FATHER_REEL_FPS = 30;
export const FATHER_REEL_DURATION = 2917; // 97.23s @ 30fps

export interface PresentFatherReelProps {
  readonly showCaptions?: boolean;
}

const WHIP_PAN_FRAMES = [336, 774, 1170, 1504, 1976, 2475, 2722] as const;

const SFX_CUES: ReadonlyArray<{
  readonly frame: number;
  readonly file: string;
  readonly vol: number;
}> = [
  { frame: 52, file: "sfx/pop.mp3", vol: 0.16 },
  { frame: 112, file: "sfx/click-soft.mp3", vol: 0.16 },
  { frame: 334, file: "sfx/whoosh-short.mp3", vol: 0.22 },
  { frame: 354, file: "sfx/pop.mp3", vol: 0.18 },
  { frame: 440, file: "sfx/chime.mp3", vol: 0.18 },
  { frame: 635, file: "sfx/pop.mp3", vol: 0.17 },
  { frame: 700, file: "sfx/pop.mp3", vol: 0.18 },
  { frame: 772, file: "sfx/whoosh-short.mp3", vol: 0.22 },
  { frame: 1168, file: "sfx/whoosh-short.mp3", vol: 0.22 },
  { frame: 1272, file: "sfx/pop.mp3", vol: 0.16 },
  { frame: 1302, file: "sfx/pop.mp3", vol: 0.16 },
  { frame: 1502, file: "sfx/chime.mp3", vol: 0.18 },
  { frame: 1516, file: "sfx/pop.mp3", vol: 0.15 },
  { frame: 1540, file: "sfx/pop.mp3", vol: 0.15 },
  { frame: 1588, file: "sfx/pop.mp3", vol: 0.15 },
  { frame: 1974, file: "sfx/whoosh-short.mp3", vol: 0.22 },
  { frame: 2124, file: "sfx/click-soft.mp3", vol: 0.16 },
  { frame: 2473, file: "sfx/whoosh-cinematic.mp3", vol: 0.22 },
  { frame: 2608, file: "sfx/chime.mp3", vol: 0.18 },
  { frame: 2720, file: "sfx/whoosh-short.mp3", vol: 0.20 },
  { frame: 2835, file: "sfx/sparkle.mp3", vol: 0.18 },
];

// Word-level synced captions (relative to each Sequence's local clock)
const HOOK_QUESTION_WORDS: ReadonlyArray<WordTiming> = [
  { text: "Papa,", startSec: 0.0, endSec: 0.7 },
  { text: "aap", startSec: 0.7, endSec: 0.85 },
  { text: "mere", startSec: 0.85, endSec: 1.1 },
  { text: "saath", startSec: 1.1, endSec: 1.3 },
  { text: "rehte", startSec: 1.3, endSec: 1.75 },
  { text: "toh ho,", startSec: 1.75, endSec: 2.05 },
  { text: "par", startSec: 2.3, endSec: 2.5 },
  { text: "mere saath", startSec: 2.5, endSec: 3.0 },
  { text: "hote", startSec: 3.0, endSec: 3.45 },
  { text: "KAM HO.", startSec: 3.45, endSec: 3.85, accent: "magenta" },
  { text: "Yeh", startSec: 3.85, endSec: 4.75 },
  { text: "sawal", startSec: 4.75, endSec: 5.05 },
  { text: "aksar", startSec: 5.05, endSec: 5.5 },
  { text: "bachcha", startSec: 5.5, endSec: 5.9, accent: "yellow" },
  { text: "apne", startSec: 5.9, endSec: 6.2 },
  { text: "papa se", startSec: 6.2, endSec: 6.65 },
  { text: "poochhna", startSec: 6.65, endSec: 7.2 },
  { text: "chahta hoga.", startSec: 7.2, endSec: 7.8 },
];

const SIGN1_STORY_WORDS: ReadonlyArray<WordTiming> = [
  { text: "Bachcha", startSec: 0.0, endSec: 0.6 },
  { text: "apni", startSec: 0.6, endSec: 0.85 },
  { text: "chhoti si", startSec: 0.85, endSec: 1.35 },
  { text: "jeet", startSec: 1.35, endSec: 1.7, accent: "yellow" },
  { text: "leke", startSec: 1.7, endSec: 1.95 },
  { text: "aata hai —", startSec: 1.95, endSec: 2.35 },
];

const SIGN1_OPTIONS_WORDS: ReadonlyArray<WordTiming> = [
  { text: "Papa ke", startSec: 0.0, endSec: 0.55 },
  { text: "paas", startSec: 0.55, endSec: 0.75 },
  { text: "sirf", startSec: 0.75, endSec: 1.0 },
  { text: "DO OPTION", startSec: 1.0, endSec: 1.9, accent: "yellow" },
  { text: "hote hain:", startSec: 1.9, endSec: 2.25 },
  { text: "'Haan beta,", startSec: 2.3, endSec: 3.1 },
  { text: "baad mein'", startSec: 3.1, endSec: 4.4 },
  { text: "ya phone", startSec: 4.4, endSec: 4.9 },
  { text: "rakh ke", startSec: 4.9, endSec: 5.25 },
  { text: "kehna:", startSec: 5.25, endSec: 5.55 },
  { text: "'Beta", startSec: 5.55, endSec: 6.05, accent: "magenta" },
  { text: "DIKHAO!'", startSec: 6.05, endSec: 6.8, accent: "yellow" },
];

const SIGN1_OUTCOME_WORDS: ReadonlyArray<WordTiming> = [
  { text: "Ek line", startSec: 0.35, endSec: 0.95 },
  { text: "mein kaafi", startSec: 0.95, endSec: 1.45 },
  { text: "FARQ", startSec: 1.45, endSec: 1.75, accent: "yellow" },
  { text: "hota hai:", startSec: 1.75, endSec: 2.2 },
  { text: "ya toh", startSec: 2.5, endSec: 2.9 },
  { text: "bachcha", startSec: 2.9, endSec: 3.3 },
  { text: "baatein", startSec: 3.3, endSec: 3.9 },
  { text: "SHARE", startSec: 3.9, endSec: 4.6, accent: "yellow" },
  { text: "kar leta hai,", startSec: 4.6, endSec: 5.4 },
  { text: "ya apni", startSec: 5.7, endSec: 6.1 },
  { text: "baatein", startSec: 6.1, endSec: 6.4 },
  { text: "CHHUPANE", startSec: 6.4, endSec: 6.9, accent: "magenta" },
  { text: "lagta hai.", startSec: 6.9, endSec: 7.35 },
];

const SIGN2_REELS_WORDS: ReadonlyArray<WordTiming> = [
  { text: "Reels mein", startSec: 0.0, endSec: 0.65 },
  { text: "dikhate hain:", startSec: 0.65, endSec: 1.3 },
  { text: "Papa ne", startSec: 1.3, endSec: 1.75 },
  { text: "CYCLE DI,", startSec: 1.75, endSec: 2.55, accent: "yellow" },
  { text: "Papa ne", startSec: 2.6, endSec: 3.35 },
  { text: "TRIP", startSec: 3.35, endSec: 3.85, accent: "magenta" },
  { text: "karwayi...", startSec: 3.85, endSec: 4.8 },
];

const SIGN2_DAILY_WORDS: ReadonlyArray<WordTiming> = [
  { text: "subah ka", startSec: 0.0, endSec: 0.9 },
  { text: "TIFFIN,", startSec: 0.9, endSec: 1.35, accent: "yellow" },
  { text: "HOMEWORK", startSec: 1.35, endSec: 1.85, accent: "magenta" },
  { text: "waali shaam,", startSec: 1.85, endSec: 2.65 },
  { text: "aur raat ki", startSec: 2.65, endSec: 3.75 },
  { text: "KAHAANI.", startSec: 3.75, endSec: 4.35, accent: "yellow" },
];

const SIGN2_PAYOFF_WORDS: ReadonlyArray<WordTiming> = [
  { text: "Bachcha", startSec: 0.0, endSec: 0.65 },
  { text: "bada hoke", startSec: 0.65, endSec: 1.1 },
  { text: "yeh nahi", startSec: 1.1, endSec: 1.5 },
  { text: "kahega ki", startSec: 1.5, endSec: 2.15 },
  { text: "papa ne", startSec: 2.15, endSec: 2.8 },
  { text: "yeh dilaya tha —", startSec: 2.8, endSec: 3.8 },
  { text: "woh kahega", startSec: 3.8, endSec: 5.1 },
  { text: "mere papa", startSec: 5.1, endSec: 6.1 },
  { text: "ROZ", startSec: 6.1, endSec: 6.55, accent: "yellow" },
  { text: "MERE SAATH", startSec: 6.55, endSec: 7.15, accent: "magenta" },
  { text: "the.", startSec: 7.15, endSec: 7.4 },
];

const SIGN3_BEHAVIOUR_WORDS: ReadonlyArray<WordTiming> = [
  { text: "Jab bachcha", startSec: 0.0, endSec: 0.95 },
  { text: "GUSSA,", startSec: 0.95, endSec: 2.1, accent: "magenta" },
  { text: "RONA,", startSec: 2.1, endSec: 3.0, accent: "yellow" },
  { text: "ZID karta hai,", startSec: 3.0, endSec: 3.95, accent: "magenta" },
  { text: "sabse pehle", startSec: 3.95, endSec: 5.0 },
  { text: "hum uska", startSec: 5.0, endSec: 5.65 },
  { text: "behaviour", startSec: 5.65, endSec: 6.3, accent: "yellow" },
  { text: "dekhte hain.", startSec: 6.3, endSec: 6.85 },
];

const RECAP_WORDS: ReadonlyArray<WordTiming> = [
  { text: "us papa ko", startSec: 0.4, endSec: 1.2 },
  { text: "bachcha", startSec: 1.2, endSec: 1.6 },
  { text: "KABHI NAHI", startSec: 1.6, endSec: 2.4, accent: "yellow" },
  { text: "BHOOLTA.", startSec: 2.4, endSec: 3.2, accent: "magenta" },
];

export const PresentFatherReel: React.FC<PresentFatherReelProps> = ({
  showCaptions = true,
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0D0D10" }}>
      {/* Continuous Master Audio Track */}
      <Track name="Master Voiceover">
        <Audio src={staticFile("parenting-father/father.m4v")} />
      </Track>

      {/* Motion-Matched SFX Track */}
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

      {/* Visual Beats Track — Full-bleed speaker + reference-matched kinetic typography + parenting elements */}
      <Track name="Visual Timeline">
        {/* 01: Hook — "3 signs that you are emotionally present" (0.00s - 3.40s) */}
        <Sequence name="01 Hook Lockup" durationInFrames={102}>
          <FullBleedSpeaker trimBefore={0} zoomFrom={1.0} zoomTo={1.07} />
          <KineticHeroLockup
            topPx={1255}
            lines={[
              [
                { text: "3", color: "magenta", size: 132, delay: 0 },
                { text: "SIGNS", color: "white", size: 94, delay: 4 },
              ],
              [
                { text: "emotionally", color: "white", size: 48, italic: true, delay: 24 },
              ],
              [
                { text: "PRESENT", color: "yellow", size: 112, delay: 46 },
              ],
              [
                { text: "FATHER", color: "white", size: 78, delay: 64 },
              ],
            ]}
          />
          <GlossyParentingBadge
            kind="heart"
            x={850}
            y={540}
            size={118}
            rotateDeg={8}
            delay={50}
          />
        </Sequence>

        {/* 02: Child's Question — "Papa aap mere saath rehte toh ho..." (3.40s - 11.20s) */}
        <Sequence name="02 Child Question" from={102} durationInFrames={234}>
          <FullBleedSpeaker trimBefore={102} zoomFrom={1.10} zoomTo={1.04} />
          {showCaptions && (
            <CenterKineticCaption words={HOOK_QUESTION_WORDS} topPx={1355} fontSize={58} />
          )}
          <div
            style={{
              position: "absolute",
              top: 1205,
              left: 36,
              right: 36,
              display: "flex",
              justifyContent: "space-between",
              zIndex: 35,
              pointerEvents: "none",
            }}
          >
            <GlassCalloutPill
              label="PRESENCE"
              text="Saath rehte ho..."
              delay={12}
              rotateDeg={-2.5}
            />
            <GlassCalloutPill
              label="REALITY"
              text="Par hote kam ho"
              accent="magenta"
              delay={68}
              rotateDeg={2.5}
            />
          </div>
          <FloatingCornerPhoto
            imageSrc="parenting-father/img-notice.jpg"
            tag="// A CHILD'S QUESTION"
            x={42}
            y={185}
            size={285}
            rotateDeg={-3}
            delay={112}
          />
        </Sequence>

        {/* 03: Sign 01 Intro — "Pehla — He notices the little things" (11.20s - 14.73s) */}
        <Sequence name="03 Sign 01 Intro" from={336} durationInFrames={106}>
          <FullBleedSpeaker trimBefore={336} zoomFrom={1.02} zoomTo={1.13} />
          <KineticHeroLockup
            topPx={1275}
            lines={[
              [{ text: "SIGN 01", color: "magenta", size: 84, delay: 0 }],
              [{ text: "he notices the", color: "white", size: 46, italic: true, delay: 14 }],
              [{ text: "LITTLE THINGS", color: "yellow", size: 96, delay: 32 }],
            ]}
          />
          <GlossyParentingBadge
            kind="drawing"
            x={64}
            y={540}
            size={116}
            rotateDeg={-8}
            delay={16}
          />
          <GlossyParentingBadge
            kind="phoneDown"
            x={875}
            y={540}
            size={116}
            rotateDeg={8}
            delay={24}
          />
        </Sequence>

        {/* 04: Sign 01 Story Showcase — "Bachcha chhoti si jeet leke aata hai — Papa dekho!" (14.73s - 18.96s) */}
        <Sequence name="04 Sign 01 Drawing Story" from={442} durationInFrames={127}>
          <StoryBeatShowcase
            imageSrc="parenting-father/img-notice.jpg"
            trimBefore={442}
            badgeLabel="SIGN 01 // CHHOTI SI JEET"
            accent="yellow"
            zoomFrom={1.02}
            zoomTo={1.13}
          />
          {showCaptions && (
            <Sequence durationInFrames={72}>
              <CenterKineticCaption
                words={SIGN1_STORY_WORDS}
                topPx={1190}
                fontSize={56}
              />
            </Sequence>
          )}
          <Sequence from={72}>
            <KineticHeroLockup
              topPx={1175}
              lines={[
                [{ text: "chhoti si jeet", color: "white", size: 42, italic: true, delay: 0 }],
                [{ text: "PAPA DEKHO!", color: "yellow", size: 96, delay: 6 }],
              ]}
            />
          </Sequence>
        </Sequence>

        {/* 05: Sign 01 Two Options — "'Haan beta, baad mein' ya 'Beta dikhao!'" (18.96s - 25.80s) */}
        <Sequence name="05 Sign 01 Choice" from={569} durationInFrames={205}>
          <FullBleedSpeaker trimBefore={569} zoomFrom={1.03} zoomTo={1.09} />
          {showCaptions && (
            <CenterKineticCaption
              words={SIGN1_OPTIONS_WORDS}
              topPx={1360}
              fontSize={56}
            />
          )}
          <div
            style={{
              position: "absolute",
              top: 1205,
              left: 36,
              right: 36,
              display: "flex",
              justifyContent: "space-between",
              zIndex: 35,
              pointerEvents: "none",
            }}
          >
            <GlassCalloutPill
              label="OPTION A"
              text="'Baad mein...'"
              delay={66}
              rotateDeg={-2}
            />
            <GlassCalloutPill
              label="OPTION B // PRESENT"
              text="'Beta dikhao! ✨'"
              accent="yellow"
              delay={130}
              rotateDeg={2}
            />
          </div>
          <GlossyParentingBadge
            kind="phoneDown"
            x={868}
            y={510}
            size={114}
            rotateDeg={7}
            delay={132}
          />
        </Sequence>

        {/* 06: Sign 01 Outcome — "Ek line mein kaafi farq hota hai..." (25.80s - 39.00s) */}
        <Sequence name="06 Sign 01 Trust Outcome" from={774} durationInFrames={396}>
          <FullBleedSpeaker trimBefore={774} zoomFrom={1.09} zoomTo={1.02} />
          <Sequence durationInFrames={220}>
            {showCaptions && (
              <CenterKineticCaption
                words={SIGN1_OUTCOME_WORDS}
                topPx={1360}
                fontSize={56}
              />
            )}
            <div
              style={{
                position: "absolute",
                top: 1205,
                left: 36,
                right: 36,
                display: "flex",
                justifyContent: "space-between",
                zIndex: 35,
                pointerEvents: "none",
              }}
            >
              <GlassCalloutPill
                label="WHEN HE LISTENS"
                text="Sab share karega"
                accent="yellow"
                delay={78}
                rotateDeg={-2}
              />
              <GlassCalloutPill
                label="WHEN BUSY"
                text="Chhupane lagega"
                accent="magenta"
                delay={168}
                rotateDeg={2}
              />
            </div>
          </Sequence>
          <Sequence from={220}>
            <KineticHeroLockup
              topPx={1275}
              lines={[
                [{ text: "jab papa sunte hain", color: "white", size: 46, italic: true, delay: 0 }],
                [{ text: "SAARI BAATEIN", color: "magenta", size: 88, delay: 22 }],
                [{ text: "SHARE", color: "yellow", size: 118, delay: 56 }],
              ]}
            />
            <FloatingCornerPhoto
              imageSrc="parenting-father/img-notice.jpg"
              tag="// SAFE TO SHARE"
              x={745}
              y={195}
              size={285}
              rotateDeg={3.5}
              delay={12}
            />
          </Sequence>
        </Sequence>

        {/* 07: Sign 02 Intro + Reels vs Reality (39.00s - 50.13s) */}
        <Sequence name="07 Sign 02 Ordinary Days" from={1170} durationInFrames={334}>
          <FullBleedSpeaker trimBefore={1170} zoomFrom={1.01} zoomTo={1.09} />
          <Sequence durationInFrames={84}>
            <KineticHeroLockup
              topPx={1275}
              lines={[
                [{ text: "SIGN 02", color: "magenta", size: 84, delay: 0 }],
                [{ text: "he is there on", color: "white", size: 46, italic: true, delay: 16 }],
                [{ text: "ORDINARY DAYS", color: "yellow", size: 92, delay: 32 }],
              ]}
            />
          </Sequence>
          <Sequence from={84} durationInFrames={142}>
            {showCaptions && (
              <CenterKineticCaption
                words={SIGN2_REELS_WORDS}
                topPx={1315}
                fontSize={58}
              />
            )}
            <GlossyParentingBadge
              kind="cycle"
              x={72}
              y={540}
              size={118}
              rotateDeg={-7}
              delay={18}
            />
            <GlossyParentingBadge
              kind="trip"
              x={868}
              y={540}
              size={118}
              rotateDeg={7}
              delay={48}
            />
          </Sequence>
          <Sequence from={226}>
            <KineticHeroLockup
              topPx={1275}
              lines={[
                [{ text: "jahaan koi camera nahi", color: "white", size: 44, italic: true, delay: 0 }],
                [{ text: "ASLI YAADEIN", color: "magenta", size: 102, delay: 22 }],
                [{ text: "wahaan banti hain", color: "white", size: 46, delay: 46 }],
              ]}
            />
          </Sequence>
        </Sequence>

        {/* 08: Sign 02 Daily Moments Showcase (50.13s - 54.47s) */}
        <Sequence name="08 Sign 02 Daily Story" from={1504} durationInFrames={130}>
          <StoryBeatShowcase
            imageSrc="parenting-father/img-ordinary.jpg"
            trimBefore={1504}
            badgeLabel="SIGN 02 // NO CAMERA NEEDED"
            accent="yellow"
            zoomFrom={1.02}
            zoomTo={1.12}
          />
          <GlossyParentingBadge
            kind="tiffin"
            x={64}
            y={955}
            size={108}
            rotateDeg={-6}
            delay={12}
          />
          <GlossyParentingBadge
            kind="homework"
            x={235}
            y={940}
            size={108}
            rotateDeg={3}
            delay={36}
          />
          <GlossyParentingBadge
            kind="story"
            x={406}
            y={955}
            size={108}
            rotateDeg={7}
            delay={84}
          />
          {showCaptions && (
            <CenterKineticCaption
              words={SIGN2_DAILY_WORDS}
              topPx={1195}
              fontSize={52}
            />
          )}
        </Sequence>

        {/* 09: Sign 02 Payoff — "Mere papa roz mere saath the" (54.47s - 65.87s) */}
        <Sequence name="09 Sign 02 Extraordinary Papa" from={1634} durationInFrames={342}>
          <FullBleedSpeaker trimBefore={1634} zoomFrom={1.10} zoomTo={1.03} />
          <Sequence durationInFrames={222}>
            {showCaptions && (
              <CenterKineticCaption
                words={SIGN2_PAYOFF_WORDS}
                topPx={1355}
                fontSize={56}
              />
            )}
            <div
              style={{
                position: "absolute",
                top: 1205,
                left: 0,
                right: 0,
                display: "flex",
                justifyContent: "center",
                zIndex: 35,
                pointerEvents: "none",
              }}
            >
              <GlassCalloutPill
                label="THE REAL MEMORY"
                text="Mere papa roz mere saath the ❤️"
                accent="yellow"
                delay={118}
              />
            </div>
          </Sequence>
          <Sequence from={222}>
            <KineticHeroLockup
              topPx={1265}
              lines={[
                [{ text: "ordinary days make an", color: "white", size: 42, italic: true, delay: 0 }],
                [{ text: "EXTRAORDINARY", color: "yellow", size: 84, delay: 18 }],
                [{ text: "PAPA", color: "magenta", size: 128, delay: 42 }],
              ]}
            />
          </Sequence>
        </Sequence>

        {/* 10: Sign 03 Intro + Behaviour vs Feeling (65.87s - 82.50s) */}
        <Sequence name="10 Sign 03 Feels Feeling" from={1976} durationInFrames={499}>
          <FullBleedSpeaker trimBefore={1976} zoomFrom={1.01} zoomTo={1.10} />
          <Sequence durationInFrames={126}>
            <KineticHeroLockup
              topPx={1255}
              lines={[
                [{ text: "SIGN 03", color: "magenta", size: 84, delay: 0 }],
                [{ text: "he feels the", color: "white", size: 46, italic: true, delay: 20 }],
                [{ text: "FEELING", color: "yellow", size: 112, delay: 42 }],
                [{ text: "not just the behaviour", color: "white", size: 42, delay: 70 }],
              ]}
            />
          </Sequence>
          <Sequence from={126} durationInFrames={205}>
            {showCaptions && (
              <CenterKineticCaption
                words={SIGN3_BEHAVIOUR_WORDS}
                topPx={1355}
                fontSize={58}
              />
            )}
            <div
              style={{
                position: "absolute",
                top: 1510,
                left: 56,
                right: 56,
                display: "flex",
                justifyContent: "center",
                gap: 18,
                zIndex: 35,
                pointerEvents: "none",
              }}
            >
              <GlassCalloutPill text="Gussa" delay={22} rotateDeg={-3} />
              <GlassCalloutPill text="Rona" accent="yellow" delay={58} rotateDeg={1} />
              <GlassCalloutPill text="Zid" accent="magenta" delay={86} rotateDeg={3} />
            </div>
          </Sequence>
          <Sequence from={331}>
            <FloatingCornerPhoto
              imageSrc="parenting-father/img-hug.jpg"
              tag="// BENEATH THE SURFACE"
              x={44}
              y={195}
              size={305}
              rotateDeg={-3}
              delay={6}
            />
            <KineticHeroLockup
              topPx={1275}
              lines={[
                [{ text: "behaviour ke peeche", color: "white", size: 44, italic: true, delay: 0 }],
                [{ text: "'PAPA, MUJHE", color: "magenta", size: 88, delay: 36 }],
                [{ text: "SAMJHO'", color: "yellow", size: 112, delay: 68 }],
              ]}
            />
          </Sequence>
        </Sequence>

        {/* 11: Sign 03 Hug Story Showcase (82.50s - 86.97s) */}
        <Sequence name="11 Sign 03 Hug Showcase" from={2475} durationInFrames={134}>
          <StoryBeatShowcase
            imageSrc="parenting-father/img-hug.jpg"
            trimBefore={2475}
            badgeLabel="SIGN 03 // EMPATHY FIRST"
            accent="magenta"
            zoomFrom={1.02}
            zoomTo={1.12}
          />
          <GlossyParentingBadge
            kind="heart"
            x={64}
            y={945}
            size={112}
            rotateDeg={-6}
            delay={12}
          />
          <KineticHeroLockup
            topPx={1170}
            lines={[
              [{ text: "pehle", color: "white", size: 44, italic: true, delay: 0 }],
              [{ text: "GALE LAGANA", color: "yellow", size: 84, delay: 18 }],
              [{ text: "phir pyaar se samjhana", color: "white", size: 40, delay: 68 }],
            ]}
          />
        </Sequence>

        {/* 12: 3-Sign Recap Overlay (86.97s - 90.73s) */}
        <Sequence name="12 Recap Overlay" from={2609} durationInFrames={113}>
          <FullBleedSpeaker
            trimBefore={2609}
            zoomFrom={1.04}
            zoomTo={1.0}
            scrimStrength={0.55}
          />
          <RecapGlassStack />
          {showCaptions && (
            <CenterKineticCaption
              words={RECAP_WORDS}
              topPx={1305}
              fontSize={58}
            />
          )}
        </Sequence>

        {/* 13: Climax Emotional Outro (90.73s - 97.23s) */}
        <Sequence name="13 Climax Outro" from={2722} durationInFrames={195}>
          <FullBleedSpeaker
            trimBefore={2722}
            zoomFrom={1.06}
            zoomTo={1.16}
            originY="34%"
          />
          <Sequence durationInFrames={92}>
            <KineticHeroLockup
              topPx={1275}
              lines={[
                [{ text: "perfect papa", color: "white", size: 52, italic: true, delay: 0 }],
                [{ text: "NAHI CHAHIYE", color: "magenta", size: 92, delay: 22 }],
              ]}
            />
          </Sequence>
          <Sequence from={92}>
            <KineticHeroLockup
              topPx={1255}
              lines={[
                [{ text: "uski duniya ka", color: "white", size: 50, italic: true, delay: 0 }],
                [{ text: "HISSA BANO", color: "yellow", size: 112, delay: 20 }],
              ]}
            />
            <div
              style={{
                position: "absolute",
                top: 1475,
                left: 0,
                right: 0,
                display: "flex",
                justifyContent: "center",
                zIndex: 42,
                pointerEvents: "none",
              }}
            >
              <GlassCalloutPill
                label="// PRESENT FATHER"
                text="Share with a Dad ❤️"
                accent="magenta"
                delay={36}
              />
            </div>
          </Sequence>
        </Sequence>
      </Track>

      {/* Signature Horizontal Whip-Pan Blur Transitions */}
      <WhipPanBlurOverlay triggerFrames={WHIP_PAN_FRAMES} />
    </AbsoluteFill>
  );
};
