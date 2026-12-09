import React, { useMemo, useRef, useState } from "react";
import { Player, type PlayerRef } from "@remotion/player";
import {
  Captions,
  Download,
  Eye,
  Film,
  Layers,
  Palette,
  Play,
  Sparkles,
} from "lucide-react";
import { AssetsAndPromptPanel } from "./components/AssetsAndPromptPanel";
import { CaptionsPanel } from "./components/CaptionsPanel";
import { ExportModal, RevisionChatBox } from "./components/RevisionAndExportBar";
import { StoryboardPanel } from "./components/StoryboardPanel";
import { StyleReferencePanel } from "./components/StyleReferencePanel";
import { ASPECT_DIMENSIONS, SAMPLE_SCRIPT, SAMPLE_TIMELINE, STYLE_PRESETS } from "./data/presets";
import {
  extractStyleFromImageFile,
  extractStyleFromVideoFile,
  getPresetById,
  mergeStyleReferences,
} from "./lib/styleExtractor";
import {
  applyAspectRatioToTimeline,
  applyRevisionPatch,
  buildDeterministicStoryboard,
  buildGeminiStoryboard,
} from "./lib/timelineEngine";
import { ReelComposition } from "./remotion/ReelComposition";
import type {
  AspectRatioKey,
  MergeConfig,
  ProjectTimeline,
  ReelInputProps,
  RevisionEntry,
  Scene,
  StyleDNA,
  StyleReferenceItem,
  UploadedAsset,
} from "./types/reel";

type TabKey = "media" | "style" | "storyboard" | "captions";

const GEMINI_KEY_STORAGE = "reelStudioGeminiKey";

function classifyFileKind(file: File): "video" | "audio" | "image" | null {
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("audio/")) return "audio";
  if (file.type.startsWith("image/")) return "image";
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  if (["mp4", "m4v", "mov", "webm", "mkv"].includes(ext)) return "video";
  if (["mp3", "wav", "m4a", "ogg"].includes(ext)) return "audio";
  if (["jpg", "jpeg", "png", "webp"].includes(ext)) return "image";
  return null;
}

async function readAssetMetadata(
  file: File,
  kind: "video" | "audio" | "image",
  url: string
): Promise<Partial<UploadedAsset>> {
  if (kind === "video") {
    return new Promise((resolve) => {
      const v = document.createElement("video");
      v.src = url;
      v.preload = "metadata";
      v.onloadedmetadata = () =>
        resolve({
          durationSec: Number.isFinite(v.duration) ? v.duration : undefined,
          width: v.videoWidth || undefined,
          height: v.videoHeight || undefined,
        });
      v.onerror = () => resolve({});
    });
  }
  if (kind === "audio") {
    return new Promise((resolve) => {
      const a = document.createElement("audio");
      a.src = url;
      a.preload = "metadata";
      a.onloadedmetadata = () =>
        resolve({
          durationSec: Number.isFinite(a.duration) ? a.duration : undefined,
        });
      a.onerror = () => resolve({});
    });
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.src = url;
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({});
  });
}

