import React, { useMemo } from "react";
import {
  AbsoluteFill,
  OffthreadVideo,
  Audio,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
} from "remotion";
import wordTimestampsData from "../word_timestamps.json";

// Word Timestamps List
interface WordItem {
  word: string;
  start: number;
  end: number;
}

const wordFixes: Record<string, string> = {
  hitagre: "handle",
  rep: "repos",
  geosue: "GEO SEO",
  "dev2's": "DevTools",
  tms: "Direct",
  center: "Message",
};

const words: WordItem[] = [];
for (const s of (wordTimestampsData as any).segments) {
  for (const w of s.words) {
    const raw = w.word.trim().replace(/[.,!?"']/g, "");
    const clean = wordFixes[raw.toLowerCase()] || raw;
    if (clean) {
      words.push({
        word: clean,
        start: w.start,
        end: w.end,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Helper: Mouse Cursor
// ---------------------------------------------------------------------------
const MouseCursor: React.FC<{ x: number; y: number; isClicking?: boolean }> = ({
  x,
  y,
  isClicking = false,
}) => {
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: isClicking ? "scale(0.85)" : "scale(1)",
        transition: "transform 0.08s ease",
        zIndex: 50,
        pointerEvents: "none",
        filter: "drop-shadow(0 6px 12px rgba(0, 0, 0, 0.25))",
      }}
    >
      <svg width="34" height="42" viewBox="0 0 34 42" fill="none">
        <path
          d="M2 2L2 34L11 26L18 39L23 37L16 23L26 23L2 2Z"
          fill="#374151"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Helper: Kinetic Subtitle
// ---------------------------------------------------------------------------
const KineticSubtitle: React.FC<{ currentSec: number; centerY?: number }> = ({
  currentSec,
  centerY = 1750,
}) => {
  const activeWord = useMemo(() => {
    const found = words.find((w) => currentSec >= w.start && currentSec <= w.end);
    return found ? found.word.toLowerCase() : "";
  }, [currentSec]);

  if (!activeWord) return null;

  return (
    <div
      style={{
        position: "absolute",
        top: centerY,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 60,
      }}
    >
      <div
        style={{
          background: "#2563EB",
          color: "#FFFFFF",
          fontSize: 42,
          fontWeight: 800,
          fontFamily: "Inter, system-ui, -apple-system, sans-serif",
          padding: "14px 34px",
          borderRadius: 16,
          boxShadow: "0 10px 25px -5px rgba(37, 99, 235, 0.45)",
          textTransform: "lowercase",
          letterSpacing: "-0.5px",
        }}
      >
        {activeWord}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Main Remotion Composition
// ---------------------------------------------------------------------------
export const AISeoAgentsReel: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const currentSec = frame / fps;

  // Scene Switching Boundaries
  const isScene1 = currentSec < 5.50; // Hook: Full Creator
  const isScene2 = currentSec >= 5.50 && currentSec < 8.80; // Checklist Split
  const isScene3 = currentSec >= 8.80 && currentSec < 16.50; // Claude SEO
  const isScene4 = currentSec >= 16.50 && currentSec < 29.50; // GEO SEO Claude
  const isScene5 = currentSec >= 29.50 && currentSec < 40.50; // DevTools MCP
  const isScene6 = currentSec >= 40.50 && currentSec < 51.50; // Search Console MCP
  const isScene7 = currentSec >= 51.50; // Outro: Full Creator

  // Global Audio Track from raw footage
  return (
    <AbsoluteFill style={{ backgroundColor: "#F8F9FB", overflow: "hidden" }}>
      {/* Continuous Master Audio */}
      <Audio src={staticFile("repo.m4v")} />

      {/* ===================================================================
          SCENE 1: HOOK (0.0s - 5.5s) — FULL SCREEN CREATOR + PUNCH ZOOM
          =================================================================== */}
      {isScene1 && (
        <AbsoluteFill>
          <div
            style={{
              width: "100%",
              height: "100%",
              transform:
                currentSec >= 2.30
                  ? `scale(${1 + spring({ frame: frame - 69, fps, config: { damping: 12 } }) * 0.15})`
                  : "scale(1)",
              transformOrigin: "50% 25%", // Zoom centered safely on face
            }}
          >
            <OffthreadVideo
              src={staticFile("repo.m4v")}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>

          {/* Top Hook Glass Pill (y = 80 to 170) — Safe above head */}
          <div
            style={{
              position: "absolute",
              top: 80,
              left: 0,
              right: 0,
              display: "flex",
              justifyContent: "center",
              zIndex: 30,
            }}
          >
            <div
              style={{
                background: "rgba(255, 255, 255, 0.96)",
                backdropFilter: "blur(20px)",
                border: "2px solid #E5E7EB",
                borderRadius: 45,
                padding: "18px 45px",
                display: "flex",
                alignItems: "center",
                gap: 12,
                boxShadow: "0 15px 35px -5px rgba(0, 0, 0, 0.1)",
              }}
            >
              <span
                style={{
                  fontSize: 38,
                  fontWeight: 800,
                  color: "#111827",
                  fontFamily: "Inter, sans-serif",
                }}
              >
                The 4 Essential Repos for
              </span>
              <span
                style={{
                  fontSize: 38,
                  fontWeight: 800,
                  color: "#FF5B22",
                  fontFamily: "Inter, sans-serif",
                }}
              >
                AI SEO
              </span>
            </div>
          </div>

          <KineticSubtitle currentSec={currentSec} centerY={1680} />
        </AbsoluteFill>
      )}

      {/* ===================================================================
          SCENE 2: CHECKLIST + SPLIT SCREEN (5.5s - 8.8s)
          =================================================================== */}
      {isScene2 && (
        <AbsoluteFill>
          {/* Creator in lower screen (proportionally scaled 0.88x, zero stretching) */}
          <div
            style={{
              position: "absolute",
              top: 680,
              left: (width - width * 0.88) / 2,
              width: width * 0.88,
              height: height * 0.88,
              borderRadius: 36,
              overflow: "hidden",
            }}
          >
            <OffthreadVideo
              src={staticFile("repo.m4v")}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>

          {/* Upper Checklist Card (y = 70 to 920) */}
          <div
            style={{
              position: "absolute",
              top: 70,
              left: 70,
              right: 70,
              background: "#FFFFFF",
              borderRadius: 36,
              padding: "40px",
              boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.1)",
              border: "2px solid #E5E7EB",
              zIndex: 20,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 25,
                borderBottom: "2px solid #F3F4F6",
                paddingBottom: 20,
              }}
            >
              <h1
                style={{
                  fontSize: 48,
                  fontWeight: 800,
                  color: "#111827",
                  margin: 0,
                }}
              >
                AI SEO Repos
              </h1>
              <div
                style={{
                  background: "#2563EB",
                  color: "#FFFFFF",
                  width: 80,
                  height: 80,
                  borderRadius: 40,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 32,
                  fontWeight: 800,
                }}
              >
                {currentSec >= 7.2 ? "1/4" : "0/4"}
              </div>
            </div>

            {/* 4 Checklist Rows */}
            {[
              {
                title: "1. Claude SEO",
                sub: "Complete Audit & Speed",
                checked: currentSec >= 7.2,
              },
              {
                title: "2. GEO SEO Claude",
                sub: "AI Overviews Citations",
                checked: false,
              },
              {
                title: "3. DevTools MCP",
                sub: "In-Browser DOM & Render",
                checked: false,
              },
              {
                title: "4. Search Console MCP",
                sub: "Hidden Keyword Mining",
                checked: false,
              },
            ].map((item, idx) => (
              <div
                key={idx}
                style={{
                  background: item.checked ? "#EFF6FF" : "#FFFFFF",
                  border: `2px solid ${item.checked ? "#2563EB" : "#E5E7EB"}`,
                  borderRadius: 20,
                  padding: "20px 24px",
                  display: "flex",
                  alignItems: "center",
                  gap: 20,
                  marginBottom: 16,
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    background: item.checked ? "#2563EB" : "#FFFFFF",
                    border: item.checked ? "none" : "3px solid #D1D5DB",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#FFFFFF",
                    fontSize: 28,
                    fontWeight: 900,
                  }}
                >
                  {item.checked && "✓"}
                </div>
                <div>
                  <div
                    style={{
                      fontSize: 38,
                      fontWeight: 700,
                      color: "#111827",
                    }}
                  >
                    {item.title}
                  </div>
                  <div
                    style={{
                      fontSize: 28,
                      fontWeight: 600,
                      color: "#6B7280",
                    }}
                  >
                    {item.sub}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Blue 'me' Pointer Tag above head */}
          <div
            style={{
              position: "absolute",
              top: 960,
              left: 0,
              right: 0,
              display: "flex",
              justifyContent: "center",
              zIndex: 30,
            }}
          >
            <div
              style={{
                background: "#2563EB",
                color: "#FFFFFF",
                fontSize: 32,
                fontWeight: 800,
                padding: "8px 30px",
                borderRadius: 14,
                boxShadow: "0 8px 20px -3px rgba(37, 99, 235, 0.4)",
              }}
            >
              me
            </div>
          </div>

          {/* Animated Mouse Cursor clicking Row 1 */}
          <MouseCursor
            x={interpolate(frame, [170, 215], [850, 200], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}
            y={interpolate(frame, [170, 215], [750, 300], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}
            isClicking={frame >= 210 && frame <= 222}
          />

          <KineticSubtitle currentSec={currentSec} centerY={1750} />
        </AbsoluteFill>
      )}

      {/* ===================================================================
          SCENE 3: REPO 1 — CLAUDE SEO (8.8s - 16.5s) — FULL SCREEN DEDICATED
          =================================================================== */}
      {isScene3 && (
        <AbsoluteFill style={{ padding: "120px 70px" }}>
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: 36,
              padding: "50px 40px",
              boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.1)",
              border: "3px solid #E5E7EB",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              gap: 32,
            }}
          >
            {/* Header with 3D Coral Squircle */}
            <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 32,
                  background: "#FF5B22",
                  color: "#FFFFFF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 60,
                  fontWeight: 900,
                  boxShadow: "0 12px 24px -4px rgba(255, 91, 34, 0.4)",
                }}
              >
                C
              </div>
              <div>
                <div
                  style={{
                    fontSize: 50,
                    fontWeight: 800,
                    color: "#111827",
                  }}
                >
                  Claude SEO Engine
                </div>
                <div
                  style={{
                    fontSize: 32,
                    fontWeight: 600,
                    color: "#6B7280",
                  }}
                >
                  Full Website Audit & Core Web Vitals
                </div>
              </div>
            </div>

            {/* Input Field with live typing */}
            <div>
              <div
                style={{
                  fontSize: 36,
                  fontWeight: 700,
                  color: "#111827",
                  marginBottom: 12,
                }}
              >
                Target Website URL
              </div>
              <div
                style={{
                  background: "#F9FAFB",
                  border: "3px solid #FF5B22",
                  borderRadius: 20,
                  padding: "24px 30px",
                  fontSize: 44,
                  fontWeight: 700,
                  color: "#111827",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <span>
                  {"yoursite.com/store".slice(
                    0,
                    Math.floor(
                      interpolate(frame, [275, 315], [0, 18], {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                      })
                    )
                  )}
                </span>
                <span style={{ color: "#FF5B22", opacity: frame % 16 < 8 ? 1 : 0 }}>
                  |
                </span>
              </div>
            </div>

            {/* Action Button */}
            <div
              style={{
                background: currentSec >= 11.0 ? "#E04815" : "#FF5B22",
                color: "#FFFFFF",
                fontSize: 46,
                fontWeight: 800,
                textAlign: "center",
                padding: "26px",
                borderRadius: 24,
                boxShadow: "0 15px 30px -5px rgba(255, 91, 34, 0.35)",
                transform: currentSec >= 11.0 && currentSec <= 11.4 ? "scale(0.96)" : "scale(1)",
              }}
            >
              {currentSec >= 11.0 ? "Auditing Site & Core Web Vitals..." : "Run Complete SEO Audit"}
            </div>

            {/* Live Audit Checkmark Rows */}
            {currentSec >= 11.0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {[
                  { name: "Core Web Vitals (LCP: 0.8s)", status: "RESOLVED" },
                  { name: "Missing Schema Markup", status: "INJECTED" },
                  { name: "18 Crawl Budget Bottlenecks", status: "OPTIMIZED" },
                ].map((row, r_i) => (
                  <div
                    key={r_i}
                    style={{
                      background: "#F0FDF4",
                      border: "2px solid #10B981",
                      borderRadius: 20,
                      padding: "22px 30px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ fontSize: 34, fontWeight: 700, color: "#065F46" }}>
                      • {row.name}
                    </span>
                    <span style={{ fontSize: 36, fontWeight: 800, color: "#10B981" }}>
                      {row.status}
                    </span>
                  </div>
                ))}

                {/* Big Score Box */}
                <div
                  style={{
                    background: "#F9FAFB",
                    border: "2px solid #E5E7EB",
                    borderRadius: 28,
                    padding: "35px 40px",
                    marginTop: 20,
                  }}
                >
                  <div style={{ fontSize: 32, fontWeight: 700, color: "#6B7280" }}>
                    OVERALL AUDIT HEALTH SCORE
                  </div>
                  <div
                    style={{
                      fontSize: 84,
                      fontWeight: 900,
                      color: "#10B981",
                      margin: "10px 0",
                    }}
                  >
                    98 / 100
                  </div>
                  <div style={{ fontSize: 36, fontWeight: 800, color: "#10B981" }}>
                    • ALL WEBSITE LAG DETECTED & RESOLVED
                  </div>
                </div>
              </div>
            )}
          </div>

          <KineticSubtitle currentSec={currentSec} centerY={1750} />
        </AbsoluteFill>
      )}

      {/* ===================================================================
          SCENE 4: REPO 2 — GEO SEO CLAUDE (16.5s - 29.5s) — FULL SCREEN
          =================================================================== */}
      {isScene4 && (
        <AbsoluteFill style={{ padding: "120px 70px" }}>
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: 36,
              padding: "45px 40px",
              boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.1)",
              border: "3px solid #E5E7EB",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              gap: 28,
            }}
          >
            {/* Header with Google colorful Squircle */}
            <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 32,
                  background: "#EA4335",
                  color: "#FFFFFF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 60,
                  fontWeight: 900,
                  boxShadow: "0 12px 24px -4px rgba(234, 67, 53, 0.4)",
                }}
              >
                G
              </div>
              <div>
                <div style={{ fontSize: 50, fontWeight: 800, color: "#111827" }}>
                  GEO SEO Claude
                </div>
                <div style={{ fontSize: 32, fontWeight: 600, color: "#6B7280" }}>
                  Rank Inside Google AI Overviews & Citations
                </div>
              </div>
            </div>

            {/* Venn Diagram: You vs Competitors */}
            <div
              style={{
                position: "relative",
                height: 380,
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              {/* Disc 1: You */}
              <div
                style={{
                  position: "absolute",
                  left: 120,
                  width: 340,
                  height: 340,
                  borderRadius: 170,
                  background: "#F3F4F6",
                  border: "3px solid #E5E7EB",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 15,
                }}
              >
                <span style={{ fontSize: 36, fontWeight: 800, color: "#111827" }}>
                  You
                </span>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 15 }}>
                  {[1, 2, 3, 4].map((k) => (
                    <div
                      key={k}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        border: "6px solid #9CA3AF",
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Disc 2: Competitors (Mint Green) */}
              <div
                style={{
                  position: "absolute",
                  right: 120,
                  width: 340,
                  height: 340,
                  borderRadius: 170,
                  background: "#ECFDF5",
                  border: "4px solid #10B981",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 15,
                  boxShadow: "0 15px 35px -5px rgba(16, 185, 129, 0.3)",
                }}
              >
                <span style={{ fontSize: 36, fontWeight: 800, color: "#111827" }}>
                  Competitors
                </span>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 15 }}>
                  {[1, 2, 3, 4].map((k) => (
                    <div
                      key={k}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        border: "6px solid #10B981",
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div
              style={{
                textAlign: "center",
                fontSize: 38,
                fontWeight: 800,
                color: "#10B981",
              }}
            >
              They have it • you don't
            </div>

            {/* AI Citation Sources Table */}
            <div
              style={{
                background: "#F9FAFB",
                border: "2px solid #E5E7EB",
                borderRadius: 26,
                padding: "20px 30px",
              }}
            >
              <div
                style={{
                  background: "#D1FAE5",
                  padding: "16px 24px",
                  borderRadius: 18,
                  fontSize: 36,
                  fontWeight: 800,
                  color: "#065F46",
                  marginBottom: 16,
                }}
              >
                + Cited In AI Overviews & LLM Answers
              </div>
              {[
                { name: "ChatGPT 4o", status: "CITED" },
                { name: "Google Gemini", status: "FEATURED" },
                { name: "Claude 3.7", status: "PRIMARY" },
                { name: "Perplexity AI", status: "SOURCE #1" },
              ].map((row, r_i) => (
                <div
                  key={r_i}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "18px 0",
                    borderTop: r_i > 0 ? "2px solid #F3F4F6" : "none",
                  }}
                >
                  <span style={{ fontSize: 40, fontWeight: 800, color: "#111827" }}>
                    {row.name}
                  </span>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 10,
                        background: "#10B981",
                      }}
                    />
                    <span style={{ fontSize: 36, fontWeight: 800, color: "#10B981" }}>
                      {row.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* AI Citation Proportion Bar */}
            <div
              style={{
                background: "#FFFFFF",
                border: "2px solid #E5E7EB",
                borderRadius: 24,
                padding: "28px 34px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 34,
                  fontWeight: 800,
                  marginBottom: 16,
                }}
              >
                <span style={{ color: "#6B7280" }}>AI CITATION PROPORTION</span>
                <span style={{ color: "#10B981", fontSize: 42 }}>88.4%</span>
              </div>
              <div
                style={{
                  background: "#E5E7EB",
                  height: 38,
                  borderRadius: 19,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${interpolate(frame, [495, 600], [0, 88.4], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                    })}%`,
                    height: "100%",
                    background: "#10B981",
                    borderRadius: 19,
                  }}
                />
              </div>
            </div>
          </div>

          <KineticSubtitle currentSec={currentSec} centerY={1750} />
        </AbsoluteFill>
      )}

      {/* ===================================================================
          SCENE 5: REPO 3 — DEVTOOLS MCP (29.5s - 40.5s) — FULL SCREEN
          =================================================================== */}
      {isScene5 && (
        <AbsoluteFill style={{ padding: "120px 70px" }}>
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: 36,
              padding: "45px 40px",
              boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.1)",
              border: "3px solid #E5E7EB",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              gap: 28,
            }}
          >
            {/* Header with Cyan Squircle */}
            <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 32,
                  background: "#06B6D4",
                  color: "#FFFFFF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 60,
                  fontWeight: 900,
                  boxShadow: "0 12px 24px -4px rgba(6, 182, 212, 0.4)",
                }}
              >
                D
              </div>
              <div>
                <div style={{ fontSize: 50, fontWeight: 800, color: "#111827" }}>
                  Google DevTools MCP
                </div>
                <div style={{ fontSize: 32, fontWeight: 600, color: "#6B7280" }}>
                  Real-Time In-Browser DOM & CSS Rendering
                </div>
              </div>
            </div>

            {/* macOS Browser Window with Box Model */}
            <div
              style={{
                background: "#F9FAFB",
                border: "3px solid #E5E7EB",
                borderRadius: 28,
                overflow: "hidden",
              }}
            >
              {/* Window Header Dots */}
              <div
                style={{
                  background: "#F3F4F6",
                  padding: "18px 24px",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <div style={{ width: 18, height: 18, borderRadius: 9, background: "#EF4444" }} />
                <div style={{ width: 18, height: 18, borderRadius: 9, background: "#F59E0B" }} />
                <div style={{ width: 18, height: 18, borderRadius: 9, background: "#10B981" }} />
                <span
                  style={{
                    marginLeft: 20,
                    fontSize: 26,
                    color: "#6B7280",
                    fontFamily: "Courier New, monospace",
                  }}
                >
                  devtools://inspector / viewport 9:16
                </span>
              </div>

              {/* CSS Box Model Nested Zones */}
              <div style={{ padding: "30px" }}>
                <div
                  style={{
                    background: "#FEF3C7",
                    border: "2px solid #F59E0B",
                    borderRadius: 20,
                    padding: "24px",
                  }}
                >
                  <div style={{ fontSize: 24, fontWeight: 700, color: "#B45309", marginBottom: 15 }}>
                    MARGIN (32px auto)
                  </div>
                  <div
                    style={{
                      background: "#DCFCE7",
                      border: "2px solid #10B981",
                      borderRadius: 16,
                      padding: "24px",
                    }}
                  >
                    <div style={{ fontSize: 24, fontWeight: 700, color: "#15803D", marginBottom: 15 }}>
                      PADDING (24px 32px)
                    </div>
                    <div
                      style={{
                        background: "#FFFFFF",
                        border: "3px solid #2563EB",
                        borderRadius: 14,
                        padding: "35px",
                        position: "relative",
                      }}
                    >
                      <div style={{ fontSize: 42, fontWeight: 800, color: "#111827", marginBottom: 15 }}>
                        CONTENT: MOBILE VIEWPORT
                      </div>
                      <div style={{ fontSize: 36, fontWeight: 700, color: "#2563EB", marginBottom: 15 }}>
                        Resolution: 1080 x 1920 | DPI: 3.0x
                      </div>
                      <div style={{ fontSize: 36, fontWeight: 800, color: "#10B981" }}>
                        STATUS: PIXEL-PERFECT RENDER
                      </div>

                      {/* Tooltip Card */}
                      <div
                        style={{
                          position: "absolute",
                          bottom: 25,
                          right: 25,
                          background: "#1F2937",
                          color: "#FFFFFF",
                          padding: "14px 24px",
                          borderRadius: 12,
                          fontSize: 30,
                          fontWeight: 700,
                        }}
                      >
                        Element: &lt;button.cta&gt;
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* DevTools Benefits Box */}
            <div
              style={{
                background: "#F9FAFB",
                border: "2px solid #E5E7EB",
                borderRadius: 28,
                padding: "35px",
              }}
            >
              <div style={{ fontSize: 38, fontWeight: 800, color: "#111827", marginBottom: 20 }}>
                WHY DEVTOOLS MCP IS ESSENTIAL:
              </div>
              {[
                "• Verifies exactly how Google sees & renders your page",
                "• Detects layout shifts (CLS) & broken CSS styling",
                "• Hands actual DOM elements directly to your AI Agent",
              ].map((pt, p_i) => (
                <div
                  key={p_i}
                  style={{
                    fontSize: 34,
                    fontWeight: 600,
                    color: "#4B5563",
                    marginBottom: 16,
                  }}
                >
                  {pt}
                </div>
              ))}
            </div>
          </div>

          <KineticSubtitle currentSec={currentSec} centerY={1750} />
        </AbsoluteFill>
      )}

      {/* ===================================================================
          SCENE 6: REPO 4 — SEARCH CONSOLE MCP (40.5s - 51.5s) — FULL SCREEN
          =================================================================== */}
      {isScene6 && (
        <AbsoluteFill style={{ padding: "120px 70px" }}>
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: 36,
              padding: "45px 40px",
              boxShadow: "0 25px 60px -15px rgba(0, 0, 0, 0.1)",
              border: "3px solid #E5E7EB",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              gap: 28,
            }}
          >
            {/* Header with Purple Squircle */}
            <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 32,
                  background: "#9333EA",
                  color: "#FFFFFF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 60,
                  fontWeight: 900,
                  boxShadow: "0 12px 24px -4px rgba(147, 51, 234, 0.4)",
                }}
              >
                S
              </div>
              <div>
                <div style={{ fontSize: 50, fontWeight: 800, color: "#111827" }}>
                  Google Search Console MCP
                </div>
                <div style={{ fontSize: 32, fontWeight: 600, color: "#6B7280" }}>
                  Extract Hidden Ranking Keywords & Traffic Data
                </div>
              </div>
            </div>

            {/* 3 Stat Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 20 }}>
              {[
                { label: "CLICKS", val: "+18.4K", color: "#2563EB" },
                { label: "IMPRESSIONS", val: "840K", color: "#9333EA" },
                { label: "AVG RANK", val: "4.2", color: "#10B981" },
              ].map((s, s_i) => (
                <div
                  key={s_i}
                  style={{
                    background: "#F9FAFB",
                    border: "2px solid #E5E7EB",
                    borderRadius: 22,
                    padding: "24px",
                  }}
                >
                  <div style={{ fontSize: 24, fontWeight: 700, color: "#6B7280", marginBottom: 8 }}>
                    {s.label}
                  </div>
                  <div style={{ fontSize: 48, fontWeight: 900, color: s.color }}>
                    {s.val}
                  </div>
                </div>
              ))}
            </div>

            {/* Growth Trendline Graph */}
            <div
              style={{
                background: "#F9FAFB",
                border: "2px solid #E5E7EB",
                borderRadius: 24,
                padding: "30px",
                position: "relative",
                height: 380,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 25,
                  right: 35,
                  fontSize: 34,
                  fontWeight: 800,
                  color: "#10B981",
                }}
              >
                +340% TRAFFIC GROWTH
              </div>
              <svg width="100%" height="100%" viewBox="0 0 840 280">
                <path
                  d="M 40 240 Q 240 200, 440 140 T 800 40"
                  fill="none"
                  stroke="#FF5B22"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <circle cx="800" cy="40" r="16" fill="#10B981" />
              </svg>
            </div>

            {/* Revealed Keywords List */}
            <div
              style={{
                background: "#FFFFFF",
                border: "2px solid #E5E7EB",
                borderRadius: 26,
                padding: "30px",
              }}
            >
              <div style={{ fontSize: 38, fontWeight: 800, color: "#111827", marginBottom: 20 }}>
                SECRET UNTAPPED KEYWORDS MINED:
              </div>
              {[
                { kw: "'ai agent backlink automation'", vol: "Vol: 45K", rank: "Rank #1" },
                { kw: "'geo seo claude optimization'", vol: "Vol: 92K", rank: "Rank #1" },
                { kw: "'mcp real time browser tools'", vol: "Vol: 28K", rank: "Rank #2" },
                { kw: "'autonomous seo coding agent'", vol: "Vol: 18K", rank: "Rank #3" },
              ].map((k, k_i) => (
                <div
                  key={k_i}
                  style={{
                    background: "#F9FAFB",
                    border: "2px solid #E5E7EB",
                    borderRadius: 18,
                    padding: "20px 24px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 14,
                  }}
                >
                  <span style={{ fontSize: 34, fontWeight: 700, color: "#111827" }}>
                    {k.kw}
                  </span>
                  <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
                    <span style={{ fontSize: 32, fontWeight: 800, color: "#FF5B22" }}>
                      {k.vol}
                    </span>
                    <span style={{ fontSize: 34, fontWeight: 800, color: "#10B981" }}>
                      {k.rank}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <KineticSubtitle currentSec={currentSec} centerY={1750} />
        </AbsoluteFill>
      )}

      {/* ===================================================================
          SCENE 7: OUTRO (51.5s - End) — FULL RAW VIDEO + LOWER THIRD CTA CARD
          =================================================================== */}
      {isScene7 && (
        <AbsoluteFill>
          {/* Creator video full screen (1080x1920 unscaled, zero distortion) */}
          <OffthreadVideo
            src={staticFile("repo.m4v")}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />

          {/* Floating White CTA Card (y = 1340 to 1780) — Over 140px clearance below chin! */}
          <div
            style={{
              position: "absolute",
              top: 1340,
              left: 60,
              right: 60,
              background: "#FFFFFF",
              borderRadius: 34,
              padding: "35px 40px",
              boxShadow: "0 25px 60px -10px rgba(0, 0, 0, 0.25)",
              border: "2px solid #E5E7EB",
              textAlign: "center",
              zIndex: 30,
            }}
          >
            <div style={{ fontSize: 46, fontWeight: 800, color: "#111827", marginBottom: 12 }}>
              Want All 4 AI SEO Repos?
            </div>
            <div style={{ fontSize: 32, fontWeight: 600, color: "#6B7280", marginBottom: 25 }}>
              Comment below to get instant links in your DM
            </div>

            <div
              style={{
                background: "#10B981",
                color: "#FFFFFF",
                fontSize: 60,
                fontWeight: 900,
                padding: "24px",
                borderRadius: 24,
                boxShadow: "0 15px 35px -5px rgba(16, 185, 129, 0.4)",
                marginBottom: 25,
                transform: `scale(${1 + Math.sin(frame / 6) * 0.03})`,
              }}
            >
              COMMENT "REPO"
            </div>

            <div style={{ fontSize: 30, fontWeight: 700, color: "#1F2937" }}>
              1. Claude SEO &nbsp; 2. GEO SEO &nbsp; 3. DevTools &nbsp; 4. GSC
            </div>
          </div>

          <KineticSubtitle currentSec={currentSec} centerY={1820} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
