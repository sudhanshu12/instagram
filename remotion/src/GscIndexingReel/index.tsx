import React from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Img,
  Sequence,
  Track,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  AnimatedPointer,
  BlendedRawVideo,
  EditorialPaperBg,
  HalftoneWipeOverlay,
  KineticPhraseCaption,
  NarrativeHeadline,
  PresenterAvatar,
  StampBanner,
  StepSpeechCard,
  THEME,
  TerminalPromptBox,
  TopTelemetryBar,
  WindowCard,
} from "./components";
import { DISPLAY_CONDENSED, MONO_UI, SANS_UI } from "./fonts";
import lipSyncData from "./lip_sync.json";

export type GscIndexingReelProps = {
  readonly showCaptions: boolean;
  readonly showAvatar: boolean;
};

const CAPTIONS: ReadonlyArray<{
  readonly startSec: number;
  readonly endSec: number;
  readonly text: string;
}> = [
  { startSec: 0.0, endSec: 5.87, text: "Indexed pages: 20.7K se 176K tak!" },
  { startSec: 5.87, endSec: 10.0, text: "Website ke bahut saare pages index nahi ho rahe?" },
  { startSec: 10.0, endSec: 14.6, text: "Google pe 1-by-1 manually submit kar rahe ho?" },
  { startSec: 14.6, endSec: 16.47, text: "Toh yeh tarika chhod do!" },
  { startSec: 16.47, endSec: 20.53, text: "Aaj laya hoon ek aasan sa tarika!" },
  { startSec: 20.53, endSec: 22.8, text: "Jo ki 100% legit hai" },
  { startSec: 22.8, endSec: 28.27, text: "Pages autopilot par Google mein index honge" },
  { startSec: 28.27, endSec: 32.97, text: "Isi method se maine lakhon pages index kiye" },
  { startSec: 32.97, endSec: 36.97, text: "Chalo dekhte hain step by step kaise karna hai" },
  { startSec: 36.97, endSec: 40.07, text: "Sabse pehle open karo Google Search Console" },
  { startSec: 40.07, endSec: 42.27, text: "Sidebar mein Pages report pe click karo" },
  { startSec: 42.27, endSec: 47.47, text: "Export pe jaake dono CSV reports download karo" },
  { startSec: 47.47, endSec: 51.77, text: "Dono files ko Claude ya Muse mein upload karo" },
  { startSec: 51.77, endSec: 54.47, text: "Aur yeh simple sa prompt type kar do" },
  { startSec: 54.47, endSec: 61.37, text: "Indexed vs Non-Indexed pages compare honge" },
  { startSec: 61.37, endSec: 70.47, text: "Internal linking ka complete guide mil jayega" },
  { startSec: 70.47, endSec: 73.27, text: "This is the trick — works super well!" },
  { startSec: 73.27, endSec: 80.17, text: "Internal links se Google ko signal jaata hai" },
  { startSec: 80.17, endSec: 84.97, text: "Non-indexed pages bhi index hone lagte hain!" },
  { startSec: 84.97, endSec: 91.33, text: 'Comment "LINKS" — prompt direct DM mein!' },
];

