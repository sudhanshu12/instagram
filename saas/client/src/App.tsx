import React, { useEffect, useMemo, useRef, useState } from "react";
import { Player } from "@remotion/player";
import {
  CheckCircle2,
  Download,
  Film,
  KeyRound,
  Layers,
  Link2,
  Loader2,
  Play,
  Scissors,
  Sparkles,
  Type,
  Upload,
  Wand2,
} from "lucide-react";
import {
  DynamicLayercutReel,
  type DynamicReelProject,
} from "../../../remotion/src/DynamicLayercutReel";

interface LibrarySample {
  name: string;
  videoPath: string;
  videoUrl: string;
}

interface LibraryRef {
  name: string;
  path: string;
}

interface ClonedStyleResponse {
  styleId: string;
  styleProfile: {
    sourceName: string;
    durationSec: number;
    avgCutSec: number;
    cutsPerMin: number;
    layoutArchetype?:
      | "layercut"
      | "layercut-halftone"
      | "studio-card-explainer"
      | "studio-director"
      | "studio-minimal-zoom"
      | "kinetic-video-overlay";
    framingMode: "studio-blend" | "studio-card" | "full-overlay" | "split-broll";
    transitionStyle: "whip-streak" | "halftone-dots" | "flash-cut" | "none";
    hasHalftoneRing?: boolean;
    showTopProgress?: boolean;
    captionStyle?:
      | "floating-mixed"
      | "kinetic-word-pop"
      | "light-pill"
      | "dark-pill";
    captionPlacement?: "above-head" | "bottom";
    captionTheme?: "dark-pill" | "light-pill" | "floating";
    captionFontSize: number;
    captionBottomPx: number;
    theme: DynamicReelProject["theme"];
    paletteSamples: string[];
  };
}

interface JobState {
  id: string;
  title: string;
  status: "processing" | "ready" | "rendering" | "exported" | "error";
  stage: string;
  renderProgress: number;
  error?: string;
  project?: DynamicReelProject;
  exportUrl?: string;
  exportFile?: string;
}