export function App() {
  const playerRef = useRef<PlayerRef | null>(null);

  const [activeTab, setActiveTab] = useState<TabKey>("media");
  const [aspect, setAspect] = useState<AspectRatioKey>("9:16");
  const [showSafeZones, setShowSafeZones] = useState(false);

  const [assets, setAssets] = useState<UploadedAsset[]>([]);
  const [prompt, setPrompt] = useState<string>(SAMPLE_SCRIPT);
  const [enforceKineticMiddles, setEnforceKineticMiddles] = useState(true);
  const [geminiKey, setGeminiKey] = useState<string>(
    () => localStorage.getItem(GEMINI_KEY_STORAGE) || ""
  );

  const [styleDNA, setStyleDNA] = useState<StyleDNA>(() => getPresetById("obsidian"));
  const [timeline, setTimeline] = useState<ProjectTimeline>(() => structuredClone(SAMPLE_TIMELINE));
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(
    SAMPLE_TIMELINE.scenes[0]?.id ?? null
  );

  const [references, setReferences] = useState<StyleReferenceItem[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [mergeConfig, setMergeConfig] = useState<MergeConfig>({
    primaryId: null,
    picks: { palette: null, typography: null, framing: null, pacing: null, motion: null },
    locks: { palette: false, typography: false, framing: false, pacing: false, motion: false },
  });

  const [isPlanning, setIsPlanning] = useState(false);
  const [plannerStatus, setPlannerStatus] = useState<string | null>(null);

  const [undoStack, setUndoStack] = useState<{ styleDNA: StyleDNA; timeline: ProjectTimeline }[]>([]);
  const [revisionHistory, setRevisionHistory] = useState<RevisionEntry[]>([]);
  const [isRevising, setIsRevising] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const saveGeminiKey = (key: string) => {
    setGeminiKey(key);
    if (key) localStorage.setItem(GEMINI_KEY_STORAGE, key);
    else localStorage.removeItem(GEMINI_KEY_STORAGE);
  };

  const pushUndo = (dna: StyleDNA, tl: ProjectTimeline) => {
    setUndoStack((prev) => [{ styleDNA: structuredClone(dna), timeline: structuredClone(tl) }, ...prev.slice(0, 14)]);
  };

  const handleAddFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    const added: UploadedAsset[] = [];
    for (const file of incoming) {
      const kind = classifyFileKind(file);
      if (!kind) continue;
      const url = URL.createObjectURL(file);
      const meta = await readAssetMetadata(file, kind, url);
      added.push({
        id: `asset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        kind,
        size: file.size,
        url,
        file,
        ...meta,
      });
    }
    if (added.length === 0) return;

    const nextAssets = [...assets, ...added];
    setAssets(nextAssets);

    // If a raw video was just added for the first time, auto-generate a kinetic storyboard with it
    const firstVideo = nextAssets.find((a) => a.kind === "video");
    const firstAudio = nextAssets.find((a) => a.kind === "audio");
    const firstImage = nextAssets.find((a) => a.kind === "image");

    if (added.some((a) => a.kind === "video") && firstVideo) {
      const { timeline: built } = buildDeterministicStoryboard({
        prompt,
        rawDurationSec: firstVideo.durationSec,
        hasRawVideo: true,
        hasImage: Boolean(firstImage),
        firstImageUrl: firstImage?.url,
        enforceKineticMiddles,
        styleDNA,
        editRhythm: timeline.editRhythm ?? null,
        aspect,
      });
      if (firstAudio) built.audioFile = firstAudio.name;
      built.videoFile = firstVideo.name;
      setTimeline(built);
      setSelectedSceneId(built.scenes[0]?.id ?? null);
      setPlannerStatus(
        `Loaded raw video (${firstVideo.durationSec?.toFixed(1) ?? "?"}s) → Hook clip + Kinetic middles + Outro clip.`
      );
    } else if (added.some((a) => a.kind === "audio") && firstAudio) {
      setTimeline((prev) => ({ ...prev, audioFile: firstAudio.name }));
    }
  };

  const handleRemoveAsset = (id: string) => {
    const target = assets.find((a) => a.id === id);
    if (target) URL.revokeObjectURL(target.url);
    const next = assets.filter((a) => a.id !== id);
    setAssets(next);
    if (!next.some((a) => a.kind === "audio")) {
      setTimeline((prev) => {
        const copy = structuredClone(prev);
        delete copy.audioFile;
        return copy;
      });
    }
  };

  const applyMergedReferences = (nextRefs: StyleReferenceItem[], nextMerge: MergeConfig) => {
    if (nextRefs.length === 0) return;
    const { dna, editRhythm } = mergeStyleReferences(nextRefs, styleDNA, nextMerge);
    pushUndo(styleDNA, timeline);
    setStyleDNA(dna);
    setTimeline((prev) => ({
      ...prev,
      styleDNAId: dna.name,
      editRhythm: editRhythm ?? prev.editRhythm,
    }));
  };

  const handleAddReferenceFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).slice(0, Math.max(0, 3 - references.length));
    if (files.length === 0) return;
    setIsExtracting(true);
    try {
      const extracted: StyleReferenceItem[] = [];
      for (const file of files) {
        const kind = classifyFileKind(file);
        if (kind === "video") {
          extracted.push(await extractStyleFromVideoFile(file, geminiKey));
        } else if (kind === "image") {
          extracted.push(await extractStyleFromImageFile(file, geminiKey));
        }
      }
      if (extracted.length > 0) {
        const nextRefs = [...references, ...extracted].slice(0, 3);
        const nextMerge: MergeConfig = {
          ...mergeConfig,
          primaryId: mergeConfig.primaryId ?? nextRefs[0].id,
        };
        setReferences(nextRefs);
        setMergeConfig(nextMerge);
        applyMergedReferences(nextRefs, nextMerge);
      }
    } finally {
      setIsExtracting(false);
    }
  };

  const handleAddReferenceUrl = (url: string) => {
    const base = getPresetById("obsidian");
    base.source = {
      kind: "reference_url",
      referenceUrl: url,
      extractedAt: new Date().toISOString(),
      notes: "Reference URL stored as provenance note (ToS-safe; upload MP4 for pixel/rhythm extraction).",
    };
    const item: StyleReferenceItem = {
      id: `ref-url-${Date.now()}`,
      name: url.replace(/^https?:\/\//, "").slice(0, 36),
      kind: "url",
      sourceUrl: url,
      contactSheet: [],
      dna: base,
      summary: "Reference URL stored (upload MP4/MOV for full pixel + cut-rhythm extraction).",
      method: "preset",
      editRhythm: null,
    };
    const nextRefs = [...references, item].slice(0, 3);
    const nextMerge: MergeConfig = {
      ...mergeConfig,
      primaryId: mergeConfig.primaryId ?? nextRefs[0].id,
    };
    setReferences(nextRefs);
    setMergeConfig(nextMerge);
  };

  const handleRemoveReference = (id: string) => {
    const target = references.find((r) => r.id === id);
    if (target?.url) URL.revokeObjectURL(target.url);
    const nextRefs = references.filter((r) => r.id !== id);
    setReferences(nextRefs);
    const nextPrimary =
      mergeConfig.primaryId === id ? nextRefs[0]?.id ?? null : mergeConfig.primaryId;
    const nextMerge = { ...mergeConfig, primaryId: nextPrimary };
    setMergeConfig(nextMerge);
    if (nextRefs.length > 0) applyMergedReferences(nextRefs, nextMerge);
  };

  const handleGenerateStoryboard = async () => {
    const firstVideo = assets.find((a) => a.kind === "video");
    const firstAudio = assets.find((a) => a.kind === "audio");
    const firstImage = assets.find((a) => a.kind === "image");

    setIsPlanning(true);
    setPlannerStatus(null);
    pushUndo(styleDNA, timeline);

    try {
      let resultTimeline: ProjectTimeline | null = null;
      let usedGemini = false;

      if (geminiKey.trim().length >= 20) {
        const aiRes = await buildGeminiStoryboard({
          apiKey: geminiKey.trim(),
          prompt,
          rawDurationSec: firstVideo?.durationSec ?? 18,
          hasRawVideo: Boolean(firstVideo),
          enforceKineticMiddles,
          styleDNA,
          editRhythm: timeline.editRhythm ?? null,
          aspect,
        });
        if (aiRes) {
          resultTimeline = aiRes.timeline;
          usedGemini = true;
        }
      }

      if (!resultTimeline) {
        const det = buildDeterministicStoryboard({
          prompt,
          rawDurationSec: firstVideo?.durationSec,
          hasRawVideo: Boolean(firstVideo),
          hasImage: Boolean(firstImage),
          firstImageUrl: firstImage?.url,
          enforceKineticMiddles,
          styleDNA,
          editRhythm: timeline.editRhythm ?? null,
          aspect,
        });
        resultTimeline = det.timeline;
      }

      if (firstAudio) resultTimeline.audioFile = firstAudio.name;
      if (firstVideo) resultTimeline.videoFile = firstVideo.name;

      setTimeline(resultTimeline);
      setSelectedSceneId(resultTimeline.scenes[0]?.id ?? null);
      setPlannerStatus(
        `${usedGemini ? "Planned by Gemini AI" : "Built with deterministic beat planner"} · ${
          resultTimeline.scenes.length
        } beats · ${resultTimeline.captions.length} caption cues.`
      );
      setActiveTab("storyboard");
    } finally {
      setIsPlanning(false);
    }
  };

  const handleAspectChange = (nextAspect: AspectRatioKey) => {
    setAspect(nextAspect);
    setTimeline((prev) => applyAspectRatioToTimeline(prev, nextAspect));
  };

  const handleApplyRevision = async (instruction: string) => {
    setIsRevising(true);
    pushUndo(styleDNA, timeline);
    try {
      const res = await applyRevisionPatch({
        instruction,
        styleDNA,
        timeline,
        geminiKey,
      });
      setStyleDNA(res.styleDNA);
      setTimeline(res.timeline);
      setRevisionHistory((prev) => [
        {
          id: `rev-${Date.now()}`,
          prompt: instruction,
          summary: res.summary,
          timestamp: new Date().toLocaleTimeString(),
          source: res.source,
        },
        ...prev,
      ]);
    } finally {
      setIsRevising(false);
    }
  };

  const handleUndo = () => {
    const [top, ...rest] = undoStack;
    if (!top) return;
    setStyleDNA(top.styleDNA);
    setTimeline(top.timeline);
    setUndoStack(rest);
  };

  const handleLoadSample = () => {
    pushUndo(styleDNA, timeline);
    setPrompt(SAMPLE_SCRIPT);
    setStyleDNA(getPresetById("obsidian"));
    const sample = applyAspectRatioToTimeline(structuredClone(SAMPLE_TIMELINE), aspect);
    setTimeline(sample);
    setSelectedSceneId(sample.scenes[0]?.id ?? null);
    setPlannerStatus("Loaded GithubListingsReel sample (6 beats, 237 free launch sites).");
  };

  const firstRawVideo = assets.find((a) => a.kind === "video");
  const firstVoiceover = assets.find((a) => a.kind === "audio");

  const playerInputProps: ReelInputProps = useMemo(() => {
    const imagesByKey: Record<string, string> = {};
    assets
      .filter((a) => a.kind === "image")
      .forEach((a) => {
        imagesByKey[a.name] = a.url;
      });
    return {
      styleDNA,
      timeline,
      mediaUrls: {
        rawVideoUrl: firstRawVideo?.url,
        voiceoverUrl: firstVoiceover?.url,
        imagesByKey,
        showSafeZones,
      },
    };
  }, [styleDNA, timeline, assets, firstRawVideo?.url, firstVoiceover?.url, showSafeZones]);

  const totalFrames = Math.max(
    30,
    timeline.durationFrames ?? Math.max(...timeline.scenes.map((s) => s.endFrame), 180)
  );
  const dim = ASPECT_DIMENSIONS[aspect];

  const seekToFrame = (frame: number) => {
    playerRef.current?.seekTo(frame);
  };

  const handleSelectScene = (scene: Scene) => {
    setSelectedSceneId(scene.id);
    seekToFrame(scene.startFrame);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#09090E] text-[#F5F5F7]">
      {/* Top Studio Header */}
      <header className="sticky top-0 z-30 border-b border-[#222230] bg-[#0B0B11]/90 backdrop-blur-md px-4 lg:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#7C5CFF] to-[#00D1FF] flex items-center justify-center shadow-lg shadow-[#7C5CFF]/25">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-tight text-white">ReelDNA Studio</h1>
              <span className="text-[10px] font-mono-code px-1.5 py-0.5 rounded bg-[#181824] border border-[#2A2A3B] text-[#00D1FF]">
                StyleDNA + ProjectTimeline
              </span>
            </div>
            <p className="text-[11px] text-[#8E8E9E] hidden sm:block">
              Raw video + elements + 1–3 style references → beat-synced reel. Zero timeline editing.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Aspect Ratio Switcher */}
          <div className="inline-flex rounded-xl border border-[#262635] bg-[#12121A] p-0.5">
            {(["9:16", "4:5", "16:9"] as AspectRatioKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleAspectChange(key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                  aspect === key
                    ? "bg-[#7C5CFF] text-white"
                    : "text-[#9A9AA8] hover:text-white"
                }`}
              >
                {key}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowSafeZones((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              showSafeZones
                ? "border-[#00D1FF] bg-[#00D1FF]/15 text-[#00D1FF]"
                : "border-[#262635] bg-[#12121A] text-[#C8C8D8] hover:border-[#3E3E52]"
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Safe Zones
          </button>

          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7C5CFF] to-[#00B4D8] px-4 py-1.5 text-xs font-bold text-white shadow-lg shadow-[#7C5CFF]/20 hover:brightness-110 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export MP4
          </button>
        </div>
      </header>

      {/* Main Two-Pane Studio */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Workbench */}
        <section className="lg:col-span-6 xl:col-span-6 space-y-4">
          <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-[#262633] bg-[#12121A] p-1">
            {(
              [
                { id: "media", label: "Media & Prompt", icon: <Film className="w-3.5 h-3.5" /> },
                { id: "style", label: "Style DNA", icon: <Palette className="w-3.5 h-3.5" /> },
                { id: "storyboard", label: `Beats (${timeline.scenes.length})`, icon: <Layers className="w-3.5 h-3.5" /> },
                { id: "captions", label: "Captions", icon: <Captions className="w-3.5 h-3.5" /> },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 px-2 text-xs font-semibold transition cursor-pointer ${
                  activeTab === t.id
                    ? "bg-[#7C5CFF] text-white shadow"
                    : "text-[#9A9AA8] hover:text-white hover:bg-[#1A1A25]"
                }`}
              >
                {t.icon}
                <span className="truncate">{t.label}</span>
              </button>
            ))}
          </div>

          {activeTab === "media" && (
            <AssetsAndPromptPanel
              assets={assets}
              onAddFiles={handleAddFiles}
              onRemoveAsset={handleRemoveAsset}
              prompt={prompt}
              onPromptChange={setPrompt}
              enforceKineticMiddles={enforceKineticMiddles}
              onToggleEnforceKinetic={setEnforceKineticMiddles}
              geminiKey={geminiKey}
              onSaveGeminiKey={saveGeminiKey}
              onGenerateStoryboard={handleGenerateStoryboard}
              isPlanning={isPlanning}
              plannerStatus={plannerStatus}
              onLoadSample={handleLoadSample}
            />
          )}

          {activeTab === "style" && (
            <StyleReferencePanel
              references={references}
              onAddReferenceFiles={handleAddReferenceFiles}
              onAddReferenceUrl={handleAddReferenceUrl}
              onRemoveReference={handleRemoveReference}
              isExtracting={isExtracting}
              mergeConfig={mergeConfig}
              onUpdateMergeConfig={(next) => {
                setMergeConfig(next);
                applyMergedReferences(references, next);
              }}
              styleDNA={styleDNA}
              onUpdateStyleDNA={(next) => {
                setStyleDNA(next);
                setTimeline((prev) => ({ ...prev, styleDNAId: next.name }));
              }}
              onApplyPreset={(presetId) => {
                pushUndo(styleDNA, timeline);
                const dna = getPresetById(presetId);
                setStyleDNA(dna);
                setTimeline((prev) => ({ ...prev, styleDNAId: dna.name }));
              }}
            />
          )}

          {activeTab === "storyboard" && (
            <StoryboardPanel
              timeline={timeline}
              selectedSceneId={selectedSceneId}
              onSelectScene={handleSelectScene}
              onUpdateTimeline={setTimeline}
              assets={assets}
            />
          )}

          {activeTab === "captions" && (
            <CaptionsPanel
              timeline={timeline}
              styleDNA={styleDNA}
              onUpdateTimeline={setTimeline}
              onSeekFrame={seekToFrame}
            />
          )}
        </section>

        {/* Right Live Preview Stage + Revision Chat */}
        <section className="lg:col-span-6 xl:col-span-6 lg:sticky lg:top-[76px] space-y-4">
          <div className="rounded-2xl border border-[#262635] bg-[#111118] p-4 flex flex-col items-center">
            <div className="w-full flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Play className="w-3.5 h-3.5 text-[#22C55E]" />
                <span className="text-xs font-semibold text-[#F5F5F7]">
                  Live Remotion Preview
                </span>
                <span className="text-[11px] font-mono-code text-[#8E8E9E]">
                  {dim.width}×{dim.height} · {(totalFrames / (timeline.fps || 30)).toFixed(1)}s
                </span>
              </div>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#191924] border border-[#2A2A3B] text-[#C8C8D8]">
                {styleDNA.name}
              </span>
            </div>

            <div
              className="w-full flex justify-center items-center rounded-xl bg-[#07070B] border border-[#22222F] p-3 overflow-hidden"
              style={{ minHeight: aspect === "16:9" ? 280 : 480 }}
            >
              <div
                className="relative rounded-xl overflow-hidden shadow-2xl border border-white/10"
                style={{
                  width: aspect === "9:16" ? 280 : aspect === "4:5" ? 340 : "100%",
                  maxWidth: aspect === "16:9" ? 580 : undefined,
                  aspectRatio: `${dim.width} / ${dim.height}`,
                }}
              >
                <Player
                  ref={playerRef}
                  component={ReelComposition as unknown as React.ComponentType<Record<string, unknown>>}
                  inputProps={playerInputProps as unknown as Record<string, unknown>}
                  durationInFrames={totalFrames}
                  compositionWidth={dim.width}
                  compositionHeight={dim.height}
                  fps={timeline.fps || 30}
                  style={{ width: "100%", height: "100%" }}
                  controls
                  loop
                  acknowledgeRemotionLicense
                />
              </div>
            </div>

            {/* Beat Jump Strip */}
            <div className="w-full flex items-center gap-1.5 overflow-x-auto pt-3 pb-1">
              {timeline.scenes.map((s, i) => {
                const active = selectedSceneId === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      handleSelectScene(s);
                      setActiveTab("storyboard");
                    }}
                    className={`shrink-0 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition cursor-pointer ${
                      active
                        ? "border-[#7C5CFF] bg-[#7C5CFF]/20 text-white"
                        : "border-[#252534] bg-[#171720] text-[#9A9AA8] hover:text-white"
                    }`}
                  >
                    #{i + 1} {s.beat} ({((s.endFrame - s.startFrame) / (timeline.fps || 30)).toFixed(1)}s)
                  </button>
                );
              })}
            </div>
          </div>

          <RevisionChatBox
            history={revisionHistory}
            onApplyRevision={handleApplyRevision}
            onUndo={handleUndo}
            canUndo={undoStack.length > 0}
            isApplying={isRevising}
          />
        </section>
      </main>

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        styleDNA={styleDNA}
        timeline={timeline}
        rawVideoUrl={firstRawVideo?.url}
      />
    </div>
  );
}

export default App;