// ---------------------------------------------------------------------------
// Scene 1 (0 - 176f | 0.00s - 5.87s): STARTING VIDEO 1.m4v + Proof Elements Above
// ---------------------------------------------------------------------------
const Scene1ProofHook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const countVal = Math.round(
    interpolate(frame, [95, 160], [20.7, 176], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    })
  );

  const badgePop = spring({
    frame: Math.max(0, frame - 115),
    fps,
    config: { damping: 13, stiffness: 210 },
  });

  return (
    <AbsoluteFill>
      {/* Live Starting Video (1.m4v) blended seamlessly into studio paper above head */}
      <BlendedRawVideo
        name="Starting Video (1.m4v)"
        src="gsc-reel/1.m4v"
        trimBefore={0}
        topOffsetPx={115}
        fadeStartPx={530}
        fadeEndPx={795}
        scale={1.03}
      />

      <TopTelemetryBar leftLabel="// 01 · real proof" rightLabel="176K INDEXED" />
      <NarrativeHeadline
        segments={[
          { text: "Maine apni site ke indexed pages " },
          { text: "20.7K → 176K", italicRed: true },
          { text: " tak pahuncha diye" },
        ]}
      />

      {/* Before Card pops in above-left on "yahan se" */}
      <Sequence from={46} layout="none">
        <WindowCard
          title="BEFORE · 20.7K"
          rotateDeg={-2.5}
          style={{
            position: "absolute",
            top: 405,
            left: 64,
            width: 455,
            zIndex: 20,
          }}
        >
          <Img
            src={staticFile("gsc-reel/gsc-before.png")}
            style={{ width: "100%", height: "auto", display: "block" }}
          />
        </WindowCard>
      </Sequence>

      {/* After Card pops in above-right on "yahan tak" */}
      <Sequence from={92} layout="none">
        <WindowCard
          title="AFTER · 176K"
          rotateDeg={2}
          style={{
            position: "absolute",
            top: 418,
            right: 64,
            width: 465,
            zIndex: 24,
          }}
        >
          <Img
            src={staticFile("gsc-reel/gsc-after.png")}
            style={{ width: "100%", height: "auto", display: "block" }}
          />
        </WindowCard>
      </Sequence>

      {/* Proof Badges cleanly above head */}
      <div
        style={{
          position: "absolute",
          top: 660,
          left: 64,
          right: 64,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          scale: `${badgePop}`,
          zIndex: 30,
        }}
      >
        <div
          style={{
            backgroundColor: THEME.green,
            color: "#FFFFFF",
            fontFamily: DISPLAY_CONDENSED,
            fontSize: 48,
            padding: "8px 22px",
            borderRadius: 14,
            border: `3px solid ${THEME.ink}`,
            boxShadow: "0 14px 30px rgba(15,157,88,0.28)",
          }}
        >
          {countVal}K INDEXED
        </div>
        <div
          style={{
            backgroundColor: THEME.red,
            color: "#FFFFFF",
            fontFamily: MONO_UI,
            fontWeight: 700,
            fontSize: 22,
            padding: "12px 20px",
            borderRadius: 14,
            border: `3px solid ${THEME.ink}`,
          }}
        >
          8.5× GROWTH
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 2 (150 - 465f | 5.00s - 15.50s): Avatar UP-Right, Elements Shift DOWN!
// ---------------------------------------------------------------------------
const Scene2Problem: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const isStopPhase = frame >= 248; // 13.26s: "toh yeh tarika chhod do!"
  const xPop = spring({
    frame: Math.max(0, frame - 252),
    fps,
    config: { damping: 12, stiffness: 240 },
  });

  return (
    <AbsoluteFill>
      <TopTelemetryBar leftLabel="// 02 · the mistake" rightLabel="15.5K STUCK" />
      <NarrativeHeadline
        segments={[
          { text: "Still submitting URLs " },
          { text: "one by one", italicRed: true },
          { text: " for indexing?" },
        ]}
      />

      {/* Problem Speech Card beside upper-right Avatar */}
      <div style={{ position: "absolute", top: 430, left: 64, width: 520, zIndex: 18 }}>
        <StepSpeechCard
          badgeNum="1"
          badgeTag="PROBLEM"
          promptText="Website ke bahut saare pages 'Not Indexed' hain?"
          rightGlyph="?"
          delayFrames={6}
        />
      </div>

      {/* Main Elements Shifted DOWN Below Avatar */}
      <div
        style={{
          position: "absolute",
          top: 1085,
          left: 64,
          right: 64,
          display: "flex",
          gap: 24,
          justifyContent: "center",
          zIndex: 15,
        }}
      >
        <WindowCard
          title="MANUAL URL INSPECTION"
          dark
          rotateDeg={-2}
          delayFrames={30}
          style={{ width: 440, paddingBottom: 24 }}
        >
          <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 14 }}>
            {["/blog/post-101  →  Request", "/blog/post-102  →  Request", "/blog/post-103  →  Quota Limit!"].map(
              (row, i) => (
                <div
                  key={row}
                  style={{
                    backgroundColor: i === 2 ? "rgba(214,51,51,0.22)" : "#23252A",
                    color: i === 2 ? "#FCA5A5" : "#E2E8F0",
                    fontFamily: MONO_UI,
                    fontSize: 20,
                    padding: "14px 16px",
                    borderRadius: 12,
                    border: i === 2 ? `1.5px solid ${THEME.red}` : "1px solid rgba(255,255,255,0.08)",
                  }}
                >
                  {row}
                </div>
              )
            )}
          </div>
        </WindowCard>

        <WindowCard
          title="INDEXING STATUS"
          rotateDeg={2}
          delayFrames={48}
          style={{ width: 460 }}
        >
          <div style={{ padding: 22 }}>
            <div
              style={{
                backgroundColor: "#8E8E93",
                color: "#FFFFFF",
                borderRadius: 16,
                padding: "22px 24px",
                marginBottom: 16,
              }}
            >
              <div style={{ fontFamily: SANS_UI, fontSize: 20, opacity: 0.9 }}>
                Not indexed
              </div>
              <div style={{ fontFamily: SANS_UI, fontWeight: 800, fontSize: 54 }}>
                15.5K
              </div>
              <div style={{ fontFamily: SANS_UI, fontSize: 18, opacity: 0.85 }}>
                Discovered — currently not indexed
              </div>
            </div>
            <div style={{ fontFamily: MONO_UI, fontSize: 18, color: THEME.red, fontWeight: 700 }}>
              ✗ 1×1 manual = 15,500 clicks?!
            </div>
          </div>
        </WindowCard>
      </div>

      {/* Giant Red X Stamp over the lower cards at 13.5s */}
      {isStopPhase && (
        <div
          style={{
            position: "absolute",
            top: 1045,
            left: 0,
            right: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
            scale: `${interpolate(xPop, [0, 1], [1.45, 1])}`,
            opacity: interpolate(xPop, [0, 0.3], [0, 1], { extrapolateRight: "clamp" }),
            zIndex: 40,
          }}
        >
          <svg width="260" height="260" viewBox="0 0 200 200" fill="none">
            <path
              d="M30 30 L170 170 M170 30 L30 170"
              stroke={THEME.red}
              strokeWidth="34"
              strokeLinecap="round"
            />
          </svg>
          <StampBanner text="STOP DOING THIS" fontSize={78} />
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 3 (494 - 848f | 16.47s - 28.27s): LIVE 2.m4v (0..122f) -> AVATAR (122..354f)
// ---------------------------------------------------------------------------
const Scene3Solution: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const isLivePart = frame < 122;

  const folderPop = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 170 },
  });

  const barProgress = interpolate(frame, [130, 310], [0.15, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <AbsoluteFill>
      {/* Live 2.m4v ("Kyunki aaj main aapke liye lekar aaya hoon ek aasan sa tarika") */}
      {isLivePart && (
        <BlendedRawVideo
          name="Solution Intro Video (2.m4v)"
          src="gsc-reel/2.m4v"
          trimBefore={176}
          topOffsetPx={115}
          fadeStartPx={530}
          fadeEndPx={795}
          scale={1.03}
        />
      )}

      <TopTelemetryBar leftLabel="// 03 · the solution" rightLabel="100% LEGIT" />
      <NarrativeHeadline
        segments={[
          { text: "Ek aasan tarika — " },
          { text: "100% legit", italicRed: true },
          { text: " & pure auto-pilot" },
        ]}
      />

      {/* Stamp Banner */}
      <div style={{ position: "absolute", top: 415, left: 64, right: 64, textAlign: "center", zIndex: 25 }}>
        <StampBanner text="AUTO-PILOT INDEXING" color={THEME.ink} fontSize={74} />
      </div>

      {/* macOS Blue Folder Card cleanly above live video head (and stays up when avatar enters) */}
      <div
        style={{
          position: "absolute",
          top: 525,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 32,
          scale: `${interpolate(folderPop, [0, 1], [0.85, 1])}`,
          zIndex: 20,
        }}
      >
        <div
          style={{
            width: 820,
            backgroundColor: "#FFFFFF",
            border: `3px solid ${THEME.ink}`,
            borderRadius: 28,
            padding: "24px 30px",
            boxShadow: "0 24px 55px rgba(24,23,21,0.14)",
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div
                style={{
                  width: 52,
                  height: 44,
                  borderRadius: 10,
                  backgroundColor: "#60A5FA",
                  border: `2.5px solid ${THEME.ink}`,
                }}
              />
              <span style={{ fontFamily: SANS_UI, fontWeight: 800, fontSize: 30, color: THEME.ink }}>
                internal-link-engine
              </span>
            </div>
            <span
              style={{
                backgroundColor: THEME.green,
                color: "#FFFFFF",
                fontFamily: MONO_UI,
                fontWeight: 700,
                fontSize: 20,
                padding: "8px 18px",
                borderRadius: 999,
              }}
            >
              ✓ 100% LEGIT
            </span>
          </div>

          <div style={{ display: "flex", gap: 16 }}>
            {["GSC Reports", "AI Compare", "Internal Links", "Auto-Index"].map((pill, idx) => (
              <div
                key={pill}
                style={{
                  flex: 1,
                  backgroundColor: idx === 3 ? THEME.red : "#F3EFE7",
                  color: idx === 3 ? "#FFFFFF" : THEME.ink,
                  border: `2px solid ${THEME.ink}`,
                  borderRadius: 14,
                  padding: "14px 10px",
                  textAlign: "center",
                  fontFamily: SANS_UI,
                  fontWeight: 700,
                  fontSize: 20,
                }}
              >
                {pill}
              </div>
            ))}
          </div>
        </div>

        {/* Live Indexing Bar Surge Preview (appears as 3D Avatar takes over at frame 122) */}
        {!isLivePart && (
          <Sequence from={122} layout="none">
            <WindowCard title="AUTOPILOT CRAWL SURGE" dark style={{ width: 820 }}>
              <div style={{ padding: "24px 28px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
                  <span style={{ fontFamily: MONO_UI, fontSize: 20, color: "#94A3B8" }}>
                    GOOGLE INDEXING VELOCITY
                  </span>
                  <span style={{ fontFamily: MONO_UI, fontWeight: 700, fontSize: 22, color: "#4ADE80" }}>
                    +{Math.round(barProgress * 155)}K PAGES
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 140 }}>
                  {Array.from({ length: 18 }).map((_, idx) => {
                    const barH = 30 + idx * 6 * barProgress;
                    return (
                      <div
                        key={idx}
                        style={{
                          flex: 1,
                          height: Math.min(135, barH),
                          backgroundColor: idx > 4 ? THEME.green : "#64748B",
                          borderRadius: "6px 6px 2px 2px",
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            </WindowCard>
          </Sequence>
        )}
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 4 (819 - 1080f | 27.30s - 36.00s): Avatar MIDDLE, Proof Above & Stamp Below!
// ---------------------------------------------------------------------------
const Scene4ProofCallback: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardPop = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 170 },
  });

  return (
    <AbsoluteFill>
      <TopTelemetryBar leftLabel="// 04 · live results" rightLabel="30/11/2026" />
      <NarrativeHeadline
        segments={[
          { text: "Isi method se maine " },
          { text: "176,000+", italicRed: true },
          { text: " pages index kiye hain" },
        ]}
      />

      {/* Proof Card ABOVE Middle Avatar */}
      <WindowCard
        title="GOOGLE SEARCH CONSOLE · PAGES"
        style={{
          position: "absolute",
          top: 415,
          left: 84,
          right: 84,
          scale: `${interpolate(cardPop, [0, 1], [0.9, 1])}`,
          zIndex: 20,
        }}
      >
        <Img
          src={staticFile("gsc-reel/gsc-after.png")}
          style={{ width: "100%", height: "auto", display: "block" }}
        />
      </WindowCard>

      {/* Big Stamp Banner BELOW Middle Avatar */}
      <Sequence from={140} layout="none">
        <div
          style={{
            position: "absolute",
            top: 1475,
            left: 64,
            right: 64,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 14,
            zIndex: 28,
          }}
        >
          <div
            style={{
              backgroundColor: THEME.ink,
              color: "#FFFFFF",
              fontFamily: MONO_UI,
              fontWeight: 700,
              fontSize: 22,
              padding: "10px 22px",
              borderRadius: 12,
            }}
          >
            STEP-BY-STEP WALKTHROUGH ↓
          </div>
          <StampBanner text="HOW IT WORKS" color={THEME.red} fontSize={92} />
        </div>
      </Sequence>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 5 (1080 - 1395f | 36.00s - 46.50s): Animated GSC -> Pages -> Export -> CSV
// ---------------------------------------------------------------------------
const Scene5GscExport: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Animated 4-step walkthrough inside 315 frames:
  // 0..84f   (36.0-38.8s): Open Google Search Console & click "Start now"
  // 84..174f (38.8-41.8s): Move cursor down sidebar to "Pages" & click
  // 174..248f(41.8-44.3s): Click EXPORT -> open dropdown -> hover & click "Download CSV"
  // 248..315f(44.3-46.5s): Both CSV files download with animated progress bars
  const phase = frame < 84 ? 1 : frame < 174 ? 2 : frame < 248 ? 3 : 4;

  // Smooth cursor path across all 3 interactive phases
  const cursorX =
    frame < 84
      ? interpolate(frame, [12, 54], [690, 232], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.22, 1, 0.36, 1),
        })
      : frame < 174
        ? interpolate(frame, [88, 134], [300, 224], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.22, 1, 0.36, 1),
          })
        : frame < 208
          ? interpolate(frame, [174, 204], [340, 815], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.22, 1, 0.36, 1),
            })
          : interpolate(frame, [212, 240], [815, 760], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.22, 1, 0.36, 1),
            });

  const cursorY =
    frame < 84
      ? interpolate(frame, [12, 54], [650, 880], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.22, 1, 0.36, 1),
        })
      : frame < 174
        ? interpolate(frame, [88, 134], [585, 768], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.22, 1, 0.36, 1),
          })
        : frame < 208
          ? interpolate(frame, [174, 204], [750, 560], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.22, 1, 0.36, 1),
            })
          : interpolate(frame, [212, 240], [560, 690], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.22, 1, 0.36, 1),
            });

  const clickAt =
    frame < 84 ? 56 : frame < 174 ? 136 : frame < 224 ? 206 : 242;

  const dropdownOpen = interpolate(frame, [206, 220], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const csvProgress = interpolate(frame, [248, 295], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const csvPop = spring({
    frame: Math.max(0, frame - 244),
    fps,
    config: { damping: 14, stiffness: 190 },
  });

  const stepLabels = [
    "1. Open GSC",
    "2. Click Pages",
    "3. Export",
    "4. Download CSV",
  ];

  return (
    <AbsoluteFill>
      <TopTelemetryBar
        leftLabel={`// 05 · gsc walkthrough ${phase}/4`}
        rightLabel={stepLabels[phase - 1].toUpperCase()}
      />
      <NarrativeHeadline
        segments={
          phase === 1
            ? [
                { text: "Step 1: Open " },
                { text: "Google Search Console", italicRed: true },
              ]
            : phase === 2
              ? [
                  { text: "Step 2: Move to " },
                  { text: "Pages report", italicRed: true },
                  { text: " & click" },
                ]
              : [
                  { text: "Step 3: Click Export → " },
                  { text: "Download CSV", italicRed: true },
                  { text: " for both" },
                ]
        }
      />

      {/* Live 4-Step Progress Pills */}
      <div
        style={{
          position: "absolute",
          top: 392,
          left: 64,
          right: 64,
          display: "flex",
          gap: 10,
          zIndex: 35,
        }}
      >
        {stepLabels.map((lbl, idx) => {
          const isDone = idx + 1 < phase;
          const isCurrent = idx + 1 === phase;
          return (
            <div
              key={lbl}
              style={{
                flex: 1,
                backgroundColor: isCurrent
                  ? THEME.red
                  : isDone
                    ? THEME.green
                    : "#FFFFFF",
                color: isCurrent || isDone ? "#FFFFFF" : THEME.inkMuted,
                border: `2px solid ${THEME.ink}`,
                borderRadius: 12,
                padding: "8px 6px",
                textAlign: "center",
                fontFamily: MONO_UI,
                fontWeight: 700,
                fontSize: 16,
              }}
            >
              {isDone ? `✓ ${lbl}` : lbl}
            </div>
          );
        })}
      </div>

      {/* Phase 1: GSC Landing Page + Zoom onto Start Now */}
      {phase === 1 && (
        <WindowCard
          title="search.google.com/search-console"
          style={{
            position: "absolute",
            top: 460,
            left: 64,
            right: 64,
            zIndex: 20,
          }}
        >
          <div style={{ overflow: "hidden", position: "relative" }}>
            <Img
              src={staticFile("gsc-reel/gsc-home.png")}
              style={{
                width: "100%",
                height: "auto",
                display: "block",
                scale: `${interpolate(frame, [0, 84], [1.0, 1.09], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                })}`,
                transformOrigin: "20% 88%",
              }}
            />
            {frame >= 56 && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backgroundColor: "rgba(255,255,255,0.22)",
                  opacity: interpolate(frame, [56, 70], [1, 0], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                }}
              />
            )}
          </div>
        </WindowCard>
      )}

      {/* Phase 2: Full GSC Dashboard (Sidebar Overview -> Pages + Preview Panel) */}
      {phase === 2 && (
        <WindowCard
          title="Google Search Console · Indexing"
          style={{
            position: "absolute",
            top: 460,
            left: 64,
            right: 64,
            height: 750,
            zIndex: 20,
          }}
        >
          <div style={{ display: "flex", height: "calc(100% - 46px)", backgroundColor: "#FFFFFF" }}>
            {/* Left Sidebar Switching Overview -> Pages */}
            <div
              style={{
                width: 370,
                height: "100%",
                borderRight: "2px solid rgba(24,23,21,0.08)",
                overflow: "hidden",
                position: "relative",
              }}
            >
              <Img
                src={staticFile(
                  frame < 130
                    ? "gsc-reel/gsc-sidebar-overview.png"
                    : "gsc-reel/gsc-sidebar-pages.png"
                )}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  objectPosition: "top left",
                  display: "block",
                }}
              />
              {/* Hover / Click Focus Ring on Pages */}
              {frame >= 122 && (
                <div
                  style={{
                    position: "absolute",
                    top: 244,
                    left: 10,
                    right: 26,
                    height: 48,
                    borderRadius: 999,
                    border: `3px solid ${THEME.red}`,
                    backgroundColor: "rgba(214, 51, 51, 0.12)",
                  }}
                />
              )}
            </div>

            {/* Right Main Panel Preview */}
            <div
              style={{
                flex: 1,
                padding: 28,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                gap: 16,
                backgroundColor: "#F8FAFC",
              }}
            >
              <div style={{ fontFamily: MONO_UI, fontSize: 18, color: THEME.inkMuted }}>
                {frame >= 138 ? "LOADING PAGES REPORT..." : "SELECTING INDEXING → PAGES"}
              </div>
              <div
                style={{
                  opacity: frame >= 138 ? 1 : 0.4,
                  borderRadius: 16,
                  overflow: "hidden",
                  border: "2px solid rgba(24,23,21,0.1)",
                }}
              >
                <Img
                  src={staticFile("gsc-reel/gsc-before.png")}
                  style={{ width: "100%", height: "auto", display: "block" }}
                />
              </div>
            </div>
          </div>
        </WindowCard>
      )}

      {/* Phase 3 & 4: Pages Report with Animated EXPORT -> Download CSV + Downloaded Files */}
      {(phase === 3 || phase === 4) && (
        <>
          <WindowCard
            title="Google Search Console · Pages Report"
            style={{
              position: "absolute",
              top: 460,
              left: 64,
              right: 64,
              height: 540,
              zIndex: 20,
            }}
          >
            <div style={{ position: "relative", width: "100%", height: "100%", backgroundColor: "#FFFFFF" }}>
              {/* Top Report Header with EXPORT Button */}
              <div
                style={{
                  height: 76,
                  padding: "0 28px",
                  borderBottom: "1px solid #E5E7EB",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div style={{ fontFamily: SANS_UI, fontWeight: 700, fontSize: 28, color: THEME.ink }}>
                  Page indexing
                </div>
                <div
                  style={{
                    backgroundColor: frame >= 206 ? "#CBD5E1" : "#E2E8F0",
                    color: "#334155",
                    fontFamily: MONO_UI,
                    fontWeight: 700,
                    fontSize: 20,
                    padding: "10px 22px",
                    borderRadius: 8,
                    border: frame >= 198 && frame < 214 ? `2.5px solid ${THEME.red}` : "1px solid #CBD5E1",
                  }}
                >
                  ⬇ EXPORT
                </div>
              </div>

              {/* Underlying Pages Chart */}
              <Img
                src={staticFile("gsc-reel/gsc-before.png")}
                style={{ width: "100%", height: "auto", display: "block" }}
              />

              {/* Animated Export Menu Dropdown Screenshot */}
              {frame >= 206 && (
                <div
                  style={{
                    position: "absolute",
                    top: 6,
                    right: 14,
                    width: 330,
                    borderRadius: 16,
                    overflow: "hidden",
                    boxShadow: "0 20px 45px rgba(0,0,0,0.22)",
                    border: `2.5px solid ${THEME.ink}`,
                    scale: `1 ${dropdownOpen}`,
                    transformOrigin: "top right",
                    zIndex: 30,
                  }}
                >
                  <Img
                    src={staticFile("gsc-reel/gsc-export-menu.png")}
                    style={{ width: "100%", height: "auto", display: "block" }}
                  />
                  {/* Highlight on Download CSV row */}
                  {frame >= 230 && (
                    <div
                      style={{
                        position: "absolute",
                        top: 152,
                        left: 120,
                        right: 20,
                        height: 46,
                        borderRadius: 10,
                        border: `3px solid ${THEME.red}`,
                        backgroundColor: "rgba(214, 51, 51, 0.12)",
                      }}
                    />
                  )}
                </div>
              )}
            </div>
          </WindowCard>

          {/* Animated CSV Downloads Pop-Out */}
          {frame >= 244 && (
            <div
              style={{
                position: "absolute",
                top: 1025,
                left: 64,
                right: 64,
                display: "flex",
                gap: 20,
                scale: `${csvPop}`,
                zIndex: 28,
              }}
            >
              {[
                { name: "indexed-pages.csv", sub: "20.7K Indexed URLs", color: THEME.green },
                { name: "non-indexed.csv", sub: "15.5K Non-Indexed URLs", color: THEME.red },
              ].map((csv) => (
                <div
                  key={csv.name}
                  style={{
                    flex: 1,
                    backgroundColor: "#FFFFFF",
                    border: `3px solid ${csv.color}`,
                    borderRadius: 20,
                    padding: "18px 22px",
                    boxShadow: "0 16px 36px rgba(24,23,21,0.16)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontFamily: MONO_UI, fontWeight: 700, fontSize: 21, color: csv.color }}>
                      📄 {csv.name}
                    </span>
                    <span style={{ fontFamily: MONO_UI, fontWeight: 700, fontSize: 18, color: csv.color }}>
                      {Math.round(csvProgress)}%
                    </span>
                  </div>
                  <div style={{ fontFamily: SANS_UI, fontSize: 18, color: THEME.inkMuted, marginTop: 4 }}>
                    {csv.sub}
                  </div>
                  <div
                    style={{
                      marginTop: 10,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: "#E5E7EB",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${csvProgress}%`,
                        height: "100%",
                        backgroundColor: csv.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {frame < 258 && (
        <AnimatedPointer x={cursorX} y={cursorY} clickAtFrame={clickAt} />
      )}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 6 (1395 - 1602f | 46.50s - 53.40s): Avatar UP-Left, Prompt Terminal DOWN!
// ---------------------------------------------------------------------------
const Scene6AiPrompt: React.FC = () => {
  return (
    <AbsoluteFill>
      <TopTelemetryBar leftLabel="// 06 · ai step" rightLabel="CLAUDE / MUSE" />
      <NarrativeHeadline
        segments={[
          { text: "Dono CSVs " },
          { text: "Claude ya Muse", italicRed: true },
          { text: " mein upload karke yeh prompt do" },
        ]}
      />

      {/* Upload Badges Floating Right Beside Upper-Left Avatar */}
      <div
        style={{
          position: "absolute",
          top: 615,
          right: 64,
          width: 470,
          display: "flex",
          flexDirection: "column",
          gap: 16,
          zIndex: 25,
        }}
      >
        <div
          style={{
            backgroundColor: "#FFFFFF",
            border: `3px solid ${THEME.green}`,
            borderRadius: 18,
            padding: "16px 22px",
            boxShadow: "0 14px 30px rgba(24,23,21,0.12)",
            fontFamily: MONO_UI,
            fontWeight: 700,
            fontSize: 22,
            color: THEME.green,
          }}
        >
          📄 indexed-pages.csv ↑
        </div>
        <div
          style={{
            backgroundColor: "#FFFFFF",
            border: `3px solid ${THEME.red}`,
            borderRadius: 18,
            padding: "16px 22px",
            boxShadow: "0 14px 30px rgba(24,23,21,0.12)",
            fontFamily: MONO_UI,
            fontWeight: 700,
            fontSize: 22,
            color: THEME.red,
          }}
        >
          📄 non-indexed.csv ↑
        </div>
      </div>

      {/* Prompt Terminal Shifted DOWN Below Avatar */}
      <div
        style={{
          position: "absolute",
          top: 1090,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 26,
          zIndex: 22,
        }}
      >
        <TerminalPromptBox
          badgeLabel="Claude / Muse AI"
          promptText="Compare indexed.csv vs non-indexed.csv and give me an internal linking guide mapping every non-indexed URL to relevant indexed pages."
          typingStartFrame={18}
          typingEndFrame={135}
        />

        <div
          style={{
            backgroundColor: THEME.red,
            color: "#FFFFFF",
            fontFamily: DISPLAY_CONDENSED,
            fontSize: 44,
            letterSpacing: "0.03em",
            padding: "12px 34px",
            borderRadius: 14,
            border: `3px solid ${THEME.ink}`,
            boxShadow: "0 14px 30px rgba(214,51,51,0.28)",
          }}
        >
          1 SIMPLE PROMPT → FULL LINK MAP
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 7 (1602 - 2085f | 53.40s - 69.50s): HOW PROMPT WORKS — Compare & Map
// ---------------------------------------------------------------------------
const Scene7CompareGuide: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const row1 = spring({ frame: Math.max(0, frame - 190), fps, config: { damping: 15, stiffness: 180 } });
  const row2 = spring({ frame: Math.max(0, frame - 240), fps, config: { damping: 15, stiffness: 180 } });
  const row3 = spring({ frame: Math.max(0, frame - 290), fps, config: { damping: 15, stiffness: 180 } });

  return (
    <AbsoluteFill>
      <TopTelemetryBar leftLabel="// 07 · how it works" rightLabel="LINK GUIDE" />
      <NarrativeHeadline
        segments={[
          { text: "AI compares both & creates your " },
          { text: "internal linking", italicRed: true },
          { text: " guide" },
        ]}
      />

      {/* Top Comparison Diagram */}
      <div
        style={{
          position: "absolute",
          top: 435,
          left: 64,
          right: 64,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 18,
          zIndex: 20,
        }}
      >
        <div
          style={{
            flex: 1,
            backgroundColor: THEME.green,
            color: "#FFFFFF",
            borderRadius: 22,
            border: `3px solid ${THEME.ink}`,
            padding: "22px 24px",
            boxShadow: "0 16px 34px rgba(15,157,88,0.24)",
          }}
        >
          <div style={{ fontFamily: MONO_UI, fontSize: 18, opacity: 0.9 }}>SOURCE</div>
          <div style={{ fontFamily: DISPLAY_CONDENSED, fontSize: 48 }}>INDEXED PAGES</div>
          <div style={{ fontFamily: SANS_UI, fontSize: 20, marginTop: 4 }}>High crawl authority</div>
        </div>

        <div
          style={{
            fontFamily: DISPLAY_CONDENSED,
            fontSize: 44,
            color: THEME.red,
            padding: "0 6px",
          }}
        >
          ⇄
        </div>

        <div
          style={{
            flex: 1,
            backgroundColor: "#FFFFFF",
            color: THEME.ink,
            borderRadius: 22,
            border: `3px solid ${THEME.ink}`,
            padding: "22px 24px",
            boxShadow: "0 16px 34px rgba(24,23,21,0.12)",
          }}
        >
          <div style={{ fontFamily: MONO_UI, fontSize: 18, color: THEME.red }}>TARGET</div>
          <div style={{ fontFamily: DISPLAY_CONDENSED, fontSize: 48 }}>NON-INDEXED</div>
          <div style={{ fontFamily: SANS_UI, fontSize: 20, color: THEME.inkMuted, marginTop: 4 }}>
            Needs internal links
          </div>
        </div>
      </div>

      {/* Actionable Output Guide Rows */}
      <WindowCard
        title="AI INTERNAL LINKING PLAN.MD"
        dark
        style={{
          position: "absolute",
          top: 660,
          left: 64,
          right: 64,
          zIndex: 22,
        }}
      >
        <div style={{ padding: "24px 26px", display: "flex", flexDirection: "column", gap: 16 }}>
          {[
            { src: "/best-seo-tools", anchor: '"indexing guide"', dst: "/fix-crawl-errors", p: row1 },
            { src: "/ai-writing-tips", anchor: '"content workflow"', dst: "/ai-blog-agents", p: row2 },
            { src: "/wordpress-setup", anchor: '"schema checklist"', dst: "/seo-schema-2026", p: row3 },
          ].map((item, idx) => (
            <div
              key={idx}
              style={{
                backgroundColor: "#23252A",
                borderRadius: 16,
                padding: "16px 20px",
                border: "1px solid rgba(255,255,255,0.08)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                opacity: interpolate(item.p, [0, 1], [0, 1]),
                translate: `0px ${interpolate(item.p, [0, 1], [24, 0])}px`,
              }}
            >
              <div>
                <div style={{ fontFamily: MONO_UI, fontSize: 18, color: "#4ADE80" }}>
                  FROM: {item.src}
                </div>
                <div style={{ fontFamily: MONO_UI, fontSize: 18, color: "#FCA5A5", marginTop: 4 }}>
                  LINK TO: {item.dst}
                </div>
              </div>
              <div
                style={{
                  backgroundColor: THEME.red,
                  color: "#FFFFFF",
                  fontFamily: MONO_UI,
                  fontWeight: 700,
                  fontSize: 18,
                  padding: "8px 14px",
                  borderRadius: 10,
                }}
              >
                {item.anchor}
              </div>
            </div>
          ))}
        </div>
      </WindowCard>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 8 (2085 - 2520f | 69.50s - 84.00s): Avatar MIDDLE, Signal Above & Surge Below!
// ---------------------------------------------------------------------------
const Scene8GoogleSignal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const scorePop = spring({
    frame: Math.max(0, frame - 24),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const isAfterSurge = frame >= 260;

  return (
    <AbsoluteFill>
      <TopTelemetryBar leftLabel="// 08 · the trick" rightLabel="GOOGLE SIGNAL" />
      <NarrativeHeadline
        segments={[
          { text: "Internal links send Google a " },
          { text: "high-priority", italicRed: true },
          { text: " signal" },
        ]}
      />

      {/* Signal Pulse Card ABOVE Middle Avatar */}
      <div
        style={{
          position: "absolute",
          top: 425,
          left: 64,
          right: 64,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: THEME.darkBg,
          color: "#FFFFFF",
          borderRadius: 26,
          padding: "26px 30px",
          border: `3px solid ${THEME.ink}`,
          boxShadow: "0 24px 60px rgba(24,23,21,0.22)",
          zIndex: 22,
        }}
      >
        <div>
          <div style={{ fontFamily: MONO_UI, fontSize: 18, color: "#94A3B8" }}>
            // GOOGLEBOT CRAWL SIGNAL
          </div>
          <div
            style={{
              fontFamily: SANS_UI,
              fontWeight: 800,
              fontSize: 34,
              marginTop: 6,
            }}
          >
            “These pages are important”
          </div>
          <div
            style={{
              display: "inline-block",
              marginTop: 14,
              backgroundColor: THEME.green,
              color: "#FFFFFF",
              fontFamily: MONO_UI,
              fontWeight: 700,
              fontSize: 18,
              padding: "8px 18px",
              borderRadius: 999,
            }}
          >
            ✓ INDEXING TRIGGERED
          </div>
        </div>

        <div
          style={{
            width: 145,
            height: 145,
            borderRadius: 73,
            border: `10px solid ${THEME.green}`,
            backgroundColor: "#23252A",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            scale: `${scorePop}`,
            flexShrink: 0,
          }}
        >
          <span style={{ fontFamily: DISPLAY_CONDENSED, fontSize: 52, lineHeight: 1 }}>
            9.8
          </span>
          <span style={{ fontFamily: MONO_UI, fontSize: 16, color: "#94A3B8" }}>/ 10</span>
        </div>
      </div>

      {/* Live Surge Proof Screenshot BELOW Middle Avatar */}
      <WindowCard
        title={isAfterSurge ? "RESULT: NON-INDEXED → INDEXED ✓" : "GOOGLE SEARCH CONSOLE · LIVE"}
        style={{
          position: "absolute",
          top: 1380,
          left: 84,
          right: 84,
          zIndex: 22,
        }}
      >
        <Img
          src={staticFile("gsc-reel/gsc-after.png")}
          style={{ width: "100%", height: "auto", display: "block" }}
        />
      </WindowCard>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scene 9 (2520 - 2712f | 84.00s - 90.40s): CTA — Comment "LINKS"
// ---------------------------------------------------------------------------
const Scene9CommentCta: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const letters = ["L", "I", "N", "K", "S"];

  return (
    <AbsoluteFill>
      <TopTelemetryBar leftLabel="// 09 · get the prompt" rightLabel="COMMENT LINKS" />
      <NarrativeHeadline
        segments={[
          { text: "Comment " },
          { text: "LINKS,", italicRed: true },
          { text: " aur prompt seedha aapke DM mein" },
        ]}
      />

      {/* 5 Popping Crimson Letter Tiles (cloned 1:1 from 44.5s S-K-I-L-L!) */}
      <div
        style={{
          position: "absolute",
          top: 465,
          left: 64,
          right: 64,
          display: "flex",
          justifyContent: "center",
          gap: 18,
          zIndex: 25,
        }}
      >
        {letters.map((ch, idx) => {
          const pop = spring({
            frame: Math.max(0, frame - idx * 5),
            fps,
            config: { damping: 12, stiffness: 220 },
          });
          return (
            <div
              key={idx}
              style={{
                width: 145,
                height: 165,
                backgroundColor: THEME.red,
                color: "#FFFFFF",
                borderRadius: 24,
                border: `4px solid ${THEME.ink}`,
                boxShadow: "0 18px 36px rgba(214,51,51,0.32)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: DISPLAY_CONDENSED,
                fontSize: 108,
                rotate: `${idx % 2 === 0 ? -3 : 3}deg`,
                scale: `${pop}`,
              }}
            >
              {ch}
            </div>
          );
        })}
      </div>

      {/* Dark Instagram Comment Card */}
      <WindowCard
        title="Comments"
        dark
        delayFrames={24}
        style={{
          position: "absolute",
          top: 685,
          left: 64,
          right: 64,
          zIndex: 22,
        }}
      >
        <div style={{ padding: "24px 28px", display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 26,
                backgroundColor: THEME.red,
                color: "#FFFFFF",
                fontFamily: SANS_UI,
                fontWeight: 800,
                fontSize: 22,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              U
            </div>
            <div>
              <div style={{ fontFamily: SANS_UI, fontSize: 20, color: "#94A3B8" }}>
                you · Just now
              </div>
              <div style={{ fontFamily: SANS_UI, fontWeight: 800, fontSize: 32, color: "#FFFFFF" }}>
                LINKS
              </div>
            </div>
          </div>

          <div
            style={{
              backgroundColor: "#23252A",
              borderRadius: 16,
              padding: "18px 22px",
              borderLeft: `5px solid ${THEME.green}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span style={{ fontFamily: SANS_UI, fontWeight: 700, fontSize: 24, color: "#FFFFFF" }}>
              📩 Prompt sent directly to your DM!
            </span>
            <span style={{ fontFamily: MONO_UI, fontSize: 18, color: "#4ADE80" }}>
              DELIVERED ✓
            </span>
          </div>
        </div>
      </WindowCard>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Master Composition (91.33s | 2740 frames @ 30fps)
// ---------------------------------------------------------------------------
export const GscIndexingReel: React.FC<GscIndexingReelProps> = ({
  showCaptions,
  showAvatar,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  const visemeArr = lipSyncData as ReadonlyArray<number>;
  // Exact frame mapping into Voice message.mp3 so avatar lip-sync matches audio 1:1
  const isLiveFootage = frame < 176 || (frame >= 494 && frame < 616);
  const voiceFrameIdx =
    frame < 494 ? 152 + (frame - 176) : 587 + (frame - 616);
  const visemeIndex =
    visemeArr[Math.max(0, Math.min(voiceFrameIdx, visemeArr.length - 1))] ?? 0;

  const activeCaption = CAPTIONS.find(
    (c) => currentSec >= c.startSec && currentSec < c.endSec
  );

  // Full 2D Stage Choreography aligned to shifted scene boundaries (+29f from S3B onward):
  // S1 (0..176):     Live 1.m4v (Avatar hidden)
  // S2 (176..494):   UP-Right (x=785, bottom=860, h=420) — Elements DOWN
  // S3A (494..616):  Live 2.m4v (Avatar hidden)
  // S3B (616..848):  DOWN-Left (x=270, bottom=-16, h=510) — Elements UP
  // S4 (848..1109):  Middle (x=540, bottom=470, h=430) — Proof above, Stamp below
  // S5 (1109..1424): DOWN-Right (x=820, bottom=-16, h=500) — Interactive GSC UP
  // S6 (1424..1631): UP-Left (x=265, bottom=855, h=420) — Terminal Prompt DOWN
  // S7 (1631..2114): DOWN-Right (x=820, bottom=-16, h=500) — Link Map UP
  // S8 (2114..2549): Middle (x=540, bottom=520, h=430) — Signal above, Surge below
  // S9 (2549..2740): DOWN-Center (x=540, bottom=-16, h=530) — LINKS & DM Card UP
  const keyframes = [
    0, 176, 195, 484, 510, 616, 636, 838, 864, 1099, 1124, 1414, 1439, 1621,
    1646, 2104, 2129, 2534, 2564, 2740,
  ];

  const ease = Easing.bezier(0.22, 1, 0.36, 1);

  const avatarX = interpolate(
    frame,
    keyframes,
    [
      785, 785, 785, 785, 270, 270, 270, 270, 540, 540, 820, 820, 265, 265, 820,
      820, 540, 540, 540, 540,
    ],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease }
  );

  const avatarBottom = interpolate(
    frame,
    keyframes,
    [
      860, 860, 860, 860, -16, -16, -16, -16, 470, 470, -16, -16, 855, 855, -16,
      -16, 520, 520, -16, -16,
    ],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease }
  );

  const avatarHeight = interpolate(
    frame,
    keyframes,
    [
      420, 420, 420, 420, 510, 510, 510, 510, 430, 430, 500, 500, 420, 420, 500,
      500, 430, 430, 530, 530,
    ],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease }
  );

  const captionSide: "left" | "right" | "center" = isLiveFootage
    ? "center"
    : avatarBottom > 350
      ? "center"
      : avatarX < 540
        ? "right"
        : "left";

  return (
    <AbsoluteFill style={{ backgroundColor: THEME.cream, overflow: "hidden" }}>
      <EditorialPaperBg />

      <Track name="Visual Scenes">
        <Sequence name="1 · Starting Video (1.m4v Hook)" durationInFrames={176}>
          <Scene1ProofHook />
        </Sequence>
        <Sequence name="2 · Problem (Stop 1×1)" from={176} durationInFrames={318}>
          <Scene2Problem />
        </Sequence>
        <Sequence name="3 · Solution (2.m4v + Auto-Pilot)" from={494} durationInFrames={354}>
          <Scene3Solution />
        </Sequence>
        <Sequence name="4 · Proof Callback (176K)" from={848} durationInFrames={261}>
          <Scene4ProofCallback />
        </Sequence>
        <Sequence name="5 · GSC Export Steps" from={1109} durationInFrames={315}>
          <Scene5GscExport />
        </Sequence>
        <Sequence name="6 · Claude/Muse Prompt" from={1424} durationInFrames={207}>
          <Scene6AiPrompt />
        </Sequence>
        <Sequence name="7 · Compare & Link Guide" from={1631} durationInFrames={483}>
          <Scene7CompareGuide />
        </Sequence>
        <Sequence name="8 · Google Signal & Surge" from={2114} durationInFrames={435}>
          <Scene8GoogleSignal />
        </Sequence>
        <Sequence name="9 · Comment LINKS CTA" from={2549} durationInFrames={191}>
          <Scene9CommentCta />
        </Sequence>
      </Track>

      {/* Halftone Dot-Matrix Transitions matching style reference */}
      <HalftoneWipeOverlay triggerFrames={[176, 494, 1109, 1631, 2114, 2549]} />

      {/* Smooth Lip-Synced Animated 3D Avatar Presenter (active whenever live video isn't on screen) */}
      {showAvatar && !isLiveFootage && (
        <PresenterAvatar
          visemeIndex={visemeIndex}
          xPosPx={avatarX}
          bottomPx={avatarBottom}
          height={avatarHeight}
        />
      )}

      {/* Kinetic Hinglish Caption Pill (automatically placed cleanly) */}
      {showCaptions && activeCaption && currentSec < 85.0 && (
        <KineticPhraseCaption text={activeCaption.text} side={captionSide} />
      )}

      {/* Matched Voiceover & Raw Video Audio Track (100% Native Lip Sync on both!) */}
      <Track name="Voiceover">
        <Audio
          name="Raw Video 1 Audio (1.m4v)"
          src={staticFile("gsc-reel/1.m4v")}
          durationInFrames={176}
          volume={0.60}
        />
        <Audio
          name="Voiceover Part 1 (Problem)"
          src={staticFile("gsc-reel/voiceover.mp3")}
          from={176}
          trimBefore={152}
          durationInFrames={318}
        />
        <Audio
          name="Raw Video 2 Audio (2.m4v)"
          src={staticFile("gsc-reel/2.m4v")}
          from={494}
          trimBefore={176}
          durationInFrames={122}
          volume={0.62}
        />
        <Audio
          name="Voiceover Part 2 (Method -> CTA)"
          src={staticFile("gsc-reel/voiceover.mp3")}
          from={616}
          trimBefore={587}
          durationInFrames={2124}
        />
      </Track>

      {/* Subtle Crisp UI Sound Effects */}
      <Track name="Sound Effects">
        <Audio name="SFX Proof Pop" src={staticFile("sfx/ding.wav")} from={92} volume={0.22} />
        <Audio name="SFX Wipe 1" src={staticFile("sfx/whoosh.wav")} from={176} volume={0.24} />
        <Audio name="SFX Stop X" src={staticFile("sfx/switch.wav")} from={426} volume={0.28} />
        <Audio name="SFX Wipe 2" src={staticFile("sfx/whoosh.wav")} from={494} volume={0.24} />
        <Audio name="SFX Wipe 3" src={staticFile("sfx/whoosh.wav")} from={1109} volume={0.24} />
        <Audio name="SFX Click GSC" src={staticFile("sfx/mouse-click.wav")} from={1165} volume={0.28} />
        <Audio name="SFX Click Pages" src={staticFile("sfx/mouse-click.wav")} from={1245} volume={0.28} />
        <Audio name="SFX Click Export" src={staticFile("sfx/mouse-click.wav")} from={1315} volume={0.28} />
        <Audio name="SFX Click CSV" src={staticFile("sfx/mouse-click.wav")} from={1351} volume={0.28} />
        <Audio name="SFX CSV Pop" src={staticFile("sfx/ding.wav")} from={1355} volume={0.22} />
        <Audio name="SFX Wipe 4" src={staticFile("sfx/whoosh.wav")} from={1631} volume={0.24} />
        <Audio name="SFX Wipe 5" src={staticFile("sfx/whoosh.wav")} from={2114} volume={0.24} />
        <Audio name="SFX Signal Ding" src={staticFile("sfx/ding.wav")} from={2138} volume={0.22} />
        <Audio name="SFX Wipe 6" src={staticFile("sfx/whoosh.wav")} from={2549} volume={0.24} />
        <Audio name="SFX Tile L" src={staticFile("sfx/switch.wav")} from={2551} volume={0.18} />
        <Audio name="SFX Tile I" src={staticFile("sfx/switch.wav")} from={2556} volume={0.18} />
        <Audio name="SFX Tile N" src={staticFile("sfx/switch.wav")} from={2561} volume={0.18} />
        <Audio name="SFX Tile K" src={staticFile("sfx/switch.wav")} from={2566} volume={0.18} />
        <Audio name="SFX Tile S" src={staticFile("sfx/ding.wav")} from={2571} volume={0.22} />
      </Track>
    </AbsoluteFill>
  );
};
