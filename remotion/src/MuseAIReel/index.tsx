import React from "react";
import { Audio, Video } from "@remotion/media";
import {
  AbsoluteFill,
  Img,
  Interactive,
  Sequence,
  Track,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  AgentPipelineCard,
  BlendedOriginalVideo,
  CtaPill,
  DarkMetricCard,
  EditorialLockup,
  FloatingFeatureCard,
  LimeBadge,
  LimeIconTile,
  MinimalSubtitleLine,
  PALETTE,
  ScheduleTaskCard,
  StudioBackground,
} from "./components";
import { SANS_DISPLAY } from "./fonts";

export type MuseAIReelProps = {
  readonly showSubtitles: boolean;
  readonly accentColor: string;
};

// ---------------------------------------------------------------------------
// Clean Hinglish/English Phrase Captions synced to museai.m4v
// ---------------------------------------------------------------------------
const SUBTITLE_CUES: ReadonlyArray<{
  readonly startSec: number;
  readonly endSec: number;
  readonly text: string;
}> = [
  { startSec: 0.0, endSec: 2.2, text: "Ek aisa AI employee..." },
  { startSec: 2.2, endSec: 4.1, text: "jo aapke liye research bhi kare," },
  { startSec: 4.1, endSec: 5.9, text: "content bhi daale," },
  { startSec: 5.9, endSec: 7.8, text: "QC check kare aur publish bhi kare!" },
  { startSec: 7.8, endSec: 9.8, text: "Toh guys aur kya hi chahiye?" },
  { startSec: 9.8, endSec: 12.7, text: "Muse has this capability — easily." },
  { startSec: 12.7, endSec: 14.9, text: "Guys, yeh site Muse handle karta hai" },
  { startSec: 14.9, endSec: 17.8, text: "Saare articles Muse ne research & publish kiye" },
  { startSec: 17.8, endSec: 19.3, text: "Yeh hai Muse dashboard" },
  { startSec: 19.3, endSec: 22.9, text: "Website ka WP password directly connect kiya" },
  { startSec: 22.9, endSec: 24.8, text: "Maine command diya: Build 4 Agents" },
  { startSec: 24.8, endSec: 26.5, text: "1st — Keyword Researcher" },
  { startSec: 26.5, endSec: 27.9, text: "2nd Writer · 3rd Editor" },
  { startSec: 27.9, endSec: 29.2, text: "4th — Publisher" },
  { startSec: 29.2, endSec: 33.2, text: "Khud research karega, khud article likhega" },
  { startSec: 33.2, endSec: 35.1, text: "QC check karega & publish karega" },
  { startSec: 35.1, endSec: 38.0, text: "Articles ko daily schedule pe set kiya:" },
  { startSec: 38.0, endSec: 40.7, text: "9 AM · 2 PM · 7 PM IST" },
  { startSec: 40.7, endSec: 44.1, text: "Dekho — already schedule ho chuka hai!" },
  { startSec: 44.1, endSec: 48.6, text: "Khud research, draft aur QC check karega" },
  { startSec: 49.5, endSec: 53.0, text: "This is literally insane, guys!" },
  { startSec: 53.0, endSec: 55.1, text: "Aapke liye blog & ad site bana sakta hai" },
  { startSec: 55.1, endSec: 56.5, text: "Affiliate website bana sakta hai" },
  { startSec: 56.5, endSec: 58.1, text: "Product research kar sakta hai" },
  { startSec: 58.1, endSec: 59.9, text: "News website bana sakta hai" },
  { startSec: 59.9, endSec: 61.7, text: "Tool website — kya nahi bana sakta!" },
  { startSec: 61.7, endSec: 65.0, text: "Backlinking ki full detail mere last videos mein hai" },
  { startSec: 65.0, endSec: 67.1, text: "Woh bhi jaake check out zaroor karna" },
];

