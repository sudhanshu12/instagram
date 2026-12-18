import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  AnimatedCursor,
  KineticBigHeadline,
  REEL_THEME,
  SpotlightRing,
  StudioCardShell,
} from "./components";
import { DISPLAY_FONT, MONO_FONT, UI_FONT } from "./fonts";

// ---------------------------------------------------------------------------
// SCENE 1 (0 - 410f | 0.00s - 13.66s): Hook, Millions Proof & Secret Keywords
// Uses: IMG_9307 (speaker_waist.png), gsc_metrics_crop.png, gsc_dashboard_full.png
// ---------------------------------------------------------------------------
export const Scene1HookProof: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Sub-beat A: 0-85f ("This is the most ignored SEO hack")
  // Sub-beat B: 85-245f ("millions ka traffic aur impression generate kiya hai")
  // Sub-beat C: 245-410f ("Google khud tumhe free traffic ke secret keyword de raha hai — not using it")

  const isSecretBeat = frame >= 248;

  const proofEnter = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 14, stiffness: 170 },
  });

  const proofExit = interpolate(frame, [235, 250], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const secretEnter = spring({
    frame: Math.max(0, frame - 248),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const stampPop = spring({
    frame: Math.max(0, frame - 355),
    fps,
    config: { damping: 11, stiffness: 250 },
  });

  const impressionsCount = interpolate(frame, [95, 190], [0.12, 1.39], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill>
      {/* Sub-beat A headline behind speaker */}
      {frame < 95 ? (
        <div
          style={{
            opacity: interpolate(frame, [78, 94], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <KineticBigHeadline
            text="SEO HACK"
            subtext="THE MOST IGNORED"
            top={265}
            fontSize={148}
            accent="blue"
          />
          <div
            style={{
              position: "absolute",
              top: 525,
              left: "50%",
              transform: "translateX(-50%)",
              backgroundColor: "#DC2626",
              color: "#FFFFFF",
              fontFamily: MONO_FONT,
              fontSize: 24,
              fontWeight: 700,
              padding: "10px 26px",
              borderRadius: 999,
              boxShadow: "0 12px 28px rgba(220, 38, 38, 0.28)",
              zIndex: 14,
            }}
          >
            90% MISS THIS IN GSC
          </div>
        </div>
      ) : null}

      {/* Sub-beat B: Floating 2.5D GSC Proof Screenshots (7.07.39 PM & 7.08.15 PM) */}
      {frame >= 80 && frame < 260 ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 30,
            opacity: proofExit,
            pointerEvents: "none",
          }}
        >
          {/* Animated giant metric pill above cards */}
          <div
            style={{
              position: "absolute",
              top: 235,
              left: 64,
              right: 64,
              display: "flex",
              justifyContent: "center",
              gap: 20,
              scale: `${interpolate(proofEnter, [0, 1], [0.85, 1])}`,
            }}
          >
            <div
              style={{
                backgroundColor: "#5B21B6",
                color: "#FFFFFF",
                padding: "16px 32px",
                borderRadius: 24,
                boxShadow: "0 18px 36px rgba(91, 33, 182, 0.25)",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontFamily: DISPLAY_FONT,
                  fontSize: 54,
                  fontWeight: 900,
                  lineHeight: 1,
                }}
              >
                {impressionsCount.toFixed(2)}M
              </div>
              <div
                style={{
                  fontFamily: UI_FONT,
                  fontSize: 20,
                  fontWeight: 600,
                  opacity: 0.9,
                  marginTop: 4,
                }}
              >
                TOTAL IMPRESSIONS
              </div>
            </div>
            <div
              style={{
                backgroundColor: "#2563EB",
                color: "#FFFFFF",
                padding: "16px 32px",
                borderRadius: 24,
                boxShadow: "0 18px 36px rgba(37, 99, 235, 0.25)",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontFamily: DISPLAY_FONT,
                  fontSize: 54,
                  fontWeight: 900,
                  lineHeight: 1,
                }}
              >
                5.12K
              </div>
              <div
                style={{
                  fontFamily: UI_FONT,
                  fontSize: 20,
                  fontWeight: 600,
                  opacity: 0.9,
                  marginTop: 4,
                }}
              >
                ORGANIC CLICKS
              </div>
            </div>
          </div>

          {/* Primary GSC Metrics Screenshot Card (7.07.39 PM) */}
          <div
            style={{
              position: "absolute",
              top: 390,
              left: 66,
              width: 660,
              borderRadius: 26,
              backgroundColor: "#FFFFFF",
              padding: 12,
              border: `1.5px solid ${REEL_THEME.cardBorder}`,
              boxShadow: REEL_THEME.cardShadow,
              rotate: `${interpolate(proofEnter, [0, 1], [-8, -2.5])}deg`,
              translate: `${interpolate(proofEnter, [0, 1], [-90, 0])}px 0px`,
              scale: `${interpolate(proofEnter, [0, 1], [0.85, 1])}`,
            }}
          >
            <div style={{ overflow: "hidden", borderRadius: 18 }}>
              <Img
                name="GSC Metrics Proof (7.07.39 PM)"
                src={staticFile("seo-regex-reel/gsc_metrics_crop.png")}
                style={{
                  width: "100%",
                  height: "auto",
                  display: "block",
                  scale: `${interpolate(frame, [95, 225], [1.0, 1.12], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  })}`,
                  transformOrigin: "30% 20%",
                }}
              />
            </div>
          </div>

          {/* Secondary GSC Full Spike Card (7.08.15 PM) */}
          <div
            style={{
              position: "absolute",
              top: 565,
              right: 54,
              width: 590,
              borderRadius: 24,
              backgroundColor: "#FFFFFF",
              padding: 10,
              border: `1.5px solid ${REEL_THEME.cardBorder}`,
              boxShadow: "0 24px 54px rgba(15, 23, 42, 0.16)",
              rotate: `${interpolate(proofEnter, [0, 1], [8, 3])}deg`,
              translate: `${interpolate(proofEnter, [0, 1], [110, 0])}px 0px`,
              scale: `${interpolate(proofEnter, [0, 1], [0.82, 1])}`,
            }}
          >
            <div style={{ overflow: "hidden", borderRadius: 16 }}>
              <Img
                name="GSC Spike Proof (7.08.15 PM)"
                src={staticFile("seo-regex-reel/gsc_dashboard_full.png")}
                style={{
                  width: "100%",
                  height: "auto",
                  display: "block",
                  scale: `${interpolate(frame, [110, 230], [1.05, 1.24], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  })}`,
                  transformOrigin: "88% 42%",
                }}
              />
            </div>
            <div
              style={{
                position: "absolute",
                top: -16,
                right: 22,
                backgroundColor: REEL_THEME.emerald,
                color: "#FFFFFF",
                fontFamily: MONO_FONT,
                fontSize: 19,
                fontWeight: 700,
                padding: "7px 16px",
                borderRadius: 999,
                boxShadow: "0 8px 20px rgba(22, 136, 74, 0.28)",
              }}
            >
              TRAFFIC SPIKE ↑
            </div>
          </div>
        </div>
      ) : null}

      {/* Sub-beat C: Free Traffic Secret Keywords behind/around Speaker */}
      {isSecretBeat ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 15,
            opacity: interpolate(secretEnter, [0, 1], [0, 1]),
          }}
        >
          <KineticBigHeadline
            text="SECRET"
            subtext="FREE TRAFFIC KEYWORDS"
            top={235}
            fontSize={142}
            accent="emerald"
          />

          {/* Floating keyword chips */}
          {[
            {
              label: "how to fix crawled not indexed",
              imp: "12.4K imp",
              top: 470,
              left: 72,
              rot: -2.5,
              delay: 255,
            },
            {
              label: "best free seo tools for bloggers",
              imp: "9.1K imp",
              top: 585,
              right: 72,
              rot: 2.2,
              delay: 278,
            },
          ].map((chip, idx) => {
            const p = spring({
              frame: Math.max(0, frame - chip.delay),
              fps,
              config: { damping: 14, stiffness: 200 },
            });
            return (
              <div
                key={idx}
                style={{
                  position: "absolute",
                  top: chip.top,
                  left: chip.left,
                  right: chip.right,
                  backgroundColor: "rgba(255, 255, 255, 0.96)",
                  border: `1.5px solid ${REEL_THEME.cardBorder}`,
                  borderRadius: 20,
                  padding: "16px 24px",
                  boxShadow: "0 16px 34px rgba(15, 23, 42, 0.11)",
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  rotate: `${chip.rot}deg`,
                  scale: `${interpolate(p, [0, 1], [0.8, 1])}`,
                  opacity: interpolate(p, [0, 1], [0, 1]),
                  zIndex: 35,
                }}
              >
                <span
                  style={{
                    fontFamily: MONO_FONT,
                    fontSize: 23,
                    fontWeight: 600,
                    color: REEL_THEME.ink,
                  }}
                >
                  {chip.label}
                </span>
                <span
                  style={{
                    backgroundColor: REEL_THEME.emeraldSoft,
                    color: REEL_THEME.emerald,
                    fontFamily: UI_FONT,
                    fontSize: 19,
                    fontWeight: 800,
                    padding: "5px 12px",
                    borderRadius: 999,
                  }}
                >
                  {chip.imp}
                </span>
              </div>
            );
          })}

          {/* Stamp punch: NOT USING IT */}
          {frame >= 355 ? (
            <div
              style={{
                position: "absolute",
                top: 720,
                left: "50%",
                transform: "translateX(-50%)",
                zIndex: 42,
                backgroundColor: "#DC2626",
                color: "#FFFFFF",
                fontFamily: DISPLAY_FONT,
                fontSize: 44,
                fontWeight: 900,
                padding: "14px 36px",
                borderRadius: 20,
                border: "4px solid #FFFFFF",
                boxShadow: "0 20px 44px rgba(220, 38, 38, 0.35)",
                rotate: "-3deg",
                scale: `${interpolate(stampPop, [0, 1], [1.45, 1])}`,
                opacity: interpolate(stampPop, [0, 1], [0, 1]),
              }}
            >
              NOT USING IT ❌
            </div>
          ) : null}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// SCENE 2 (410 - 576f | 13.66s - 19.20s): Open GSC -> Performance -> Search Results
// Uses: gsc_dashboard_full.png
// ---------------------------------------------------------------------------
export const Scene2OpenGscPerformance: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardEnter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 180 },
  });

  // 0-80f: zoom onto Performance in left sidebar
  // 80-166f: pan across to Search results & metrics
  const imgScale = interpolate(frame, [0, 35, 78, 120, 166], [1.0, 1.55, 1.55, 1.28, 1.32], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.25, 1, 0.5, 1),
  });
  const imgX = interpolate(frame, [0, 35, 78, 120, 166], [0, 195, 195, -20, -40], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.25, 1, 0.5, 1),
  });
  const imgY = interpolate(frame, [0, 35, 78, 120, 166], [0, 110, 110, 40, 35], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.25, 1, 0.5, 1),
  });

  const cursorX = interpolate(frame, [10, 48, 85, 124], [480, 115, 115, 420], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const cursorY = interpolate(frame, [10, 48, 85, 124], [420, 126, 126, 765], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const showSearchResultsPop = frame >= 86;
  const subTabPop = spring({
    frame: Math.max(0, frame - 86),
    fps,
    config: { damping: 14, stiffness: 210 },
  });

  return (
    <AbsoluteFill>
      <StudioCardShell
        headerTitle="Google Search Console"
        headerBadge="Performance"
        footerLabel="Step 1: Performance → Search results"
        style={{
          position: "absolute",
          top: 175,
          left: 58,
          right: 58,
          height: 1130,
          scale: `${interpolate(cardEnter, [0, 1], [0.92, 1])}`,
          opacity: interpolate(frame, [0, 8], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            backgroundColor: "#F8FAFC",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            padding: 28,
            gap: 24,
          }}
        >
          {/* Animated Zooming GSC Dashboard Screenshot (7.08.15 PM) */}
          <div
            style={{
              position: "relative",
              width: "100%",
              height: 410,
              borderRadius: 22,
              overflow: "hidden",
              border: "1.5px solid rgba(15, 23, 42, 0.09)",
              backgroundColor: "#FFFFFF",
              boxShadow: "0 12px 30px rgba(15, 23, 42, 0.06)",
            }}
          >
            <Img
              name="GSC Full Dashboard (7.08.15 PM)"
              src={staticFile("seo-regex-reel/gsc_dashboard_full.png")}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                scale: `${imgScale}`,
                translate: `${imgX}px ${imgY}px`,
              }}
            />

            {/* Spotlight on Performance tab in left sidebar */}
            {frame < 86 ? (
              <SpotlightRing
                left={22}
                top={98}
                width={175}
                height={42}
                enterFrame={34}
              />
            ) : null}
          </div>

          {/* Interactive Search Results sub-navigation card matching AQO7Ma */}
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 24,
              border: "1.5px solid rgba(15, 23, 42, 0.08)",
              padding: "24px 28px",
              boxShadow: "0 10px 26px rgba(15, 23, 42, 0.05)",
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div
              style={{
                fontFamily: UI_FONT,
                fontSize: 22,
                fontWeight: 700,
                color: REEL_THEME.inkMuted,
              }}
            >
              NAVIGATION PATH
            </div>
            {[
              { title: "Overview", active: false },
              { title: "Performance", active: true, sub: "Search results" },
              { title: "URL inspection", active: false },
            ].map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div
                  style={{
                    padding: "14px 20px",
                    borderRadius: 14,
                    backgroundColor: item.active ? "#E8F0FE" : "#F8FAFC",
                    color: item.active ? REEL_THEME.googleBlue : REEL_THEME.inkMuted,
                    fontFamily: UI_FONT,
                    fontSize: 28,
                    fontWeight: item.active ? 800 : 600,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span>{item.title}</span>
                  {item.active ? <span>▾</span> : null}
                </div>
                {item.sub && showSearchResultsPop ? (
                  <div
                    style={{
                      marginLeft: 28,
                      padding: "16px 24px",
                      borderRadius: 16,
                      backgroundColor:
                        frame >= 126 ? REEL_THEME.emeraldSoft : "#F1F5F9",
                      border:
                        frame >= 126
                          ? `2.5px solid ${REEL_THEME.emeraldBright}`
                          : "1.5px solid rgba(15,23,42,0.08)",
                      fontFamily: UI_FONT,
                      fontSize: 28,
                      fontWeight: 800,
                      color:
                        frame >= 126 ? REEL_THEME.emerald : REEL_THEME.ink,
                      scale: `${interpolate(subTabPop, [0, 1], [0.9, 1])}`,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span>Search results</span>
                    {frame >= 126 ? <span>CLICKED ✓</span> : null}
                  </div>
                ) : null}
              </div>
            ))}
          </div>

          <AnimatedCursor
            x={cursorX}
            y={cursorY}
            clickFrame={frame < 86 ? 56 : 126}
          />
        </div>
      </StudioCardShell>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// SCENE 3 (576 - 895f | 19.20s - 29.83s): + Add filter -> Query -> Custom (regex) -> Paste & Apply
// Uses: gsc_add_filter.png, gsc_query_dropdown.png, gsc_regex_empty.png, regex_codes_list.png, gsc_regex_filled.png
// ---------------------------------------------------------------------------
export const Scene3FilterRegexFlow: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Phase 1 (0-64f): gsc_add_filter.png (+ Add filter -> Query)
  // Phase 2 (64-179f): gsc_query_dropdown.png (Custom (regex))
  // Phase 3 (179-239f): gsc_regex_empty.png + regex_codes_list.png sliding drawer
  // Phase 4 (239-319f): gsc_regex_filled.png + Apply click

  const phase = frame < 64 ? 1 : frame < 179 ? 2 : frame < 239 ? 3 : 4;

  const drawerSpring = spring({
    frame: Math.max(0, frame - 185),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const phaseTitle =
    phase === 1
      ? "Click + Add filter → Query"
      : phase === 2
        ? "Choose Custom (regex)"
        : phase === 3
          ? "Copy Secret Regex Code"
          : "Paste Regex & Click Apply";

  return (
    <AbsoluteFill>
      <StudioCardShell
        headerTitle="Search Console"
        headerBadge={phase === 4 ? "Ready to Apply" : `Filter Step ${phase}/4`}
        footerLabel={phaseTitle}
        style={{
          position: "absolute",
          top: 175,
          left: 58,
          right: 58,
          height: 1130,
        }}
      >
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            backgroundColor: "#F8FAFC",
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 26,
          }}
        >
          {/* PHASE 1: gsc_add_filter.png */}
          {phase === 1 ? (
            <div
              style={{
                position: "relative",
                width: 890,
                height: 850,
                borderRadius: 24,
                overflow: "hidden",
                boxShadow: "0 18px 40px rgba(15, 23, 42, 0.10)",
                border: "1.5px solid rgba(15, 23, 42, 0.08)",
              }}
            >
              <Img
                name="GSC Add Filter (7.08.38 PM)"
                src={staticFile("seo-regex-reel/gsc_add_filter.png")}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  scale: `${interpolate(frame, [0, 64], [1.02, 1.16])}`,
                  transformOrigin: "50% 18%",
                }}
              />
              <SpotlightRing
                left={362}
                top={126}
                width={260}
                height={68}
                enterFrame={20}
              />
              <AnimatedCursor
                x={interpolate(frame, [0, 24, 48], [460, 460, 440], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                })}
                y={interpolate(frame, [0, 24, 48], [76, 158, 162], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                })}
                clickFrame={38}
              />
            </div>
          ) : null}

          {/* PHASE 2: gsc_query_dropdown.png */}
          {phase === 2 ? (
            <div
              style={{
                position: "relative",
                width: 890,
                height: 880,
                borderRadius: 24,
                overflow: "hidden",
                boxShadow: "0 18px 40px rgba(15, 23, 42, 0.10)",
                border: "1.5px solid rgba(15, 23, 42, 0.08)",
                scale: `${interpolate(
                  spring({
                    frame: frame - 64,
                    fps,
                    config: { damping: 16, stiffness: 200 },
                  }),
                  [0, 1],
                  [0.94, 1]
                )}`,
              }}
            >
              <Img
                name="GSC Query Dropdown (7.08.51 PM)"
                src={staticFile("seo-regex-reel/gsc_query_dropdown.png")}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  scale: `${interpolate(frame, [64, 179], [1.0, 1.12])}`,
                  transformOrigin: "30% 58%",
                }}
              />
              <SpotlightRing
                left={128}
                top={504}
                width={278}
                height={56}
                enterFrame={105}
              />
              <AnimatedCursor
                x={interpolate(frame, [68, 114], [280, 260], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                })}
                y={interpolate(frame, [68, 114], [345, 530], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                })}
                clickFrame={120}
              />
            </div>
          ) : null}

          {/* PHASE 3: gsc_regex_empty.png + regex_codes_list.png drawer */}
          {phase === 3 ? (
            <div
              style={{
                position: "relative",
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  position: "relative",
                  width: 760,
                  height: 900,
                  borderRadius: 24,
                  overflow: "hidden",
                  boxShadow: "0 16px 36px rgba(15, 23, 42, 0.10)",
                  border: "1.5px solid rgba(15, 23, 42, 0.08)",
                  translate: `${interpolate(drawerSpring, [0, 1], [0, -70])}px -20px`,
                  scale: `${interpolate(drawerSpring, [0, 1], [1, 0.92])}`,
                }}
              >
                <Img
                  name="GSC Regex Empty Input (7.09.05 PM)"
                  src={staticFile("seo-regex-reel/gsc_regex_empty.png")}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
                <SpotlightRing
                  left={84}
                  top={432}
                  width={566}
                  height={72}
                  color={REEL_THEME.googleBlue}
                  enterFrame={182}
                />
              </div>

              {/* Floating Regex Vault Sheet (7.09.30 PM) */}
              <div
                style={{
                  position: "absolute",
                  right: 16,
                  bottom: 24,
                  width: 600,
                  borderRadius: 24,
                  backgroundColor: "#FFFFFF",
                  padding: 12,
                  border: `2px solid ${REEL_THEME.emeraldBright}`,
                  boxShadow: "0 24px 55px rgba(15, 23, 42, 0.22)",
                  translate: `0px ${interpolate(drawerSpring, [0, 1], [260, 0])}px`,
                  opacity: interpolate(drawerSpring, [0, 1], [0, 1]),
                  zIndex: 25,
                }}
              >
                <div
                  style={{
                    height: 330,
                    overflow: "hidden",
                    borderRadius: 16,
                    position: "relative",
                  }}
                >
                  <Img
                    name="Regex Codes Sheet (7.09.30 PM)"
                    src={staticFile("seo-regex-reel/regex_codes_list.png")}
                    style={{
                      width: "100%",
                      height: "auto",
                      display: "block",
                      scale: "1.08",
                      transformOrigin: "50% 8%",
                    }}
                  />
                  <SpotlightRing
                    left={44}
                    top={36}
                    width={498}
                    height={58}
                    enterFrame={198}
                  />
                </div>
                <div
                  style={{
                    marginTop: 10,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "6px 12px",
                  }}
                >
                  <span
                    style={{
                      fontFamily: MONO_FONT,
                      fontSize: 22,
                      fontWeight: 700,
                      color: REEL_THEME.ink,
                    }}
                  >
                    ^(\S+\s+){"{2,}"}\S+$
                  </span>
                  <span
                    style={{
                      backgroundColor: REEL_THEME.emerald,
                      color: "#FFFFFF",
                      fontFamily: UI_FONT,
                      fontSize: 19,
                      fontWeight: 800,
                      padding: "6px 16px",
                      borderRadius: 999,
                    }}
                  >
                    COPIED ✓
                  </span>
                </div>
              </div>
            </div>
          ) : null}

          {/* PHASE 4: gsc_regex_filled.png + Apply click */}
          {phase === 4 ? (
            <div
              style={{
                position: "relative",
                width: 890,
                height: 890,
                borderRadius: 24,
                overflow: "hidden",
                boxShadow: "0 18px 40px rgba(15, 23, 42, 0.10)",
                border: "1.5px solid rgba(15, 23, 42, 0.08)",
              }}
            >
              <div
                style={{
                  position: "relative",
                  width: "100%",
                  height: "100%",
                  scale: `${interpolate(frame, [239, 319], [1.0, 1.12])}`,
                  transformOrigin: "65% 72%",
                }}
              >
                <Img
                  name="GSC Regex Filled (7.09.50 PM)"
                  src={staticFile("seo-regex-reel/gsc_regex_filled.png")}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  }}
                />

                {/* Highlight box around pasted regex */}
                <SpotlightRing
                  left={112}
                  top={432}
                  width={668}
                  height={92}
                  color={REEL_THEME.googleBlue}
                  enterFrame={244}
                />

                {/* Highlight box around Apply button */}
                <SpotlightRing
                  left={642}
                  top={714}
                  width={138}
                  height={64}
                  borderRadius={34}
                  color={REEL_THEME.emeraldBright}
                  enterFrame={284}
                />

                <AnimatedCursor
                  x={interpolate(frame, [242, 290], [380, 712], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: Easing.bezier(0.22, 1, 0.36, 1),
                  })}
                  y={interpolate(frame, [242, 290], [485, 746], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: Easing.bezier(0.22, 1, 0.36, 1),
                  })}
                  clickFrame={296}
                />
              </div>
            </div>
          ) : null}
        </div>
      </StudioCardShell>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// SCENE 4 (895 - 1176f | 29.83s - 39.20s): Long-Tail Keywords & Low Competition