export default function App() {
  const [samples, setSamples] = useState<LibrarySample[]>([]);
  const [refs, setRefs] = useState<LibraryRef[]>([]);

  // Source & Clone Inputs (supports 1+ clips, e.g. phone intro + laptop screen recording)
  const [videoFiles, setVideoFiles] = useState<File[]>([]);
  const [selectedSample, setSelectedSample] = useState<LibrarySample | null>(
    null
  );
  const [title, setTitle] = useState("Auto Layercut Reel");
  const [cutSilences, setCutSilences] = useState(true);
  const [includeCaptions, setIncludeCaptions] = useState(true);

  // Reference Style Cloning
  const [refInput, setRefInput] = useState("");
  const [refFile, setRefFile] = useState<File | null>(null);
  const [cloning, setCloning] = useState(false);
  const [cloneError, setCloneError] = useState<string | null>(null);
  const [clonedStyle, setClonedStyle] = useState<
    ClonedStyleResponse["styleProfile"] | null
  >(null);

  // Gemini AI Director settings
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [geminiModel, setGeminiModel] = useState("gemini-3.5-flash-lite");
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [geminiKeyInput, setGeminiKeyInput] = useState("");
  const [savingKey, setSavingKey] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);

  // Active Job & Live Remotion Project State (empty until user generates or resumes a job)
  const [job, setJob] = useState<JobState | null>(null);
  const [project, setProject] = useState<DynamicReelProject | null>(null);
  const [rightTab, setRightTab] = useState<"beats" | "captions" | "json">(
    "beats"
  );
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    fetch("/api/library")
      .then((r) => r.json())
      .then((data) => {
        setSamples(data.samples || []);
        setRefs(data.refs || []);
      })
      .catch(() => {});
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        setGeminiConfigured(Boolean(data.geminiConfigured));
        if (data.geminiModel) setGeminiModel(String(data.geminiModel));
      })
      .catch(() => {});
  }, []);

  const handleSaveGeminiKey = async () => {
    if (!geminiKeyInput.trim()) return;
    setSavingKey(true);
    setKeyError(null);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ geminiApiKey: geminiKeyInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setKeyError(data.error || "Could not verify Gemini API key.");
      } else {
        setGeminiConfigured(true);
        setShowKeyInput(false);
        setGeminiKeyInput("");
      }
    } catch {
      setKeyError("Failed to contact backend server.");
    } finally {
      setSavingKey(false);
    }
  };

  // Poll processing/rendering job status
  useEffect(() => {
    if (
      !job ||
      (job.status !== "processing" && job.status !== "rendering")
    ) {
      return;
    }
    const timer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/jobs/${job.id}`);
        if (!res.ok) return;
        const next: JobState = await res.json();
        setJob(next);
        if (next.project && next.status === "ready" && job.status === "processing") {
          setProject(next.project);
        }
      } catch {
        // retry on next tick
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [job]);

  const updateProjectLive = (
    updater: (prev: DynamicReelProject) => DynamicReelProject
  ) => {
    setProject((prev) => {
      if (!prev) return null;
      const next = updater(prev);
      if (job?.id) {
        if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = window.setTimeout(() => {
          fetch(`/api/jobs/${job.id}/project`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(next),
          }).catch(() => {});
        }, 300);
      }
      return next;
    });
  };

  const handleResetProject = () => {
    setJob(null);
    setProject(null);
  };

  const applyClonedProfile = (prof: ClonedStyleResponse["styleProfile"]) => {
    setClonedStyle(prof);
    const arch = prof.layoutArchetype || "layercut-halftone";
    updateProjectLive((prev) => ({
      ...prev,
      archetype: arch,
      theme: prof.theme,
      framingMode: prof.framingMode,
      transitionStyle: prof.transitionStyle,
      hasHalftoneRing: prof.hasHalftoneRing ?? arch === "layercut-halftone",
      showTopProgress: Boolean(prof.showTopProgress),
      captionStyle: prof.captionStyle || "floating-mixed",
      captionPlacement: prof.captionPlacement || "bottom",
      captionTheme: prof.captionTheme || "floating",
      captionFontSize: prof.captionFontSize,
      captionBottomPx: prof.captionBottomPx,
      beats: prev.beats.map((b, i) => ({
        ...b,
        layout:
          arch === "studio-card-explainer"
            ? i === 0 || (prev.beats.length >= 4 && i === prev.beats.length - 1)
              ? "above-head"
              : "full-stage"
            : arch === "studio-minimal-zoom"
              ? i % 2 === 1
                ? "full-stage"
                : "above-head"
              : "above-head",
      })),
    }));
  };

  const handleCloneStyle = async (
    overrideSource?: string,
    overrideFile?: File | null
  ): Promise<ClonedStyleResponse["styleProfile"] | null> => {
    const fileToSend = overrideFile !== undefined ? overrideFile : refFile;
    const sourceToSend = (overrideSource ?? refInput).trim();
    if (!fileToSend && !sourceToSend) return null;

    setCloning(true);
    setCloneError(null);
    try {
      let res: Response;
      if (fileToSend) {
        const fd = new FormData();
        fd.append("referenceVideo", fileToSend);
        res = await fetch("/api/clone-style", { method: "POST", body: fd });
      } else {
        res = await fetch("/api/clone-style", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ source: sourceToSend }),
        });
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Clone failed");
      applyClonedProfile(data.styleProfile);
      return data.styleProfile as ClonedStyleResponse["styleProfile"];
    } catch (err) {
      setCloneError(
        err instanceof Error ? err.message : "Could not clone style"
      );
      return null;
    } finally {
      setCloning(false);
    }
  };

  const handleGenerateEdit = async () => {
    let activeStyle = clonedStyle;

    // Auto-clone automatically if a reference clip or link is provided
    if (!activeStyle && (refFile || refInput.trim())) {
      const freshlyCloned = await handleCloneStyle(refInput, refFile);
      if (freshlyCloned) {
        activeStyle = freshlyCloned;
      }
    }

    const fd = new FormData();
    fd.append("title", title);
    fd.append("cutSilences", cutSilences ? "1" : "0");
    fd.append("showCaptions", includeCaptions ? "1" : "0");
    fd.append("framingMode", "auto");
    fd.append("presetId", activeStyle ? "cloned-style" : "studio-director");

    if (activeStyle) {
      fd.append("styleProfileJson", JSON.stringify(activeStyle));
    }
    if (videoFiles.length > 0) {
      for (const vf of videoFiles) {
        fd.append("video", vf);
      }
    } else if (selectedSample) {
      fd.append("sampleVideoPath", selectedSample.videoPath);
      fd.append("sampleVideoUrl", selectedSample.videoUrl);
    }

    const res = await fetch("/api/jobs", { method: "POST", body: fd });
    const data: JobState = await res.json();
    if (!res.ok) {
      alert((data as unknown as { error?: string }).error || "Upload failed");
      return;
    }
    setJob(data);
  };

  const handleRenderMp4 = async () => {
    if (!job?.id) return;
    await fetch(`/api/jobs/${job.id}/project`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(project),
    });
    const res = await fetch(`/api/jobs/${job.id}/render`, { method: "POST" });
    const updated: JobState = await res.json();
    setJob(updated);
  };

  const playerProps = useMemo(() => project, [project]);
  const isBusy = job?.status === "processing" || job?.status === "rendering";

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Top Studio Navigation */}
      <header
        style={{
          height: 64,
          backgroundColor: "#FFFFFF",
          borderBottom: "1px solid #E5E7EB",
          padding: "0 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "sticky",
          top: 0,
          zIndex: 50,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              backgroundColor: "#4B4BFF",
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 700,
            }}
          >
            <Layers size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: "-0.02em" }}>
              ReelCut{" "}
              <span className="font-serif-italic" style={{ color: "#4B4BFF", fontSize: 19 }}>
                Studio
              </span>
            </div>
            <div style={{ fontSize: 11, color: "#6B7280" }}>
              Automated Remotion Video Engine + Style Cloner
            </div>
          </div>
        </div>

        {/* Center Status Pill */}
        <div
          style={{
            backgroundColor: "#0A0A0D",
            color: "#FFFFFF",
            padding: "6px 14px",
            borderRadius: 999,
            fontSize: 12,
            display: "flex",
            alignItems: "center",
            gap: 8,
            whiteSpace: "nowrap",
          }}
        >
          {isBusy ? (
            <Loader2 size={14} className="animate-spin" style={{ animation: "spin 1s linear infinite" }} />
          ) : (
            <Sparkles size={14} color="#FACC15" />
          )}
          <span>
            {job
              ? job.stage
              : "Upload raw video or pick sample -> Auto-Edit with Remotion"}
          </span>
        </div>

        {/* Export Actions */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0, whiteSpace: "nowrap" }}>
          {(job || project) && (
            <button
              onClick={handleResetProject}
              style={{
                backgroundColor: "#F3F4F6",
                color: "#374151",
                border: "1px solid #E5E7EB",
                padding: "9px 14px",
                borderRadius: 999,
                fontWeight: 600,
                fontSize: 12,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              New Reel
            </button>
          )}
          {job?.exportUrl && (
            <a
              href={job.exportUrl}
              download={job.exportFile || "reel.mp4"}
              style={{
                backgroundColor: "#10B981",
                color: "#FFFFFF",
                textDecoration: "none",
                padding: "9px 16px",
                borderRadius: 999,
                fontWeight: 600,
                fontSize: 13,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                whiteSpace: "nowrap",
              }}
            >
              <Download size={15} />
              Download MP4
            </a>
          )}
          <button
            onClick={handleRenderMp4}
            disabled={!job || job.status === "processing" || job.status === "rendering"}
            style={{
              backgroundColor:
                !job || isBusy ? "#E5E7EB" : "#0A0A0D",
              color: !job || isBusy ? "#9CA3AF" : "#FFFFFF",
              border: "none",
              padding: "9px 18px",
              borderRadius: 999,
              fontWeight: 600,
              fontSize: 13,
              cursor: !job || isBusy ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              whiteSpace: "nowrap",
            }}
          >
            <Film size={15} />
            {job?.status === "rendering"
              ? `Rendering ${job.renderProgress}%`
              : "Render MP4"}
          </button>
        </div>
      </header>

      {/* Main 3-Pane Studio Workspace */}
      <main className="studio-grid" style={{ flex: 1 }}>
        {/* LEFT PANE: Upload + Style Cloner + Presets */}
        <section
          style={{
            backgroundColor: "#FFFFFF",
            border: "1px solid #E5E7EB",
            borderRadius: 20,
            padding: 18,
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          {/* 1. Raw Video Source */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#6B7280", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
              1. Raw Video Input
            </div>
            <label
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 6,
                border: "1.5px dashed #CBD5E1",
                borderRadius: 14,
                padding: "14px 12px",
                cursor: "pointer",
                backgroundColor: videoFiles.length > 0 ? "#EEF2FF" : "#FAFAFA",
                textAlign: "center",
              }}
            >
              <Upload size={18} color="#4B4BFF" />
              <span style={{ fontSize: 13, fontWeight: 600 }}>
                {videoFiles.length === 0
                  ? "Upload .mp4 / .m4v / .mov clip(s)"
                  : videoFiles.length === 1
                    ? videoFiles[0].name
                    : `${videoFiles.length} clips queued (camera + screen)`}
              </span>
              <span style={{ fontSize: 11, color: "#6B7280" }}>
                Drop 1 clip or select camera + screen recordings in order
              </span>
              <input
                type="file"
                accept="video/*"
                multiple
                style={{ display: "none" }}
                onChange={(e) => {
                  const picked = Array.from(e.target.files || []);
                  if (picked.length > 0) {
                    setVideoFiles((prev) => [...prev, ...picked].slice(0, 6));
                    setSelectedSample(null);
                  }
                  e.target.value = "";
                }}
              />
            </label>

            {videoFiles.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 6 }}>
                {videoFiles.map((vf, idx) => (
                  <div
                    key={`${vf.name}-${idx}`}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      fontSize: 11,
                      padding: "4px 8px",
                      borderRadius: 8,
                      backgroundColor: "#F3F4F6",
                      color: "#374151",
                    }}
                  >
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      Clip {idx + 1}: {vf.name}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setVideoFiles((prev) => prev.filter((_, j) => j !== idx))
                      }
                      style={{
                        border: "none",
                        background: "transparent",
                        color: "#6B7280",
                        cursor: "pointer",
                        fontWeight: 700,
                        paddingLeft: 6,
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            {samples.length > 0 && (
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: 11, color: "#6B7280", marginBottom: 4 }}>
                  Or test with workspace clip:
                </div>
                <select
                  value={selectedSample?.videoPath || ""}
                  onChange={(e) => {
                    const found =
                      samples.find((s) => s.videoPath === e.target.value) ||
                      null;
                    setSelectedSample(found);
                    if (found) setVideoFiles([]);
                  }}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 10,
                    border: "1px solid #E5E7EB",
                    fontSize: 12,
                    backgroundColor: "#FFFFFF",
                  }}
                >
                  <option value="">-- Select sample clip --</option>
                  {samples.map((s) => (
                    <option key={s.videoPath} value={s.videoPath}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div style={{ marginTop: 10, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Reel title"
                style={{
                  flex: "1 1 140px",
                  padding: "7px 10px",
                  borderRadius: 10,
                  border: "1px solid #E5E7EB",
                  fontSize: 12,
                }}
              />
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                <input
                  type="checkbox"
                  checked={cutSilences}
                  onChange={(e) => setCutSilences(e.target.checked)}
                />
                <Scissors size={13} />
                Cut Silences
              </label>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                <input
                  type="checkbox"
                  checked={includeCaptions}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setIncludeCaptions(checked);
                    updateProjectLive((p) => ({ ...p, showCaptions: checked }));
                  }}
                />
                <Type size={13} />
                Include Captions
              </label>
            </div>
          </div>

          {/* 2. Reference Video Style Cloning */}
          <div style={{ borderTop: "1px solid #F1F5F9", paddingTop: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#6B7280", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
              <Link2 size={13} color="#4B4BFF" />
              2. Reference Video or Link (Clone Style)
            </div>

            {/* Option A: Upload Reference Video File */}
            <label
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                border: "1.5px dashed #CBD5E1",
                borderRadius: 12,
                padding: "9px 12px",
                cursor: cloning ? "wait" : "pointer",
                backgroundColor: refFile ? "#EEF2FF" : "#FAFAFA",
                marginBottom: 8,
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 12, fontWeight: 600, minWidth: 0 }}>
                <Upload size={14} color="#4B4BFF" style={{ flexShrink: 0 }} />
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {refFile ? refFile.name : "Upload reference video (.mp4 / .mov)"}
                </span>
              </span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: "#4B4BFF",
                  backgroundColor: "#EEF2FF",
                  padding: "3px 8px",
                  borderRadius: 999,
                  flexShrink: 0,
                }}
              >
                {cloning && refFile ? "Cloning..." : "Browse"}
              </span>
              <input
                type="file"
                accept="video/*"
                style={{ display: "none" }}
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setRefFile(f);
                  if (f) {
                    setRefInput("");
                    handleCloneStyle("", f);
                  }
                }}
              />
            </label>

            {/* Option B: Paste Reference Video URL */}
            <div style={{ display: "flex", gap: 6 }}>
              <input
                type="text"
                value={refInput}
                onChange={(e) => {
                  setRefInput(e.target.value);
                  if (e.target.value) setRefFile(null);
                }}
                placeholder="Or paste IG / YT / MP4 video link..."
                style={{
                  flex: 1,
                  padding: "8px 10px",
                  borderRadius: 10,
                  border: "1px solid #E5E7EB",
                  fontSize: 12,
                  minWidth: 0,
                }}
              />
              <button
                onClick={() => handleCloneStyle(refInput, null)}
                disabled={cloning || (!refInput.trim() && !refFile)}
                style={{
                  backgroundColor: "#4B4BFF",
                  color: "#FFFFFF",
                  border: "none",
                  borderRadius: 10,
                  padding: "0 12px",
                  fontWeight: 600,
                  fontSize: 12,
                  cursor: cloning ? "wait" : "pointer",
                  flexShrink: 0,
                }}
              >
                {cloning ? "..." : "Clone"}
              </button>
            </div>

            {refs.length > 0 && (
              <div style={{ marginTop: 6, display: "flex", flexWrap: "wrap", gap: 6 }}>
                {refs.map((r) => (
                  <button
                    key={r.path}
                    onClick={() => {
                      setRefFile(null);
                      setRefInput(r.path);
                    }}
                    style={{
                      fontSize: 10,
                      padding: "3px 8px",
                      borderRadius: 999,
                      border: "1px solid #E5E7EB",
                      backgroundColor: refInput === r.path ? "#EEF2FF" : "#F8FAFC",
                      cursor: "pointer",
                    }}
                  >
                    Ref: {r.name.slice(0, 16)}...
                  </button>
                ))}
              </div>
            )}

            {cloneError && (
              <div style={{ marginTop: 6, fontSize: 11, color: "#DC2626" }}>
                {cloneError}
              </div>
            )}

            {clonedStyle && (
              <div
                style={{
                  marginTop: 10,
                  padding: 10,
                  borderRadius: 12,
                  backgroundColor: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  fontSize: 11,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, marginBottom: 4 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <CheckCircle2 size={13} color="#10B981" />
                    Cloned Style Ready
                  </span>
                  <span className="font-mono">
                    {clonedStyle.cutsPerMin} cuts/m · {clonedStyle.avgCutSec}s
                  </span>
                </div>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  {clonedStyle.paletteSamples.map((hex, i) => (
                    <span
                      key={`${hex}-${i}`}
                      title={hex}
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: 6,
                        backgroundColor: hex,
                        border: "1px solid rgba(0,0,0,0.18)",
                      }}
                    />
                  ))}
                  <span style={{ color: "#64748B" }}>
                    {clonedStyle.layoutArchetype || clonedStyle.framingMode} ·{" "}
                    {clonedStyle.captionStyle || clonedStyle.captionTheme}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 3. Gemini AI Director Engine */}
          <div
            style={{
              borderTop: "1px solid #F1F5F9",
              paddingTop: 12,
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: 11,
                padding: "8px 10px",
                borderRadius: 10,
                backgroundColor: geminiConfigured ? "#ECFDF5" : "#FFFBEB",
                border: `1px solid ${geminiConfigured ? "#A7F3D0" : "#FDE68A"}`,
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontWeight: 700,
                  color: geminiConfigured ? "#065F46" : "#92400E",
                }}
              >
                <KeyRound size={13} />
                {geminiConfigured
                  ? `Gemini AI Connected (${geminiModel})`
                  : "Gemini API key not connected"}
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowKeyInput((v) => !v);
                  setKeyError(null);
                }}
                style={{
                  background: "none",
                  border: "none",
                  color: "#4B4BFF",
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                {showKeyInput ? "Cancel" : geminiConfigured ? "Change" : "Add Key"}
              </button>
            </div>

            {(showKeyInput || !geminiConfigured) && (
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <div style={{ display: "flex", gap: 6 }}>
                  <input
                    type="password"
                    value={geminiKeyInput}
                    onChange={(e) => setGeminiKeyInput(e.target.value)}
                    placeholder="Paste Gemini API key (AQ... / AIza...)"
                    style={{
                      flex: 1,
                      padding: "7px 10px",
                      borderRadius: 9,
                      border: "1px solid #CBD5E1",
                      fontSize: 12,
                      minWidth: 0,
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleSaveGeminiKey}
                    disabled={savingKey || !geminiKeyInput.trim()}
                    style={{
                      backgroundColor: "#0A0A0D",
                      color: "#FFFFFF",
                      border: "none",
                      borderRadius: 9,
                      padding: "0 12px",
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: savingKey ? "wait" : "pointer",
                      flexShrink: 0,
                    }}
                  >
                    {savingKey ? "..." : "Save"}
                  </button>
                </div>
                {keyError && (
                  <div style={{ fontSize: 11, color: "#DC2626" }}>{keyError}</div>
                )}
              </div>
            )}
          </div>

          <button
            onClick={handleGenerateEdit}
            disabled={isBusy || (videoFiles.length === 0 && !selectedSample)}
            style={{
              backgroundColor: "#4B4BFF",
              color: "#FFFFFF",
              border: "none",
              padding: "13px 18px",
              borderRadius: 14,
              fontWeight: 700,
              fontSize: 14,
              cursor: isBusy ? "wait" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              boxShadow: "0 12px 26px rgba(75, 75, 255, 0.25)",
            }}
          >
            <Wand2 size={16} />
            {job?.status === "processing"
              ? "Auto-Editing with AI..."
              : "Auto-Edit with Remotion"}
          </button>

          {job?.error && (
            <div style={{ fontSize: 12, color: "#DC2626", backgroundColor: "#FEF2F2", padding: 10, borderRadius: 10 }}>
              {job.error}
            </div>
          )}
        </section>

        {/* CENTER PANE: Live 9:16 Remotion Player */}
        <section
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#0A0A0D",
            borderRadius: 24,
            padding: "22px 18px",
            minHeight: 740,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 380,
              aspectRatio: "9 / 16",
              borderRadius: 22,
              overflow: "hidden",
              boxShadow: "0 28px 70px rgba(0,0,0,0.65)",
              border: "1px solid rgba(255,255,255,0.14)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background:
                "radial-gradient(circle at 50% 35%, #1E202B 0%, #101118 100%)",
            }}
          >
            {playerProps ? (
              <Player
                component={DynamicLayercutReel}
                inputProps={playerProps}
                durationInFrames={Math.max(30, playerProps.durationInFrames)}
                compositionWidth={1080}
                compositionHeight={1920}
                fps={playerProps.fps || 30}
                controls
                loop
                acknowledgeRemotionLicense
                style={{ width: "100%", height: "100%" }}
              />
            ) : (
              <div
                style={{
                  padding: 32,
                  textAlign: "center",
                  color: "rgba(255,255,255,0.78)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 16,
                    backgroundColor: "rgba(75,75,255,0.18)",
                    border: "1px solid rgba(75,75,255,0.45)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Film size={26} color="#818CF8" />
                </div>
                <div style={{ fontWeight: 700, fontSize: 16, color: "#FFFFFF" }}>
                  No Video Generated Yet
                </div>
                <div style={{ fontSize: 12.5, color: "rgba(255,255,255,0.6)", lineHeight: 1.5 }}>
                  Upload your raw clip (or pick a sample) on the left, attach a reference style link/video, and click{" "}
                  <strong style={{ color: "#FFFFFF" }}>Auto-Edit with Remotion</strong>.
                </div>
              </div>
            )}
          </div>

          {project && (
            <div
              style={{
                marginTop: 14,
                color: "rgba(255,255,255,0.7)",
                fontSize: 12,
                display: "flex",
                gap: 16,
              }}
              className="font-mono"
            >
              <span>
                <Play size={11} style={{ display: "inline", marginRight: 4 }} />
                {project.durationInFrames} frames ({(project.durationInFrames / (project.fps || 30)).toFixed(1)}s)
              </span>
              <span>Cuts: {project.segments.length}</span>
              <span>Beats: {project.beats.length}</span>
            </div>
          )}
        </section>

        {/* RIGHT PANE: Live Beats & Captions Inspector */}
        <section
          style={{
            backgroundColor: "#FFFFFF",
            border: "1px solid #E5E7EB",
            borderRadius: 20,
            padding: 18,
            display: "flex",
            flexDirection: "column",
            gap: 14,
            maxHeight: "calc(100vh - 102px)",
            overflowY: "auto",
          }}
        >
          {!project ? (
            <div style={{ padding: "12px 6px", display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#141416" }}>
                Beats &amp; Captions Inspector
              </div>
              <div style={{ fontSize: 12, color: "#6B7280", lineHeight: 1.55 }}>
                Once your video finishes processing, edit every beat card, layout mode, SFX trigger, and Roman Hinglish / English caption line right here before rendering your MP4.
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 12, color: "#374151" }}>
                <div style={{ padding: 10, borderRadius: 12, backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0" }}>
                  <strong>1. Upload or pick a raw clip</strong> (audio transcribed in English / Hinglish automatically)
                </div>
                <div style={{ padding: 10, borderRadius: 12, backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0" }}>
                  <strong>2. Clone a reference video or link</strong> to copy its pacing, card style &amp; colors
                </div>
                <div style={{ padding: 10, borderRadius: 12, backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0" }}>
                  <strong>3. Auto-Edit &amp; Export MP4</strong> via Remotion
                </div>
              </div>
            </div>
          ) : (
            <>
              <div style={{ display: "flex", gap: 6, backgroundColor: "#F3F4F6", padding: 4, borderRadius: 12 }}>
                {(["beats", "captions", "json"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setRightTab(t)}
                    style={{
                      flex: 1,
                      padding: "7px 10px",
                      borderRadius: 9,
                      border: "none",
                      backgroundColor: rightTab === t ? "#FFFFFF" : "transparent",
                      fontWeight: 600,
                      fontSize: 12,
                      cursor: "pointer",
                      textTransform: "capitalize",
                      boxShadow: rightTab === t ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
                    }}
                  >
                    {t === "beats" ? `Visual Beats (${project.beats.length})` : t === "captions" ? `Captions (${project.captions.length})` : "Project JSON"}
                  </button>
                ))}
              </div>

          {rightTab === "beats" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {project.beats.map((b, idx) => (
                <div
                  key={b.id}
                  style={{
                    border: "1px solid #E5E7EB",
                    borderRadius: 14,
                    padding: 12,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    backgroundColor: "#FAFAFA",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11 }}>
                    <span className="font-mono" style={{ fontWeight: 700, color: "#4B4BFF" }}>
                      {b.startSec.toFixed(1)}s – {b.endSec.toFixed(1)}s
                    </span>
                    <select
                      value={b.kind}
                      onChange={(e) => {
                        const val = e.target.value as typeof b.kind;
                        updateProjectLive((prev) => {
                          const next = [...prev.beats];
                          next[idx] = { ...b, kind: val };
                          return { ...prev, beats: next };
                        });
                      }}
                      style={{ fontSize: 11, padding: "2px 6px", borderRadius: 6, border: "1px solid #CBD5E1" }}
                    >
                      <option value="studio-hook">Studio Hook</option>
                      <option value="studio-toggle">Studio Toggle</option>
                      <option value="studio-step">Studio Step</option>
                      <option value="studio-cta">Studio Finale CTA</option>
                      <option value="kinetic-title">Kinetic Title</option>
                      <option value="glass-plate">Glass Card</option>
                      <option value="chart-card">Animated Chart</option>
                      <option value="image-card">Image Overlay</option>
                    </select>
                  </div>

                  {(b.stepNumber || b.stageKind || b.cardBadgeText || (b.microCards && b.microCards.length > 0)) && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                      {b.stepNumber && (
                        <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 6px", borderRadius: 6, backgroundColor: "#DCFCE7", color: "#15803D" }}>
                          Step {b.stepNumber}
                        </span>
                      )}
                      {b.stageKind && (
                        <span style={{ fontSize: 10, fontWeight: 600, padding: "2px 6px", borderRadius: 6, backgroundColor: "#EFF6FF", color: "#1D4ED8" }}>
                          {b.stageKind}
                        </span>
                      )}
                      {b.cardBadgeText && (
                        <span style={{ fontSize: 10, fontWeight: 600, padding: "2px 6px", borderRadius: 6, backgroundColor: "#F3F4F6", color: "#111827" }}>
                          {b.cardBadgeText}
                        </span>
                      )}
                      {b.microCards?.map((mc, mi) => (
                        <span key={mi} style={{ fontSize: 10, fontWeight: 600, padding: "2px 6px", borderRadius: 6, backgroundColor: "#FEF2F2", color: "#B91C1C" }}>
                          {mc.icon} {mc.title}
                        </span>
                      ))}
                    </div>
                  )}

                  <input
                    value={b.hero}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateProjectLive((prev) => {
                        const next = [...prev.beats];
                        next[idx] = { ...b, hero: val };
                        return { ...prev, beats: next };
                      });
                    }}
                    placeholder="Big Hero Word"
                    style={{ padding: "6px 8px", borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 12, fontWeight: 700 }}
                  />
                  <input
                    value={b.lead}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateProjectLive((prev) => {
                        const next = [...prev.beats];
                        next[idx] = { ...b, lead: val };
                        return { ...prev, beats: next };
                      });
                    }}
                    placeholder="Lead text"
                    style={{ padding: "6px 8px", borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 12 }}
                  />

                  <div style={{ display: "flex", gap: 6 }}>
                    <select
                      value={b.layout}
                      onChange={(e) => {
                        const val = e.target.value as typeof b.layout;
                        updateProjectLive((prev) => {
                          const next = [...prev.beats];
                          next[idx] = { ...b, layout: val };
                          return { ...prev, beats: next };
                        });
                      }}
                      style={{ flex: 1, fontSize: 11, padding: "4px 6px", borderRadius: 6, border: "1px solid #E5E7EB" }}
                    >
                      <option value="above-head">Above Head</option>
                      <option value="full-stage">Full-Stage Card</option>
                    </select>

                    <select
                      value={b.sfx}
                      onChange={(e) => {
                        const val = e.target.value as typeof b.sfx;
                        updateProjectLive((prev) => {
                          const next = [...prev.beats];
                          next[idx] = { ...b, sfx: val };
                          return { ...prev, beats: next };
                        });
                      }}
                      style={{ flex: 1, fontSize: 11, padding: "4px 6px", borderRadius: 6, border: "1px solid #E5E7EB" }}
                    >
                      <option value="none">No SFX</option>
                      <option value="whoosh">Whoosh</option>
                      <option value="pop">Pop</option>
                      <option value="chime">Chime</option>
                      <option value="impact">Impact</option>
                      <option value="switch">Switch</option>
                      <option value="mouse-click">Mouse Click</option>
                      <option value="ding">Ding</option>
                      <option value="click-soft">Soft Click</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}

          {rightTab === "captions" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", backgroundColor: "#F8FAFC", padding: 10, borderRadius: 12 }}>
                <span style={{ fontSize: 12, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Type size={14} /> Show Captions
                </span>
                <input
                  type="checkbox"
                  checked={project.showCaptions}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setIncludeCaptions(checked);
                    updateProjectLive((p) => ({
                      ...p,
                      showCaptions: checked,
                    }));
                  }}
                />
              </div>

              <div style={{ fontSize: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span>Caption Font Size</span>
                  <span className="font-mono">{project.captionFontSize}px</span>
                </div>
                <input
                  type="range"
                  min={28}
                  max={56}
                  value={project.captionFontSize}
                  onChange={(e) =>
                    updateProjectLive((p) => ({
                      ...p,
                      captionFontSize: Number(e.target.value),
                    }))
                  }
                  style={{ width: "100%" }}
                />
              </div>

              <div style={{ fontSize: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span>Safe Bottom Offset</span>
                  <span className="font-mono">{project.captionBottomPx}px</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={360}
                  value={project.captionBottomPx}
                  onChange={(e) =>
                    updateProjectLive((p) => ({
                      ...p,
                      captionBottomPx: Number(e.target.value),
                    }))
                  }
                  style={{ width: "100%" }}
                />
              </div>

              {project.captions.map((c, idx) => (
                <div
                  key={c.id}
                  style={{
                    border: "1px solid #E5E7EB",
                    borderRadius: 12,
                    padding: 10,
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                  }}
                >
                  <div className="font-mono" style={{ fontSize: 10, color: "#6B7280" }}>
                    {c.startSec.toFixed(2)}s – {c.endSec.toFixed(2)}s
                  </div>
                  <input
                    value={c.text}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateProjectLive((prev) => {
                        const next = [...prev.captions];
                        next[idx] = { ...c, text: val };
                        return { ...prev, captions: next };
                      });
                    }}
                    style={{ padding: "6px 8px", borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 12 }}
                  />
                  <input
                    value={c.highlightWord || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateProjectLive((prev) => {
                        const next = [...prev.captions];
                        next[idx] = { ...c, highlightWord: val };
                        return { ...prev, captions: next };
                      });
                    }}
                    placeholder="Italic accent keyword"
                    style={{ padding: "4px 8px", borderRadius: 8, border: "1px solid #E5E7EB", fontSize: 11, color: "#4B4BFF" }}
                  />
                </div>
              ))}
            </div>
          )}

          {rightTab === "json" && (
            <pre
              className="font-mono"
              style={{
                fontSize: 11,
                backgroundColor: "#0A0A0D",
                color: "#E5E7EB",
                padding: 12,
                borderRadius: 12,
                overflowX: "auto",
                margin: 0,
              }}
            >
              {JSON.stringify(project, null, 2)}
            </pre>
          )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
