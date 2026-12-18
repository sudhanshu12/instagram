import React from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  Track,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { MUSE_CAPTION_CUES } from "./captions";
import {
  AnimatedBypassToggle,
  BigStepNumber,
  BrowserShowcaseFrame,
  FloatingMicroCard,
  SaveThisSticker,
  SpeakerStudioFrame,
  StudioCaptionBar,
  StudioCycloramaBg,
  TargetCircleIndicator,
  TopStatusPill,
  KineticHeroTitle,
  STUDIO_COLORS,
} from "./components";

export type MuseAccountReelProps = {
  readonly showCaptions: boolean;
};

// Total duration after removing two dead-air pauses (36.85->39.65s and 48.25->49.45s):
// 61.98s @ 30fps = 1860 frames
export const MUSE_ACCOUNT_REEL_DURATION = 1860;
export const MUSE_ACCOUNT_REEL_FPS = 30;

// ---------------------------------------------------------------------------
// Scene 1 (0 - 156f | 0.00s - 5.20s): Hook — "Muse AI / free access"
// ---------------------------------------------------------------------------
const Scene1Hook: React.FC = () => {
  const frame = useCurrentFrame();

  // Mirror Reference 2: speaker starts larger, then settles slightly lower as cards pop
  const speakerScale = interpolate(frame, [45, 75], [1.0, 0.9], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const speakerY = interpolate(frame, [45, 75], [0, 72], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <AbsoluteFill>
      <TopStatusPill label="Muse AI · Bypass Guide" dotColor="#3B82F6" />

      <div
        style={{
          position: "absolute",
          top: 210,
          left: 0,
          right: 0,
          zIndex: 25,
        }}
      >
        <KineticHeroTitle
          primary="Muse AI"
          secondary="working method"
          secondaryColor="green"
          primarySize={132}
          secondarySize={70}
        />
      </div>

      {/* Floating micro-cards popping above speaker */}
      <Sequence name="Card: Waitlist" from={52} layout="none">
        <div style={{ position: "absolute", top: 530, left: 66, zIndex: 32 }}>
          <FloatingMicroCard
            title="Join Waitlist?"
            subtitle="Country blocked"
            icon="?"
            tone="red"
            rotateDeg={-4}
            width={435}
          />
        </div>
      </Sequence>

      <Sequence name="Card: Age Lock" from={88} layout="none">
        <div style={{ position: "absolute", top: 565, right: 62, zIndex: 33 }}>
          <FloatingMicroCard
            title="Age Verify?"
            subtitle="ID / Card asked"
            icon="!"
            tone="blue"
            rotateDeg={4}
            width={435}
          />
        </div>
      </Sequence>

      {/* Cropped Talking-Head Studio Card (zero black bars) */}
      <div
        style={{
          position: "absolute",
          top: 720,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          zIndex: 20,
        }}
      >
        <SpeakerStudioFrame
          name="Speaker Hook"
          trimBeforeFrames={0}
          cardWidth={880}
          cardHeight={635}
          scale={speakerScale}
          translateY={speakerY}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 2 (156 - 320f | 5.20s - 10.67s): Two Blockers — Waitlist & Age Verify
// ---------------------------------------------------------------------------
const Scene2Blockers: React.FC = () => {
  return (
    <AbsoluteFill>
      <TopStatusPill label="Common Roadblocks" dotColor="#EF4444" />

      <div
        style={{
          position: "absolute",
          top: 200,
          left: 0,
          right: 0,
          zIndex: 25,
        }}
      >
        <KineticHeroTitle
          primary="Stuck Here?"
          secondary="2 common errors"
          secondaryColor="red"
          primarySize={114}
          secondarySize={64}
        />
      </div>

      <Sequence name="Blocker: Waitlist" from={16} layout="none">
        <div style={{ position: "absolute", top: 505, left: 66, zIndex: 32 }}>
          <FloatingMicroCard
            title="Join Waitlist"
            subtitle="Not in your country ✕"
            icon="✕"
            tone="red"
            rotateDeg={-3}
            width={445}
          />
        </div>
      </Sequence>

      <Sequence name="Blocker: Age Check" from={78} layout="none">
        <div style={{ position: "absolute", top: 560, right: 62, zIndex: 33 }}>
          <FloatingMicroCard
            title="Age Verification"
            subtitle="Selfie / ID stuck ✕"
            icon="✕"
            tone="red"
            rotateDeg={3}
            width={450}
          />
        </div>
      </Sequence>

      <div
        style={{
          position: "absolute",
          top: 780,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          zIndex: 20,
        }}
      >
        <SpeakerStudioFrame
          name="Speaker Blockers"
          trimBeforeFrames={156}
          cardWidth={840}
          cardHeight={605}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 3 (320 - 492f | 10.67s - 16.40s): Promise — "NO VERIFY" + Toggle
// ---------------------------------------------------------------------------
const Scene3Promise: React.FC = () => {
  return (
    <AbsoluteFill>
      <TopStatusPill
        label="Bypass Method"
        dotColor="#22C55E"
        rightTag="100% Working"
      />

      <div
        style={{
          position: "absolute",
          top: 200,
          left: 0,
          right: 0,
          zIndex: 25,
        }}
      >
        <KineticHeroTitle
          primary="NO VERIFY"
          secondary="no ID · no selfie · no card"
          secondaryColor="green"
          condensed
          primarySize={134}
          secondarySize={54}
        />
      </div>

      {/* Animated Toggle Pill cloned from Reference 2 */}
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
        <AnimatedBypassToggle
          offLabel="Waitlist ✕"
          onLabel="Active ✓"
          switchFrame={64}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 745,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          zIndex: 20,
        }}
      >
        <SpeakerStudioFrame
          name="Speaker Promise"
          trimBeforeFrames={320}
          cardWidth={840}
          cardHeight={605}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 4 (492 - 585f | 16.40s - 19.50s): Screen Transition — "4 Steps"
// ---------------------------------------------------------------------------
const Scene4Transition: React.FC = () => {
  const frame = useCurrentFrame();
  const shrink = interpolate(frame, [0, 90], [0.96, 0.84], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <TopStatusPill label="Follow These Steps" dotColor="#3B82F6" />

      <div
        style={{
          position: "absolute",
          top: 215,
          left: 0,
          right: 0,
          zIndex: 25,
        }}
      >
        <KineticHeroTitle
          primary="4 Steps"
          secondary="let's go to the screen →"
          secondaryColor="blue"
          primarySize={134}
          secondarySize={56}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 660,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          zIndex: 20,
        }}
      >
        <SpeakerStudioFrame
          name="Speaker Transition"
          trimBeforeFrames={492}
          cardWidth={840}
          cardHeight={605}
          scale={shrink}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 5 (585 - 726f | 19.50s - 24.20s): Step 1A — Urban VPN (Don't Activate!)
// ---------------------------------------------------------------------------
const Scene5UrbanVpn: React.FC = () => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, 140], [1.0, 1.18], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <TopStatusPill label="Step 1 of 4 · Install Extension" dotColor="#22C55E" />
      <BigStepNumber num="1" side="right" />

      <div
        style={{
          position: "absolute",
          top: 205,
          left: 0,
          right: 0,
          zIndex: 25,
        }}
      >
        <KineticHeroTitle
          primary="Urban VPN"
          secondary="don't activate yet!"
          secondaryColor="red"
          primarySize={114}
          secondarySize={60}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 560,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          zIndex: 20,
        }}
      >
        <BrowserShowcaseFrame
          name="Urban VPN Web Store"
          trimBeforeFrames={585}
          zoom={zoom}
          originX="42%"
          originY="36%"
          badgeText="Don't Activate Yet!"
          badgeTone="red"
        />
      </div>

      <Sequence name="Tip: Keep Off" from={45} layout="none">
        <div style={{ position: "absolute", top: 1235, left: 75, zIndex: 35 }}>
          <FloatingMicroCard
            title="Download Only"
            subtitle="Keep VPN OFF during signup"
            icon="!"
            tone="red"
            rotateDeg={-1.5}
            width={520}
          />
        </div>
      </Sequence>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 6 (726 - 965f | 24.20s - 32.17s): Step 1B — Muse Sign Up -> Waitlist
// ---------------------------------------------------------------------------
const Scene6MuseSignup: React.FC = () => {
  const frame = useCurrentFrame();
  const isWaitlist = frame >= 110;

  const zoom = interpolate(frame, [0, 110, 239], [1.0, 1.12, 1.26], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <TopStatusPill
        label={isWaitlist ? "Step 1 · Waitlist Appears" : "Step 1 · Sign Up"}
        dotColor={isWaitlist ? "#EF4444" : "#3B82F6"}
      />

      <div
        style={{
          position: "absolute",
          top: 205,
          left: 0,
          right: 0,
          zIndex: 25,
        }}
      >
        {!isWaitlist ? (
          <KineticHeroTitle
            primary="muse.ai"
            secondary="enter email + OTP"
            secondaryColor="blue"
            primarySize={120}
            secondarySize={62}
          />
        ) : (
          <KineticHeroTitle
            primary="Waitlist"
            secondary="country blocked screen"
            secondaryColor="red"
            primarySize={120}
            secondarySize={58}
          />
        )}
      </div>

      <div
        style={{
          position: "absolute",
          top: 560,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          zIndex: 20,
        }}
      >
        <BrowserShowcaseFrame
          name="Muse Signup Flow"
          trimBeforeFrames={726}
          zoom={zoom}
          originX="50%"
          originY="52%"
          badgeText={isWaitlist ? "Join Waitlist Screen" : "Email & OTP"}
          badgeTone={isWaitlist ? "red" : "blue"}
        />
      </div>

      {isWaitlist && (
        <Sequence name="Waitlist Tip" from={118} layout="none">
          <div style={{ position: "absolute", top: 1235, right: 75, zIndex: 35 }}>
            <FloatingMicroCard
              title="Hit the Waitlist?"
              subtitle="Now turn ON the VPN!"
              icon="→"
              tone="blue"
              rotateDeg={1.5}
              width={500}
            />
          </div>
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 7 (965 - 1106f | 32.17s - 36.85s): Step 2A — Open VPN -> Select Mexico
// ---------------------------------------------------------------------------
const Scene7SelectMexico: React.FC = () => {
  const frame = useCurrentFrame();
  // Zoom tightly onto the Urban VPN Mexico popup (centered around x=62%, y=46%)
  const zoom = interpolate(frame, [0, 35, 141], [1.05, 1.62, 1.74], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <AbsoluteFill>
      <TopStatusPill
        label="Step 2 of 4 · Select Mexico"
        dotColor="#22C55E"
        rightTag="Key Trick"
      />
      <BigStepNumber num="2" side="right" />

      <div
        style={{
          position: "absolute",
          top: 200,
          left: 0,
          right: 0,
          zIndex: 25,
        }}
      >
        <KineticHeroTitle
          primary="Mexico"
          secondary="connect VPN & refresh"
          secondaryColor="green"
          primarySize={126}
          secondarySize={60}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 560,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          zIndex: 20,
        }}
      >
        <BrowserShowcaseFrame
          name="Urban VPN Mexico Zoom"
          trimBeforeFrames={965}
          zoom={zoom}
          originX="62%"
          originY="46%"
        />
      </div>

      <Sequence name="Mexico Card" from={28} layout="none">
        <div style={{ position: "absolute", top: 1235, left: 75, zIndex: 35 }}>
          <FloatingMicroCard
            title="Select Mexico"
            subtitle="Then refresh muse.ai ↻"
            icon="✓"
            tone="green"
            rotateDeg={-1.5}
            width={500}
          />
        </div>
      </Sequence>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 8 (1106 - 1364f | 36.85s - 45.45s): Step 2B — Mexico Works! Active!
// Source: 39.65s -> 48.25s (trimBefore=1190)
// ---------------------------------------------------------------------------
const Scene8MexicoActive: React.FC = () => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, 258], [1.04, 1.18], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <TopStatusPill
        label="Step 2 of 4 · Waitlist Bypassed"
        dotColor="#22C55E"
        rightTag="Active ✓"
      />

      <div
        style={{
          position: "absolute",
          top: 190,
          left: 0,
          right: 0,
          zIndex: 25,
        }}
      >
        <KineticHeroTitle
          primary="Working!"
          secondary="account is fully active"
          secondaryColor="green"
          primarySize={118}
          secondarySize={58}
        />
      </div>

      {/* USA vs Mexico Comparison Cards */}
      <div
        style={{
          position: "absolute",
          top: 470,
          left: 60,
          right: 60,
          display: "flex",
          justifyContent: "space-between",
          gap: 20,
          zIndex: 32,
        }}
      >
        <FloatingMicroCard
          title="USA Server"
          subtitle="Didn't work ✕"
          icon="✕"
          tone="red"
          rotateDeg={-2}
          delayFrames={8}
          width={450}
        />
        <FloatingMicroCard
          title="Mexico Server"
          subtitle="Bypassed! ✓"
          icon="✓"
          tone="green"
          rotateDeg={2}
          delayFrames={36}
          width={450}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 660,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          zIndex: 20,
        }}
      >
        <BrowserShowcaseFrame
          name="Muse Active Workspace"
          trimBeforeFrames={1190}
          zoom={zoom}
          originX="48%"
          originY="50%"
          badgeText="Account Active ✓"
          badgeTone="green"
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 9 (1364 - 1396f | 45.45s - 46.52s): Kinetic Cutaway (Replaces black card)
// Source: 49.45s -> 50.52s
// ---------------------------------------------------------------------------
const Scene9AgeCutaway: React.FC = () => {
  return (
    <AbsoluteFill>
      <TopStatusPill label="Next Hurdle · Age Verification" dotColor="#EF4444" />
      <BigStepNumber num="3" side="left" />

      <div
        style={{
          position: "absolute",
          top: 440,
          left: 0,
          right: 0,
          zIndex: 25,
        }}
      >
        <KineticHeroTitle
          eyebrow="if you see"
          primary="Age Check"
          secondary="here's the bypass ↓"
          secondaryColor="green"
          primarySize={124}
          secondarySize={64}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 860,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          zIndex: 30,
        }}
      >
        <FloatingMicroCard
          title="Confirm Your Age?"
          subtitle="Skip selfie, ID & credit card"
          icon="!"
          tone="red"
          rotateDeg={-2}
          width={640}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 10 (1396 - 1518f | 46.52s - 50.58s): Step 3 — Click Top-Right Circle
// Source: 50.52s -> 54.58s (trimBefore=1516)
// ---------------------------------------------------------------------------
const Scene10TapCircle: React.FC = () => {
  const frame = useCurrentFrame();
  // Zoom toward the top-right settings gear icon at (96.99%, 18.54%)
  const zoom = interpolate(frame, [0, 36, 122], [1.04, 1.52, 1.68], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <AbsoluteFill>
      <TopStatusPill
        label="Step 3 of 4 · Bypass Age Check"
        dotColor="#22C55E"
      />
      <BigStepNumber num="3" side="right" />

      <div
        style={{
          position: "absolute",
          top: 200,
          left: 0,
          right: 0,
          zIndex: 25,
        }}
      >
        <KineticHeroTitle
          primary="Tap Circle"
          secondary="top-right settings icon"
          secondaryColor="green"
          primarySize={118}
          secondarySize={60}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 560,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          zIndex: 20,
        }}
      >
        <BrowserShowcaseFrame
          name="Age Verification Circle Tap"
          trimBeforeFrames={1516}
          zoom={zoom}
          originX="100%"
          originY="12%"
        >
          {/* Pinpointed pulsing ring over the exact top-right gear circle */}
          <TargetCircleIndicator
            xPercent={97.45}
            yPercent={16.0}
            label="Click Here"
          />
        </BrowserShowcaseFrame>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 11 (1518 - 1726f | 50.58s - 57.52s): Step 4 — Logins -> Phone -> Cancel OTP
// Source: 54.58s -> 61.52s (trimBefore=1637)
// ---------------------------------------------------------------------------
const Scene11CancelOtp: React.FC = () => {
  const frame = useCurrentFrame();
  const isOtpCancelPhase = frame >= 68;

  const zoom = interpolate(frame, [0, 68, 208], [1.04, 1.24, 1.34], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <TopStatusPill
        label="Step 4 of 4 · Cancel OTP Trick"
        dotColor="#22C55E"
      />
      <BigStepNumber num="4" side="right" />

      <div
        style={{
          position: "absolute",
          top: 200,
          left: 0,
          right: 0,
          zIndex: 25,
        }}
      >
        <KineticHeroTitle
          primary={isOtpCancelPhase ? "Cancel OTP" : "Contact Info"}
          secondary={
            isOtpCancelPhase ? "enter phone & hit cancel" : "go to login & security"
          }
          secondaryColor="green"
          primarySize={112}
          secondarySize={56}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 560,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          zIndex: 20,
        }}
      >
        <BrowserShowcaseFrame
          name="Meta Contact Info & OTP"
          trimBeforeFrames={1637}
          zoom={zoom}
          originX="49%"
          originY="50%"
          badgeText={isOtpCancelPhase ? "Cancel OTP ✕" : "Login & Security"}
          badgeTone={isOtpCancelPhase ? "red" : "blue"}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 1235,
          left: 60,
          right: 60,
          display: "flex",
          justifyContent: "center",
          gap: 18,
          zIndex: 35,
        }}
      >
        <FloatingMicroCard
          title="1. Add Phone"
          subtitle="Under Contact Info"
          icon="1"
          tone="blue"
          delayFrames={12}
          width={450}
        />
        <FloatingMicroCard
          title="2. Cancel OTP"
          subtitle="Close without verify"
          icon="✕"
          tone="red"
          delayFrames={75}
          width={450}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 12 (1726 - 1860f | 57.52s - 61.98s): Finale — Refresh & Muse Ready!
// Source: 61.52s -> 65.97s (trimBefore=1846)
// ---------------------------------------------------------------------------
const Scene12Finale: React.FC = () => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, 134], [1.04, 1.15], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <TopStatusPill
        label="Muse Account Unlocked"
        dotColor="#22C55E"
        rightTag="Done ✓"
      />

      <div
        style={{
          position: "absolute",
          top: 195,
          left: 0,
          right: 0,
          zIndex: 25,
        }}
      >
        <KineticHeroTitle
          primary="SIMPLE."
          secondary="refresh & start using Muse ✓"
          secondaryColor="green"
          condensed
          primarySize={134}
          secondarySize={54}
        />
      </div>

      <div
        style={{
          position: "absolute",
          top: 560,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          zIndex: 20,
        }}
      >
        <BrowserShowcaseFrame
          name="Muse Account Unlocked"
          trimBeforeFrames={1846}
          zoom={zoom}
          originX="50%"
          originY="48%"
          badgeText="Account Created ✓"
          badgeTone="green"
        />
      </div>

      {/* Save This sticker + Action Card inspired by Reference 2 closing beat */}
      <Sequence name="Sticker: Save This" from={36} layout="none">
        <div style={{ position: "absolute", top: 1215, left: 72, zIndex: 38 }}>
          <SaveThisSticker />
        </div>
      </Sequence>

      <Sequence name="Card: Share & Follow" from={46} layout="none">
        <div style={{ position: "absolute", top: 1225, right: 66, zIndex: 36 }}>
          <FloatingMicroCard
            title="Account Ready ✓"
            subtitle="Save & share with friends"
            icon="★"
            tone="green"
            rotateDeg={1.5}
            width={620}
          />
        </div>
      </Sequence>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Master Composition
// ---------------------------------------------------------------------------
export const MuseAccountReel: React.FC<MuseAccountReelProps> = ({
  showCaptions,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  const activeCue = MUSE_CAPTION_CUES.find(
    (c) => currentSec >= c.startSec && currentSec < c.endSec
  );

  return (
    <AbsoluteFill
      style={{ backgroundColor: STUDIO_COLORS.bgMid, overflow: "hidden" }}
    >
      <StudioCycloramaBg />

      {/* Master Visual Scenes */}
      <Track name="Visual Scenes">
        <Sequence name="01 · Hook (Muse AI)" durationInFrames={156}>
          <Scene1Hook />
        </Sequence>
        <Sequence name="02 · 2 Roadblocks" from={156} durationInFrames={164}>
          <Scene2Blockers />
        </Sequence>
        <Sequence name="03 · No Verification" from={320} durationInFrames={172}>
          <Scene3Promise />
        </Sequence>
        <Sequence name="04 · 4 Steps Intro" from={492} durationInFrames={93}>
          <Scene4Transition />
        </Sequence>
        <Sequence name="05 · Step 1 Urban VPN" from={585} durationInFrames={141}>
          <Scene5UrbanVpn />
        </Sequence>
        <Sequence name="06 · Signup & Waitlist" from={726} durationInFrames={239}>
          <Scene6MuseSignup />
        </Sequence>
        <Sequence name="07 · Step 2 Mexico VPN" from={965} durationInFrames={141}>
          <Scene7SelectMexico />
        </Sequence>
        <Sequence name="08 · Mexico Active" from={1106} durationInFrames={258}>
          <Scene8MexicoActive />
        </Sequence>
        <Sequence name="09 · Age Check Cutaway" from={1364} durationInFrames={32}>
          <Scene9AgeCutaway />
        </Sequence>
        <Sequence name="10 · Step 3 Tap Circle" from={1396} durationInFrames={122}>
          <Scene10TapCircle />
        </Sequence>
        <Sequence name="11 · Step 4 Cancel OTP" from={1518} durationInFrames={208}>
          <Scene11CancelOtp />
        </Sequence>
        <Sequence name="12 · Finale & Save CTA" from={1726} durationInFrames={134}>
          <Scene12Finale />
        </Sequence>
      </Track>

      {/* Tightened Voiceover Audio Track (dead-air pauses trimmed cleanly) */}
      <Track name="Voiceover Audio">
        <Sequence name="Audio Part 1 (0-36.85s)" durationInFrames={1106}>
          <Audio
            name="Speech Segment 1"
            src={staticFile("muse-account-reel/musevideo.mp4")}
            trimBefore={0}
            volume={1.0}
          />
        </Sequence>
        <Sequence name="Audio Part 2 (39.65-48.25s)" from={1106} durationInFrames={258}>
          <Audio
            name="Speech Segment 2"
            src={staticFile("muse-account-reel/musevideo.mp4")}
            trimBefore={1190}
            volume={1.0}
          />
        </Sequence>
        <Sequence name="Audio Part 3 (49.45-65.97s)" from={1364} durationInFrames={496}>
          <Audio
            name="Speech Segment 3"
            src={staticFile("muse-account-reel/musevideo.mp4")}
            trimBefore={1484}
            volume={1.0}
          />
        </Sequence>
      </Track>

      {/* Tactile UI Sound Effects on Beat Transitions & Card Pops */}
      <Track name="SFX">
        <Audio name="SFX Pop 1" src={staticFile("sfx/pop.mp3")} from={52} volume={0.18} />
        <Audio name="SFX Pop 2" src={staticFile("sfx/pop.mp3")} from={88} volume={0.18} />
        <Audio name="SFX Cut 1" src={staticFile("sfx/whoosh-short.mp3")} from={156} volume={0.18} />
        <Audio name="SFX Switch" src={staticFile("sfx/switch.wav")} from={384} volume={0.22} />
        <Audio name="SFX Screen Whoosh" src={staticFile("sfx/whoosh.wav")} from={585} volume={0.22} />
        <Audio name="SFX Waitlist Pop" src={staticFile("sfx/pop.mp3")} from={836} volume={0.18} />
        <Audio name="SFX Mexico Whoosh" src={staticFile("sfx/whoosh-short.mp3")} from={965} volume={0.2} />
        <Audio name="SFX Active Chime" src={staticFile("sfx/chime.mp3")} from={1106} volume={0.2} />
        <Audio name="SFX Age Impact" src={staticFile("sfx/impact-bass-1.mp3")} from={1364} volume={0.2} />
        <Audio name="SFX Click Circle" src={staticFile("sfx/mouse-click.wav")} from={1435} volume={0.24} />
        <Audio name="SFX Step 4" src={staticFile("sfx/whoosh-short.mp3")} from={1518} volume={0.18} />
        <Audio name="SFX Cancel Pop" src={staticFile("sfx/click-soft.mp3")} from={1593} volume={0.22} />
        <Audio name="SFX Finale Ding" src={staticFile("sfx/ding.wav")} from={1726} volume={0.22} />
      </Track>
      <Track name="SFX Accents">
        <Audio name="SFX Save Sticker" src={staticFile("sfx/pop.mp3")} from={1762} volume={0.22} />
      </Track>

      {/* Crisp Studio Subtitle Bar */}
      {showCaptions && activeCue && (
        <StudioCaptionBar
          text={activeCue.text}
          highlight={activeCue.highlight}
        />
      )}
    </AbsoluteFill>
  );
};