// ---------------------------------------------------------------------------
// Scene 1 (0 - 186f | 0.00s - 6.20s): HOOK — "AI Employee"
// ---------------------------------------------------------------------------
const Scene1Hook: React.FC<{ readonly accentColor: string }> = ({
  accentColor,
}) => {
  const frame = useCurrentFrame();

  const subjectScale = interpolate(frame, [0, 186], [1.0, 1.05], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      {/* Original Video in lower frame, melting smoothly into studio gradient above head */}
      <BlendedOriginalVideo
        name="Original Hook Video"
        trimBefore={0}
        topOffsetPx={95}
        fadeStartPx={430}
        fadeEndPx={720}
        scale={subjectScale}
        transformOrigin="65% 65%"
      />

      {/* Top Editorial Lockup cleanly above head */}
      <Interactive.Div
        name="Hook Headline"
        style={{
          position: "absolute",
          top: 120,
          left: 0,
          right: 0,
          zIndex: 20,
        }}
      >
        <EditorialLockup
          eyebrow="imagine having an"
          headline="AI Employee"
          subline="that works 24/7 for you"
          showGeometricFlanks
          headlineSize={106}
          accentColor={accentColor}
        />
      </Interactive.Div>

      {/* Floating White-Framed Cards cleanly above/beside head */}
      <Sequence name="Card: Research" from={68} layout="none">
        <div style={{ position: "absolute", top: 445, left: 68, zIndex: 25 }}>
          <FloatingFeatureCard
            title="Keyword Research"
            subtitle="Live Google top-10 scan"
            badge="Research"
            rotateDeg={-5}
            accentColor={accentColor}
            icon={<span style={{ fontSize: 28 }}>🔍</span>}
            style={{ width: 420 }}
          />
        </div>
      </Sequence>

      <Sequence name="Card: Content" from={122} layout="none">
        <div style={{ position: "absolute", top: 530, right: 64, zIndex: 26 }}>
          <FloatingFeatureCard
            title="Long-Form Content"
            subtitle="Comparison tables & data"
            badge="Content"
            rotateDeg={4}
            accentColor={accentColor}
            icon={<span style={{ fontSize: 28 }}>✍️</span>}
            style={{ width: 420 }}
          />
        </div>
      </Sequence>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 2 (186 - 381f | 6.20s - 12.70s): 3 Lime Tiles + "Muse AI" Reveal
// ---------------------------------------------------------------------------
const Scene2MuseReveal: React.FC<{ readonly accentColor: string }> = ({
  accentColor,
}) => {
  const frame = useCurrentFrame();

  // Switch at local frame 108 (9.80s: "Muse has this capability")
  const isMusePhase = frame >= 108;

  const whipBlur = interpolate(frame, [0, 8], [16, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ filter: `blur(${whipBlur}px)` }}>
      {/* Original Video continuing seamlessly from 6.2s with top gradient blend */}
      <BlendedOriginalVideo
        name="Original Reveal Video"
        trimBefore={186}
        topOffsetPx={115}
        fadeStartPx={445}
        fadeEndPx={735}
        scale={1.04}
        transformOrigin="65% 70%"
      />

      {/* Phase A (6.2s - 9.8s): 3 Acid-Lime Icon Tiles cleanly above head */}
      {!isMusePhase && (
        <div
          style={{
            position: "absolute",
            top: 120,
            left: 0,
            right: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 28,
            zIndex: 20,
          }}
        >
          <EditorialLockup
            eyebrow="everything handled —"
            headline="End to End"
            headlineSize={92}
            accentColor={accentColor}
          />
          <div
            style={{
              display: "flex",
              gap: 34,
              marginTop: 8,
            }}
          >
            <LimeIconTile
              label="QC Check"
              delayFrames={0}
              accentColor={accentColor}
              icon={<span style={{ fontSize: 28, color: accentColor }}>✓</span>}
            />
            <LimeIconTile
              label="Auto Publish"
              delayFrames={24}
              accentColor={accentColor}
              icon={<span style={{ fontSize: 28, color: accentColor }}>⚡</span>}
            />
            <LimeIconTile
              label="All-in-One"
              delayFrames={48}
              accentColor={accentColor}
              icon={<span style={{ fontSize: 28, color: accentColor }}>✦</span>}
            />
          </div>
        </div>
      )}

      {/* Phase B (9.8s - 12.7s): "Muse AI" Hero Lockup centered above head */}
      {isMusePhase && (
        <Sequence from={108} layout="none">
          <div
            style={{
              position: "absolute",
              top: 175,
              left: 80,
              right: 80,
              zIndex: 22,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <LimeBadge
              label="● Powered by Muse AI"
              accentColor={accentColor}
              style={{ marginBottom: 20 }}
            />
            <EditorialLockup
              eyebrow="one workspace with"
              headline="Muse AI"
              subline="that exact capability"
              showOrbitEllipse
              align="center"
              headlineSize={114}
              accentColor={accentColor}
            />
          </div>
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 3 (381 - 535f | 12.70s - 17.83s): Live Site Proof (scaleblogging.com)
// ---------------------------------------------------------------------------
const Scene3LiveSite: React.FC<{ readonly accentColor: string }> = ({
  accentColor,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const whipBlur = interpolate(frame, [0, 8], [18, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const framePop = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 150 },
  });

  const imgZoom = interpolate(frame, [0, 154], [0.98, 1.04], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ filter: `blur(${whipBlur}px)` }}>
      <div
        style={{
          position: "absolute",
          top: 135,
          left: 0,
          right: 0,
          zIndex: 15,
        }}
      >
        <EditorialLockup
          eyebrow="live website handled by"
          headline="Muse AI"
          subline="researched & published automatically"
          headlineSize={106}
          accentColor={accentColor}
        />
      </div>

      {/* Sleek Browser Frame with Screenshot */}
      <Interactive.Div
        name="Site Showcase Frame"
        style={{
          position: "absolute",
          top: 520,
          left: 60,
          right: 60,
          height: 820,
          borderRadius: 38,
          backgroundColor: "#FFFFFF",
          border: "10px solid #141619",
          boxShadow: "0 36px 90px rgba(0,0,0,0.22)",
          overflow: "hidden",
          scale: `${interpolate(framePop, [0, 1], [0.88, 1])}`,
          translate: `0px ${interpolate(framePop, [0, 1], [70, 0])}px`,
          zIndex: 12,
        }}
      >
        {/* Minimal Browser Top Bar */}
        <div
          style={{
            height: 62,
            backgroundColor: "#141619",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 26px",
          }}
        >
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ width: 14, height: 14, borderRadius: 7, background: "#FF5F56" }} />
            <div style={{ width: 14, height: 14, borderRadius: 7, background: "#FFBD2E" }} />
            <div style={{ width: 14, height: 14, borderRadius: 7, background: "#27C93F" }} />
          </div>
          <div
            style={{
              backgroundColor: "rgba(255,255,255,0.12)",
              color: "#FFFFFF",
              fontFamily: SANS_DISPLAY,
              fontWeight: 600,
              fontSize: 20,
              padding: "6px 24px",
              borderRadius: 999,
            }}
          >
            scaleblogging.com
          </div>
          <div style={{ width: 52 }} />
        </div>

        {/* High-res screenshot with smooth Ken Burns */}
        <div style={{ width: "100%", height: "calc(100% - 62px)", overflow: "hidden", backgroundColor: "#FFFFFF" }}>
          <Img
            src={staticFile("scaleblogging-site.png")}
            alt="ScaleBlogging live site"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
              objectPosition: "50% 25%",
              scale: `${imgZoom}`,
            }}
          />
        </div>
      </Interactive.Div>

      {/* Floating Acid-Lime Badges */}
      <div style={{ position: "absolute", top: 585, right: 44, zIndex: 30 }}>
        <LimeBadge
          label="● Live Blog Grid"
          delayFrames={16}
          accentColor={accentColor}
        />
      </div>

      <div style={{ position: "absolute", top: 1310, left: 48, zIndex: 30 }}>
        <LimeBadge
          label="✓ 100% AI Researched & Published"
          delayFrames={44}
          accentColor={accentColor}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 4 (535 - 689f | 17.83s - 22.97s): Muse Dashboard + WP Connection
// ---------------------------------------------------------------------------
const Scene4Dashboard: React.FC<{ readonly accentColor: string }> = ({
  accentColor,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const whipBlur = interpolate(frame, [0, 8], [16, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const framePop = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 160 },
  });

  return (
    <AbsoluteFill style={{ filter: `blur(${whipBlur}px)` }}>
      <div
        style={{
          position: "absolute",
          top: 135,
          left: 0,
          right: 0,
          zIndex: 20,
        }}
      >
        <EditorialLockup
          eyebrow="inside the Muse"
          headline="Dashboard"
          subline="connected directly to WordPress"
          showOrbitEllipse
          headlineSize={106}
          accentColor={accentColor}
        />
      </div>

      {/* Real Screen Recording Frame (museai.m4v @ 17.83s) */}
      <Interactive.Div
        name="Dashboard Screen Recording"
        style={{
          position: "absolute",
          top: 520,
          left: 72,
          right: 72,
          height: 820,
          borderRadius: 36,
          backgroundColor: "#FFFFFF",
          border: "8px solid #FFFFFF",
          boxShadow: "0 30px 75px rgba(0,0,0,0.16)",
          overflow: "hidden",
          scale: `${interpolate(framePop, [0, 1], [0.9, 1])}`,
          zIndex: 12,
        }}
      >
        <Video
          name="Muse Dashboard Footage"
          src={staticFile("museai.m4v")}
          trimBefore={535}
          muted
          objectFit="cover"
          style={{
            width: "100%",
            height: "100%",
            scale: "1.14",
            transformOrigin: "50% 42%",
          }}
        />
      </Interactive.Div>

      {/* WordPress Direct Connection Card (pops in at 19.6s / +54f) */}
      <Sequence name="WP Connection Card" from={52} layout="none">
        <div
          style={{
            position: "absolute",
            top: 1385,
            left: 90,
            right: 90,
            zIndex: 30,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <FloatingFeatureCard
            title="muse.ai  ⇄  WordPress"
            subtitle="Application Password connected • Zero plugins"
            badge="Direct API Sync ✓"
            rotateDeg={-1.5}
            accentColor={accentColor}
            icon={<span style={{ fontSize: 30 }}>🔌</span>}
            style={{ width: 840 }}
          />
        </div>
      </Sequence>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 5 (689 - 1053f | 22.97s - 35.10s): 4-Agent Pipeline
// ---------------------------------------------------------------------------
const Scene5FourAgents: React.FC<{ readonly accentColor: string }> = ({
  accentColor,
}) => {
  const frame = useCurrentFrame();

  const whipBlur = interpolate(frame, [0, 8], [14, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Active highlight moves across agents during 29.0s - 35.0s (local 180..364)
  const activeIdx =
    frame < 180
      ? -1
      : frame < 235
        ? 0
        : frame < 285
          ? 1
          : frame < 325
            ? 2
            : 3;

  return (
    <AbsoluteFill style={{ filter: `blur(${whipBlur}px)` }}>
      <div
        style={{
          position: "absolute",
          top: 115,
          left: 0,
          right: 0,
          zIndex: 20,
        }}
      >
        <EditorialLockup
          eyebrow="one prompt builds"
          headline="4 AI Agents"
          subline="working in sequence"
          headlineSize={106}
          accentColor={accentColor}
        />
      </div>

      {/* Prompt Bubble */}
      <div
        style={{
          position: "absolute",
          top: 445,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          zIndex: 20,
        }}
      >
        <LimeBadge
          label='Prompt: "Build 4 agents for scaleblogging.com"'
          delayFrames={10}
          accentColor={accentColor}
          style={{ fontSize: 25, padding: "12px 28px" }}
        />
      </div>

      {/* 4 Stacked Agent Cards synced to spoken word */}
      <div
        style={{
          position: "absolute",
          top: 535,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 22,
          zIndex: 22,
        }}
      >
        <AgentPipelineCard
          index="01"
          role="Keyword Researcher"
          detail="Scans Google top 10 & picks winnable titles"
          status="Research"
          delayFrames={54}
          isActive={activeIdx === 0}
          accentColor={accentColor}
        />
        <AgentPipelineCard
          index="02"
          role="Human-Style Writer"
          detail="Full article with comparison tables & data"
          status="Writer"
          delayFrames={104}
          isActive={activeIdx === 1}
          accentColor={accentColor}
        />
        <AgentPipelineCard
          index="03"
          role="Editor / QC"
          detail="Fact-checks stats, pricing & SEO links"
          status="QC Check"
          delayFrames={132}
          isActive={activeIdx === 2}
          accentColor={accentColor}
        />
        <AgentPipelineCard
          index="04"
          role="Publisher"
          detail="Publishes to WordPress & verifies live URL"
          status="Publish"
          delayFrames={164}
          isActive={activeIdx === 3}
          accentColor={accentColor}
        />
      </div>

      {/* Bottom Real Screen Preview Strip */}
      <div
        style={{
          position: "absolute",
          top: 1215,
          left: 100,
          right: 100,
          height: 410,
          borderRadius: 30,
          overflow: "hidden",
          border: "6px solid #FFFFFF",
          boxShadow: "0 22px 55px rgba(0,0,0,0.14)",
          opacity: interpolate(frame, [20, 36], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          zIndex: 15,
        }}
      >
        <Video
          name="Agents Screen Footage"
          src={staticFile("museai.m4v")}
          trimBefore={689}
          muted
          objectFit="cover"
          style={{
            width: "100%",
            height: "100%",
            scale: "1.18",
            transformOrigin: "45% 48%",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 6 (1053 - 1490f | 35.10s - 49.67s): Daily Autopilot Schedule
// ---------------------------------------------------------------------------
const Scene6Schedule: React.FC<{ readonly accentColor: string }> = ({
  accentColor,
}) => {
  const frame = useCurrentFrame();

  const whipBlur = interpolate(frame, [0, 8], [16, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Animated counter badge: 1x -> 2x -> 3x / Day (like 1+ yrs -> 7+ yrs -> 10+ yrs)
  const postsPerDay = frame < 85 ? "1x / Day" : frame < 120 ? "2x / Day" : "3x / Day";

  return (
    <AbsoluteFill style={{ filter: `blur(${whipBlur}px)` }}>
      <div
        style={{
          position: "absolute",
          top: 115,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          zIndex: 20,
        }}
      >
        <LimeBadge
          label={`⏱ Auto-Schedule: ${postsPerDay}`}
          accentColor={accentColor}
          style={{ fontSize: 28, padding: "12px 30px", marginBottom: 16 }}
        />
        <EditorialLockup
          eyebrow="published on complete"
          headline="Autopilot"
          subline="9 AM · 2 PM · 7 PM IST daily"
          headlineSize={112}
          accentColor={accentColor}
        />
      </div>

      {/* Dark Charcoal Analytics Card (cloned from Bookings 86%) */}
      <div
        style={{
          position: "absolute",
          top: 495,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          zIndex: 22,
        }}
      >
        <DarkMetricCard
          label="Publishing Cadence"
          subLabel="Research → Draft → QC → Live"
          metricBadge="3 Posts / Day"
          accentColor={accentColor}
        />
      </div>

      {/* 3 Scheduled Task Cards */}
      <div
        style={{
          position: "absolute",
          top: 805,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 18,
          zIndex: 24,
        }}
      >
        <ScheduleTaskCard
          timeLabel="09:00 AM"
          title="Morning Post · Live after QC"
          delayFrames={80}
          accentColor={accentColor}
        />
        <ScheduleTaskCard
          timeLabel="02:00 PM"
          title="Afternoon Post · Live after QC"
          delayFrames={108}
          accentColor={accentColor}
        />
        <ScheduleTaskCard
          timeLabel="07:00 PM"
          title="Evening Post · Live after QC"
          delayFrames={136}
          accentColor={accentColor}
        />
      </div>

      {/* Framed Real Schedule Footage at Bottom */}
      <div
        style={{
          position: "absolute",
          top: 1215,
          left: 120,
          right: 120,
          height: 430,
          borderRadius: 30,
          overflow: "hidden",
          border: "6px solid #FFFFFF",
          boxShadow: "0 24px 60px rgba(0,0,0,0.16)",
          opacity: interpolate(frame, [160, 185], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          zIndex: 18,
        }}
      >
        <Video
          name="Schedule Footage"
          src={staticFile("museai.m4v")}
          trimBefore={1053}
          muted
          objectFit="cover"
          style={{
            width: "100%",
            height: "100%",
            scale: "1.16",
            transformOrigin: "50% 45%",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 7 (1490 - 2104f | 49.67s - 70.13s): Insane + Use Cases + CTA
// ---------------------------------------------------------------------------
const Scene7Finale: React.FC<{ readonly accentColor: string }> = ({
  accentColor,
}) => {
  const frame = useCurrentFrame();

  const whipBlur = interpolate(frame, [0, 8], [16, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Sub-phases within Finale:
  // 0..102f (49.67s - 53.07s): "Literally Insane"
  // 102..364f (53.07s - 61.80s): Use Cases (Blog, Affiliate, Product Research, News, Tool)
  // 364..518f (61.80s - 66.93s): Backlinking Video Callback
  // 518..614f (66.93s - 70.13s): Final CTA
  const phase =
    frame < 102
      ? "insane"
      : frame < 364
        ? "usecases"
        : frame < 518
          ? "backlinks"
          : "cta";

  const videoTopOffset = phase === "usecases" ? 395 : 320;
  const fadeStart = phase === "usecases" ? 445 : 370;
  const fadeEnd = phase === "usecases" ? 645 : 575;

  return (
    <AbsoluteFill style={{ filter: `blur(${whipBlur}px)` }}>
      {/* Original Video (Part 2: 49.67s - 70.13s) pushed lower with smooth top gradient blend */}
      <BlendedOriginalVideo
        name="Original Finale Video"
        trimBefore={1490}
        topOffsetPx={videoTopOffset}
        fadeStartPx={fadeStart}
        fadeEndPx={fadeEnd}
        scale={1.03}
        transformOrigin="50% 35%"
      />

      {/* Top Editorial Lockups per sub-beat — strictly above head */}
      {phase === "insane" && (
        <div style={{ position: "absolute", top: 145, left: 0, right: 0, zIndex: 20 }}>
          <EditorialLockup
            eyebrow="this is literally"
            headline="Insane"
            subline="all built by one AI employee"
            showOrbitEllipse
            headlineSize={128}
            accentColor={accentColor}
          />
        </div>
      )}

      {phase === "usecases" && (
        <Sequence from={102} layout="none">
          <div style={{ position: "absolute", top: 100, left: 0, right: 0, zIndex: 20 }}>
            <EditorialLockup
              eyebrow="you can build"
              headline="Anything"
              subline="from blogs to full web tools"
              headlineSize={106}
              accentColor={accentColor}
            />
          </div>

          {/* 4 Use-Case Cards arranged cleanly in studio space above his head */}
          <div style={{ position: "absolute", top: 380, left: 64, zIndex: 28 }}>
            <FloatingFeatureCard
              title="Blog & Ad Sites"
              subtitle="SEO-ready articles"
              badge="01"
              rotateDeg={-3}
              delayFrames={10}
              accentColor={accentColor}
              icon={<span style={{ fontSize: 26 }}>📝</span>}
              style={{ width: 420 }}
            />
          </div>

          <div style={{ position: "absolute", top: 395, right: 64, zIndex: 29 }}>
            <FloatingFeatureCard
              title="Affiliate Sites"
              subtitle="Reviews & tables"
              badge="02"
              rotateDeg={3}
              delayFrames={56}
              accentColor={accentColor}
              icon={<span style={{ fontSize: 26 }}>💰</span>}
              style={{ width: 420 }}
            />
          </div>

          <div style={{ position: "absolute", top: 540, left: 56, zIndex: 30 }}>
            <FloatingFeatureCard
              title="Product Research"
              subtitle="Live market data"
              badge="03"
              rotateDeg={2}
              delayFrames={98}
              accentColor={accentColor}
              icon={<span style={{ fontSize: 26 }}>📊</span>}
              style={{ width: 425 }}
            />
          </div>

          <div style={{ position: "absolute", top: 555, right: 56, zIndex: 31 }}>
            <FloatingFeatureCard
              title="News & Tool Sites"
              subtitle="Auto-updated daily"
              badge="04 · 05"
              rotateDeg={-2}
              delayFrames={136}
              accentColor={accentColor}
              icon={<span style={{ fontSize: 26 }}>🛠</span>}
              style={{ width: 425 }}
            />
          </div>
        </Sequence>
      )}

      {phase === "backlinks" && (
        <Sequence from={364} layout="none">
          <div style={{ position: "absolute", top: 115, left: 0, right: 0, zIndex: 20 }}>
            <EditorialLockup
              eyebrow="full backlinking guide in my"
              headline="Last Video"
              subline="check it out on my profile"
              headlineSize={106}
              accentColor={accentColor}
            />
          </div>
          <div
            style={{
              position: "absolute",
              top: 430,
              left: 0,
              right: 0,
              display: "flex",
              justifyContent: "center",
              zIndex: 28,
            }}
          >
            <FloatingFeatureCard
              title="Automated Backlinks"
              subtitle="Full step-by-step workflow covered"
              badge="Watch Previous Reel ↑"
              rotateDeg={-1.5}
              delayFrames={14}
              accentColor={accentColor}
              icon={<span style={{ fontSize: 28 }}>🔗</span>}
              style={{ width: 720 }}
            />
          </div>
        </Sequence>
      )}

      {phase === "cta" && (
        <Sequence from={518} layout="none">
          <div style={{ position: "absolute", top: 145, left: 0, right: 0, zIndex: 20 }}>
            <EditorialLockup
              eyebrow="upgrade your workflow with"
              headline="Muse AI"
              subline="try it today & share your thoughts"
              headlineSize={118}
              accentColor={accentColor}
            />
          </div>
          <div
            style={{
              position: "absolute",
              bottom: 135,
              left: 0,
              right: 0,
              display: "flex",
              justifyContent: "center",
              zIndex: 40,
            }}
          >
            <CtaPill text='Comment "MUSE"' accentColor={accentColor} />
          </div>
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Master Composition
// ---------------------------------------------------------------------------
export const MuseAIReel: React.FC<MuseAIReelProps> = ({
  showSubtitles,
  accentColor,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  const activeCue = SUBTITLE_CUES.find(
    (c) => currentSec >= c.startSec && currentSec < c.endSec
  );

  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.bgMid, overflow: "hidden" }}>
      <StudioBackground />

      {/* Master Visual Timeline */}
      <Track name="Visual Scenes">
        <Sequence name="1 · Hook (AI Employee)" durationInFrames={186}>
          <Scene1Hook accentColor={accentColor} />
        </Sequence>
        <Sequence name="2 · Muse AI Reveal" from={186} durationInFrames={195}>
          <Scene2MuseReveal accentColor={accentColor} />
        </Sequence>
        <Sequence name="3 · Live Site Proof" from={381} durationInFrames={154}>
          <Scene3LiveSite accentColor={accentColor} />
        </Sequence>
        <Sequence name="4 · Dashboard & WP" from={535} durationInFrames={154}>
          <Scene4Dashboard accentColor={accentColor} />
        </Sequence>
        <Sequence name="5 · 4 AI Agents" from={689} durationInFrames={364}>
          <Scene5FourAgents accentColor={accentColor} />
        </Sequence>
        <Sequence name="6 · Daily Schedule" from={1053} durationInFrames={437}>
          <Scene6Schedule accentColor={accentColor} />
        </Sequence>
        <Sequence name="7 · Finale & CTA" from={1490} durationInFrames={614}>
          <Scene7Finale accentColor={accentColor} />
        </Sequence>
      </Track>

      {/* Master Voiceover Audio */}
      <Track name="Voiceover">
        <Audio name="Raw Voiceover (museai.m4v)" src={staticFile("museai.m4v")} />
      </Track>

      {/* Subtle UI Sound Effects on Beat Transitions */}
      <Track name="Sound Effects">
        <Audio name="SFX Pop 1" src={staticFile("sfx/switch.wav")} from={68} volume={0.22} />
        <Audio name="SFX Pop 2" src={staticFile("sfx/switch.wav")} from={122} volume={0.22} />
        <Audio name="SFX Whip 1" src={staticFile("sfx/whoosh.wav")} from={186} volume={0.24} />
        <Audio name="SFX Ding" src={staticFile("sfx/ding.wav")} from={294} volume={0.18} />
        <Audio name="SFX Whip 2" src={staticFile("sfx/whoosh.wav")} from={381} volume={0.24} />
        <Audio name="SFX Whip 3" src={staticFile("sfx/whoosh.wav")} from={535} volume={0.24} />
        <Audio name="SFX Click WP" src={staticFile("sfx/mouse-click.wav")} from={587} volume={0.25} />
        <Audio name="SFX Whip 4" src={staticFile("sfx/whoosh.wav")} from={689} volume={0.24} />
        <Audio name="SFX Agent 1" src={staticFile("sfx/switch.wav")} from={743} volume={0.20} />
        <Audio name="SFX Agent 2" src={staticFile("sfx/switch.wav")} from={793} volume={0.20} />
        <Audio name="SFX Agent 3" src={staticFile("sfx/switch.wav")} from={821} volume={0.20} />
        <Audio name="SFX Agent 4" src={staticFile("sfx/switch.wav")} from={853} volume={0.20} />
        <Audio name="SFX Whip 5" src={staticFile("sfx/whoosh.wav")} from={1053} volume={0.24} />
        <Audio name="SFX Whip 6" src={staticFile("sfx/whoosh.wav")} from={1490} volume={0.24} />
        <Audio name="SFX CTA Ding" src={staticFile("sfx/ding.wav")} from={2008} volume={0.22} />
      </Track>

      {/* Clean Minimalist Subtitles */}
      {showSubtitles && activeCue && <MinimalSubtitleLine text={activeCue.text} />}
    </AbsoluteFill>
  );
};