// Uses: gsc_metrics_crop.png
// ---------------------------------------------------------------------------
export const Scene4LongTailGoldmine: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const isCompetitionBeat = frame >= 160;
  const compEnter = spring({
    frame: Math.max(0, frame - 160),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const queries = [
    { q: "how to fix crawled not indexed", words: "6 words", imp: "12,400" },
    { q: "best free seo tools for bloggers", words: "6 words", imp: "9,150" },
    { q: "how long does google take to index", words: "7 words", imp: "7,300" },
    { q: "search console regex for questions", words: "5 words", imp: "5,840" },
  ];

  return (
    <AbsoluteFill>
      <StudioCardShell
        headerTitle="Search Console"
        headerBadge={isCompetitionBeat ? "Low Competition" : "Long-Tail Found"}
        footerLabel={
          isCompetitionBeat
            ? "Long-tail keywords = minimal competition"
            : "Pages already ranking on page 1–3"
        }
        style={{
          position: "absolute",
          top: 175,
          left: 58,
          right: 58,
          height: 1130,
        }}
      >
        {!isCompetitionBeat ? (
          <div
            style={{
              padding: "26px 32px",
              display: "flex",
              flexDirection: "column",
              gap: 20,
              height: "100%",
              backgroundColor: "#FFFFFF",
            }}
          >
            {/* Compact GSC Metrics Header Crop (7.07.39 PM) */}
            <div
              style={{
                height: 220,
                borderRadius: 20,
                overflow: "hidden",
                border: "1.5px solid rgba(15, 23, 42, 0.08)",
                position: "relative",
              }}
            >
              <Img
                name="GSC Metrics Strip (7.07.39 PM)"
                src={staticFile("seo-regex-reel/gsc_metrics_crop.png")}
                style={{
                  width: "100%",
                  height: "auto",
                  translate: `0px ${interpolate(frame, [0, 140], [-40, -68])}px`,
                }}
              />
            </div>

            {/* Active Regex Filter Chip */}
            <div
              style={{
                backgroundColor: REEL_THEME.emeraldSoft,
                border: `1.5px solid ${REEL_THEME.emeraldBright}`,
                borderRadius: 999,
                padding: "12px 24px",
                alignSelf: "flex-start",
                fontFamily: MONO_FONT,
                fontSize: 23,
                fontWeight: 700,
                color: REEL_THEME.emerald,
              }}
            >
              Query: ^(\S+\s+){"{2,}"}\S+$
            </div>

            <div
              style={{
                fontFamily: UI_FONT,
                fontSize: 24,
                fontWeight: 700,
                color: REEL_THEME.inkMuted,
              }}
            >
              Top long-tail queries already ranking:
            </div>

            {queries.map((item, idx) => {
              const p = spring({
                frame: Math.max(0, frame - (16 + idx * 18)),
                fps,
                config: { damping: 14, stiffness: 190 },
              });
              return (
                <div
                  key={idx}
                  style={{
                    backgroundColor: "#F8FAFC",
                    border: "1.5px solid rgba(15, 23, 42, 0.07)",
                    borderRadius: 20,
                    padding: "20px 24px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    translate: `0px ${interpolate(p, [0, 1], [28, 0])}px`,
                    opacity: interpolate(p, [0, 1], [0, 1]),
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: UI_FONT,
                        fontSize: 28,
                        fontWeight: 700,
                        color: REEL_THEME.ink,
                      }}
                    >
                      {item.q}
                    </div>
                    <div
                      style={{
                        marginTop: 6,
                        fontFamily: UI_FONT,
                        fontSize: 21,
                        fontWeight: 700,
                        color: REEL_THEME.emerald,
                      }}
                    >
                      {item.words}
                    </div>
                  </div>
                  <div
                    style={{
                      backgroundColor: "#FFFFFF",
                      border: "1px solid rgba(15,23,42,0.08)",
                      borderRadius: 14,
                      padding: "10px 18px",
                      fontFamily: MONO_FONT,
                      fontSize: 23,
                      fontWeight: 700,
                      color: REEL_THEME.ink,
                    }}
                  >
                    {item.imp}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Competition Comparison Card matching AQO7Ma */
          <div
            style={{
              padding: "36px 34px",
              display: "flex",
              flexDirection: "column",
              gap: 28,
              height: "100%",
              opacity: interpolate(compEnter, [0, 1], [0, 1]),
              scale: `${interpolate(compEnter, [0, 1], [0.94, 1])}`,
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: UI_FONT,
                  fontSize: 24,
                  fontWeight: 700,
                  color: REEL_THEME.inkMuted,
                  marginBottom: 12,
                }}
              >
                Short keyword (High competition)
              </div>
              <div
                style={{
                  backgroundColor: "#F8FAFC",
                  borderRadius: 20,
                  padding: "18px 24px",
                  border: "1.5px solid rgba(15,23,42,0.08)",
                  fontFamily: UI_FONT,
                  fontSize: 30,
                  fontWeight: 700,
                  color: REEL_THEME.ink,
                  marginBottom: 14,
                }}
              >
                seo tools
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(8, 1fr)",
                  gap: 12,
                  padding: 20,
                  borderRadius: 22,
                  backgroundColor: "#F1F5F9",
                }}
              >
                {Array.from({ length: 24 }).map((_, i) => (
                  <div
                    key={i}
                    style={{
                      height: 48,
                      borderRadius: 12,
                      backgroundColor: "#CBD5E1",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: MONO_FONT,
                      fontSize: 18,
                      fontWeight: 700,
                      color: "#64748B",
                    }}
                  >
                    site
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div
                style={{
                  fontFamily: UI_FONT,
                  fontSize: 24,
                  fontWeight: 700,
                  color: REEL_THEME.emerald,
                  marginBottom: 12,
                }}
              >
                Long-tail keyword (Low competition ✓)
              </div>
              <div
                style={{
                  backgroundColor: REEL_THEME.emeraldSoft,
                  borderRadius: 20,
                  padding: "18px 24px",
                  border: `2px solid ${REEL_THEME.emeraldBright}`,
                  fontFamily: UI_FONT,
                  fontSize: 28,
                  fontWeight: 700,
                  color: REEL_THEME.ink,
                  marginBottom: 14,
                }}
              >
                best free seo tools for bloggers
              </div>
              <div
                style={{
                  height: 250,
                  borderRadius: 24,
                  border: `2.5px solid ${REEL_THEME.emeraldBright}`,
                  backgroundColor: "#FFFFFF",
                  padding: 28,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div
                  style={{
                    backgroundColor: REEL_THEME.emerald,
                    color: "#FFFFFF",
                    fontFamily: DISPLAY_FONT,
                    fontSize: 42,
                    fontWeight: 900,
                    padding: "30px 44px",
                    borderRadius: 24,
                    boxShadow: "0 16px 34px rgba(22, 136, 74, 0.25)",
                  }}
                >
                  YOU #1
                </div>
                <div style={{ display: "flex", gap: 24 }}>
                  <div
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: 16,
                      backgroundColor: "#E2E8F0",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#64748B",
                      fontFamily: MONO_FONT,
                      fontSize: 22,
                    }}
                  >
                    –
                  </div>
                  <div
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: 16,
                      backgroundColor: "#E2E8F0",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#64748B",
                      fontFamily: MONO_FONT,
                      fontSize: 22,
                    }}
                  >
                    –
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </StudioCardShell>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// SCENE 5 (1176 - 1590f | 39.20s - 53.00s): Export -> Connect Claude -> Title, H1, P, H2
// Uses: gsc_dashboard_full.png
// ---------------------------------------------------------------------------
export const Scene5ExportToClaude: React.FC = () => {
  const frame = useCurrentFrame();

  // 0-109f: Export CSV from GSC -> Submit to Claude
  // 109-202f: Connect website to Claude + Give command
  // 202-414f: Title, H1, First Paragraph, H2 injection

  const isInjectPhase = frame >= 202;
  const csvFly = interpolate(frame, [38, 86], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const linkProgress = interpolate(frame, [110, 155], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const activeTitle = frame >= 228;
  const activeH1 = frame >= 285;
  const activeP = frame >= 325;
  const activeH2 = frame >= 362;

  return (
    <AbsoluteFill>
      <StudioCardShell
        headerTitle={isInjectPhase ? "Claude SEO Optimizer" : "GSC → Claude Workflow"}
        headerBadge={isInjectPhase ? "Auto-Optimizing" : "MCP Connected"}
        footerLabel={
          isInjectPhase
            ? "Inject exact keywords into Title, H1, Intro & H2"
            : "Export CSV → Submit to Claude → Connect Website"
        }
        style={{
          position: "absolute",
          top: 175,
          left: 58,
          right: 58,
          height: 1130,
        }}
      >
        {!isInjectPhase ? (
          <div
            style={{
              padding: "28px 34px",
              display: "flex",
              flexDirection: "column",
              gap: 24,
              height: "100%",
              position: "relative",
            }}
          >
            {/* GSC Source Card with 7.08.15 PM thumbnail */}
            <div
              style={{
                backgroundColor: "#F8FAFC",
                borderRadius: 24,
                border: "1.5px solid rgba(15, 23, 42, 0.08)",
                padding: 20,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 20,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <Img
                  name="GSC Export Preview (7.08.15 PM)"
                  src={staticFile("seo-regex-reel/gsc_dashboard_full.png")}
                  style={{
                    width: 190,
                    height: 110,
                    objectFit: "cover",
                    borderRadius: 14,
                    border: "1px solid rgba(15,23,42,0.1)",
                  }}
                />
                <div>
                  <div
                    style={{
                      fontFamily: UI_FONT,
                      fontSize: 28,
                      fontWeight: 800,
                      color: REEL_THEME.ink,
                    }}
                  >
                    Long-Tail Queries
                  </div>
                  <div
                    style={{
                      fontFamily: MONO_FONT,
                      fontSize: 20,
                      color: REEL_THEME.inkMuted,
                    }}
                  >
                    queries-regex.csv
                  </div>
                </div>
              </div>
              <div
                style={{
                  backgroundColor: REEL_THEME.googleBlue,
                  color: "#FFFFFF",
                  fontFamily: UI_FONT,
                  fontSize: 22,
                  fontWeight: 800,
                  padding: "12px 24px",
                  borderRadius: 14,
                }}
              >
                EXPORT CSV ↓
              </div>
            </div>

            {/* Animated Connector Beam / Flying CSV Pill */}
            <div
              style={{
                height: 140,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
              }}
            >
              <div
                style={{
                  width: 5,
                  height: 120,
                  backgroundColor: "#E2E8F0",
                  borderRadius: 4,
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    height: `${Math.max(csvFly, linkProgress) * 100}%`,
                    backgroundColor: REEL_THEME.claudeCoral,
                  }}
                />
              </div>
              <div
                style={{
                  position: "absolute",
                  top: `${interpolate(csvFly, [0, 1], [6, 84])}px`,
                  backgroundColor: "#FFFFFF",
                  border: `2px solid ${REEL_THEME.claudeCoral}`,
                  color: REEL_THEME.ink,
                  fontFamily: MONO_FONT,
                  fontSize: 21,
                  fontWeight: 700,
                  padding: "8px 20px",
                  borderRadius: 999,
                  boxShadow: "0 10px 24px rgba(217, 119, 87, 0.20)",
                }}
              >
                📄 queries-regex.csv
              </div>
            </div>

            {/* Claude AI + Website MCP Connection Card */}
            <div
              style={{
                backgroundColor: "#FFFBF9",
                borderRadius: 26,
                border: `2px solid ${REEL_THEME.claudeCoral}`,
                padding: 28,
                boxShadow: "0 18px 40px rgba(217, 119, 87, 0.12)",
                display: "flex",
                flexDirection: "column",
                gap: 20,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 14,
                      backgroundColor: REEL_THEME.claudeCoral,
                      color: "#FFFFFF",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: DISPLAY_FONT,
                      fontSize: 28,
                      fontWeight: 900,
                    }}
                  >
                    ✳
                  </div>
                  <span
                    style={{
                      fontFamily: UI_FONT,
                      fontSize: 32,
                      fontWeight: 800,
                      color: REEL_THEME.ink,
                    }}
                  >
                    Claude AI
                  </span>
                </div>

                {frame >= 112 ? (
                  <div
                    style={{
                      backgroundColor: REEL_THEME.emeraldSoft,
                      color: REEL_THEME.emerald,
                      fontFamily: UI_FONT,
                      fontSize: 21,
                      fontWeight: 800,
                      padding: "8px 18px",
                      borderRadius: 999,
                    }}
                  >
                    🌐 Website Connected ✓
                  </div>
                ) : null}
              </div>

              {/* Command prompt box */}
              <div
                style={{
                  backgroundColor: "#FFFFFF",
                  borderRadius: 18,
                  border: "1.5px solid rgba(15, 23, 42, 0.10)",
                  padding: "20px 24px",
                  fontFamily: MONO_FONT,
                  fontSize: 24,
                  lineHeight: 1.45,
                  color: REEL_THEME.ink,
                }}
              >
                {frame < 150
                  ? "Uploading GSC long-tail dataset..."
                  : '"Use these exact keywords on relevant pages: Title, H1, first paragraph & H2."'}
              </div>
            </div>
          </div>
        ) : (
          /* On-Page SEO Tag Injector matching AQO7Ma */
          <div
            style={{
              padding: "28px 34px",
              display: "flex",
              flexDirection: "column",
              gap: 20,
            }}
          >
            <div
              style={{
                backgroundColor: REEL_THEME.emeraldSoft,
                border: `1.5px solid ${REEL_THEME.emeraldBright}`,
                borderRadius: 18,
                padding: "14px 22px",
                fontFamily: UI_FONT,
                fontSize: 24,
                fontWeight: 700,
                color: REEL_THEME.emerald,
              }}
            >
              Keyword: &quot;how to fix crawled not indexed&quot;
            </div>

            {[
              {
                tag: "<title>",
                active: activeTitle,
                before: "Indexing issues guide",
                after: "How to Fix Crawled, Not Indexed Pages",
              },
              {
                tag: "<h1>",
                active: activeH1,
                before: "Indexing issues, explained",
                after: "How to Fix Crawled But Not Indexed Pages",
              },
              {
                tag: "<p> 1st",
                active: activeP,
                before: "Pages in Search Console may show errors...",
                after:
                  "Struggling with crawled not indexed in Search Console? Fix it step by step.",
              },
              {
                tag: "<h2>",
                active: activeH2,
                before: "+ Add section heading",
                after: "Fix Crawled – Currently Not Indexed Fast",
              },
            ].map((row, idx) => (
              <div
                key={idx}
                style={{
                  backgroundColor: row.active ? "#F0FDF4" : "#F8FAFC",
                  border: row.active
                    ? `2.5px solid ${REEL_THEME.emeraldBright}`
                    : "1.5px solid rgba(15, 23, 42, 0.08)",
                  borderRadius: 22,
                  padding: "20px 24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span
                    style={{
                      fontFamily: MONO_FONT,
                      fontSize: 21,
                      fontWeight: 700,
                      color: row.active ? "#FFFFFF" : REEL_THEME.inkMuted,
                      backgroundColor: row.active
                        ? REEL_THEME.emerald
                        : "#E2E8F0",
                      padding: "5px 14px",
                      borderRadius: 999,
                    }}
                  >
                    {row.tag}
                  </span>
                  {row.active ? (
                    <span
                      style={{
                        fontFamily: UI_FONT,
                        fontSize: 20,
                        fontWeight: 800,
                        color: REEL_THEME.emerald,
                      }}
                    >
                      UPDATED ✓
                    </span>
                  ) : null}
                </div>
                <div
                  style={{
                    fontFamily: UI_FONT,
                    fontSize: 27,
                    fontWeight: row.active ? 800 : 600,
                    color: row.active ? REEL_THEME.ink : REEL_THEME.inkMuted,
                  }}
                >
                  {row.active ? row.after : row.before}
                </div>
              </div>
            ))}
          </div>
        )}
      </StudioCardShell>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// SCENE 6 (1590 - 1914f | 53.00s - 63.80s): Create Missing Pages -> Rank #1 & Cited
// ---------------------------------------------------------------------------
export const Scene6CreatePagesAndRank: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const isRankingBeat = frame >= 165;
  const rankJump = spring({
    frame: Math.max(0, frame - 195),
    fps,
    config: { damping: 12, stiffness: 200 },
  });
  const aiCiteEnter = spring({
    frame: Math.max(0, frame - 235),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  const created = frame >= 115;

  return (
    <AbsoluteFill>
      <StudioCardShell
        headerTitle={isRankingBeat ? "Google Search & AI" : "Missing Page Detector"}
        headerBadge={isRankingBeat ? "Page #1 + Cited" : "Auto-Create"}
        footerLabel={
          isRankingBeat
            ? "Rank #1 & get cited by Google AI Overviews"
            : "Create dedicated pages for uncovered queries"
        }
        style={{
          position: "absolute",
          top: 175,
          left: 58,
          right: 58,
          height: 1130,
        }}
      >
        {!isRankingBeat ? (
          <div
            style={{
              padding: "32px 34px",
              display: "flex",
              flexDirection: "column",
              gap: 22,
              position: "relative",
              height: "100%",
            }}
          >
            <div
              style={{
                backgroundColor: "#FEF2F2",
                border: "1.5px solid #FECACA",
                borderRadius: 18,
                padding: "16px 24px",
                fontFamily: UI_FONT,
                fontSize: 25,
                fontWeight: 700,
                color: "#B91C1C",
              }}
            >
              ⚠ 3 high-impression queries have no dedicated page
            </div>

            {[
              "/blog/search-console-regex-guide",
              "/blog/best-free-seo-tools-bloggers",
              "/blog/fix-crawled-not-indexed",
            ].map((slug, idx) => {
              const pop = spring({
                frame: Math.max(0, frame - (122 + idx * 12)),
                fps,
                config: { damping: 13, stiffness: 200 },
              });
              return (
                <div
                  key={idx}
                  style={{
                    backgroundColor: created ? "#F0FDF4" : "#F8FAFC",
                    border: created
                      ? `2px solid ${REEL_THEME.emeraldBright}`
                      : "1.5px dashed #CBD5E1",
                    borderRadius: 22,
                    padding: "22px 26px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    scale: created ? `${interpolate(pop, [0, 1], [0.95, 1])}` : "1",
                  }}
                >
                  <span
                    style={{
                      fontFamily: MONO_FONT,
                      fontSize: 23,
                      fontWeight: 700,
                      color: REEL_THEME.ink,
                    }}
                  >
                    {slug}
                  </span>
                  <span
                    style={{
                      backgroundColor: created ? REEL_THEME.emerald : "#E2E8F0",
                      color: created ? "#FFFFFF" : "#64748B",
                      fontFamily: UI_FONT,
                      fontSize: 20,
                      fontWeight: 800,
                      padding: "8px 18px",
                      borderRadius: 999,
                    }}
                  >
                    {created ? "CREATED ✓" : "MISSING"}
                  </span>
                </div>
              );
            })}

            <div
              style={{
                marginTop: 18,
                backgroundColor: REEL_THEME.claudeCoral,
                color: "#FFFFFF",
                borderRadius: 20,
                padding: "22px 32px",
                textAlign: "center",
                fontFamily: UI_FONT,
                fontSize: 28,
                fontWeight: 800,
                boxShadow: "0 16px 34px rgba(217, 119, 87, 0.25)",
              }}
            >
              {created ? "Pages Generated by Claude ✓" : "+ Create Pages with Claude"}
            </div>

            <AnimatedCursor
              x={interpolate(frame, [60, 108], [620, 470], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}
              y={interpolate(frame, [60, 108], [390, 526], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}
              clickFrame={112}
            />
          </div>
        ) : (
          <div
            style={{
              padding: "32px 34px",
              display: "flex",
              flexDirection: "column",
              gap: 26,
            }}
          >
            {/* Google Search Bar */}
            <div
              style={{
                backgroundColor: "#F8FAFC",
                borderRadius: 999,
                border: "1.5px solid rgba(15, 23, 42, 0.10)",
                padding: "18px 28px",
                fontFamily: UI_FONT,
                fontSize: 26,
                fontWeight: 600,
                color: REEL_THEME.ink,
              }}
            >
              🔍 &nbsp; how to fix crawled not indexed
            </div>

            {/* SERP Jump Card (#3 -> #1) */}
            <div
              style={{
                backgroundColor: "#FFFFFF",
                border: `3px solid ${REEL_THEME.emeraldBright}`,
                borderRadius: 24,
                padding: "26px 28px",
                boxShadow: "0 20px 44px rgba(22, 136, 74, 0.16)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                scale: `${interpolate(rankJump, [0, 1], [0.95, 1])}`,
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: MONO_FONT,
                    fontSize: 21,
                    color: REEL_THEME.inkMuted,
                  }}
                >
                  yoursite.com › blog
                </div>
                <div
                  style={{
                    marginTop: 6,
                    fontFamily: UI_FONT,
                    fontSize: 30,
                    fontWeight: 800,
                    color: REEL_THEME.googleBlue,
                  }}
                >
                  How to Fix Crawled, Not Indexed Pages
                </div>
              </div>
              <div
                style={{
                  backgroundColor:
                    frame >= 195 ? REEL_THEME.emerald : "#64748B",
                  color: "#FFFFFF",
                  fontFamily: DISPLAY_FONT,
                  fontSize: 42,
                  fontWeight: 900,
                  padding: "14px 24px",
                  borderRadius: 18,
                }}
              >
                {frame >= 195 ? "#1" : "#8"}
              </div>
            </div>

            {/* Google AI Overview Citation Card */}
            {frame >= 235 ? (
              <div
                style={{
                  backgroundColor: "#EFF6FF",
                  border: "2px solid #93C5FD",
                  borderRadius: 24,
                  padding: "26px 28px",
                  scale: `${interpolate(aiCiteEnter, [0, 1], [0.9, 1])}`,
                  opacity: interpolate(aiCiteEnter, [0, 1], [0, 1]),
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 12,
                  }}
                >
                  <span
                    style={{
                      fontFamily: UI_FONT,
                      fontSize: 25,
                      fontWeight: 800,
                      color: "#1D4ED8",
                    }}
                  >
                    ✨ Google AI Overview
                  </span>
                  <span
                    style={{
                      backgroundColor: REEL_THEME.emerald,
                      color: "#FFFFFF",
                      fontFamily: UI_FONT,
                      fontSize: 20,
                      fontWeight: 800,
                      padding: "6px 16px",
                      borderRadius: 999,
                    }}
                  >
                    WEBSITE CITED ✓
                  </span>
                </div>
                <div
                  style={{
                    fontFamily: UI_FONT,
                    fontSize: 25,
                    lineHeight: 1.4,
                    fontWeight: 600,
                    color: REEL_THEME.ink,
                  }}
                >
                  According to{" "}
                  <span
                    style={{
                      backgroundColor: "#DBEAFE",
                      color: "#1E40AF",
                      padding: "2px 10px",
                      borderRadius: 8,
                      fontWeight: 800,
                    }}
                  >
                    yoursite.com
                  </span>
                  , targeting exact GSC long-tail queries directly boosts page
                  indexing and top citations...
                </div>
              </div>
            ) : null}
          </div>
        )}
      </StudioCardShell>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// SCENE 7 (1914 - 2160f | 63.80s - 72.00s): Full 5 Regex Vault + Speaker + DM CTA
// Uses: regex_codes_list.png, speaker_waist.png
// ---------------------------------------------------------------------------
export const Scene7RegexVaultCta: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const sheetEnter = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 170 },
  });

  const ctaEnter = spring({
    frame: Math.max(0, frame - 96),
    fps,
    config: { damping: 14, stiffness: 185 },
  });

  const typedChars = Math.floor(
    interpolate(frame, [106, 145], [0, 5], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );
  const typedText = "REGEX".slice(0, typedChars);
  const isSent = frame >= 164;

  return (
    <AbsoluteFill>
      {/* Left / Main Floating Regex Vault Sheet (7.09.30 PM) panning through all 5 codes */}
      <div
        style={{
          position: "absolute",
          top: 265,
          left: 58,
          width: 660,
          height: 645,
          borderRadius: 28,
          backgroundColor: "#FFFFFF",
          padding: 14,
          border: `2px solid ${REEL_THEME.cardBorder}`,
          boxShadow: REEL_THEME.cardShadow,
          overflow: "hidden",
          zIndex: 20,
          rotate: `${interpolate(sheetEnter, [0, 1], [-6, -2])}deg`,
          scale: `${interpolate(sheetEnter, [0, 1], [0.88, 1])}`,
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            overflow: "hidden",
            borderRadius: 18,
          }}
        >
          <Img
            name="All 5 Regex Codes (7.09.30 PM)"
            src={staticFile("seo-regex-reel/regex_codes_list.png")}
            style={{
              width: "100%",
              height: "auto",
              display: "block",
              scale: `${interpolate(frame, [0, 140], [1.0, 1.07], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}`,
              translate: `0px ${interpolate(frame, [0, 140], [0, -24], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}px`,
            }}
          />
        </div>
      </div>

      {/* Comment -> DM CTA Card */}
      {frame >= 96 ? (
        <div
          style={{
            position: "absolute",
            left: 64,
            right: 64,
            bottom: 245,
            zIndex: 45,
            backgroundColor: "rgba(255, 255, 255, 0.98)",
            borderRadius: 28,
            border: `2px solid ${isSent ? REEL_THEME.emeraldBright : REEL_THEME.cardBorder}`,
            padding: "28px 32px",
            boxShadow: "0 24px 56px rgba(15, 23, 42, 0.18)",
            scale: `${interpolate(ctaEnter, [0, 1], [0.9, 1])}`,
            opacity: interpolate(ctaEnter, [0, 1], [0, 1]),
          }}
        >
          <div
            style={{
              fontFamily: UI_FONT,
              fontSize: 32,
              fontWeight: 800,
              color: REEL_THEME.ink,
              textAlign: "center",
              marginBottom: 18,
            }}
          >
            Comment Anything Below 👇
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: "#F8FAFC",
              border: "2px solid rgba(15, 23, 42, 0.12)",
              borderRadius: 999,
              padding: "10px 12px 10px 28px",
            }}
          >
            <span
              style={{
                fontFamily: MONO_FONT,
                fontSize: 30,
                fontWeight: 700,
                color: typedText ? REEL_THEME.ink : REEL_THEME.inkMuted,
              }}
            >
              {typedText || "Add a comment..."}
            </span>
            <div
              style={{
                backgroundColor: isSent ? REEL_THEME.emerald : REEL_THEME.googleBlue,
                color: "#FFFFFF",
                fontFamily: UI_FONT,
                fontSize: 25,
                fontWeight: 800,
                padding: "14px 30px",
                borderRadius: 999,
              }}
            >
              {isSent ? "SENT TO DM ✓" : "POST"}
            </div>
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
