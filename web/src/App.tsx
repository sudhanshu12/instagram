import React, { useEffect, useMemo, useRef, useState } from "react";
import { Player, type PlayerRef } from "@remotion/player";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Download,
  Eye,
  Film,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  Music,
  Play,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from "lucide-react";
import { CaptionsPanel } from "./components/CaptionsPanel";
import { ExportModal, RevisionChatBox } from "./components/RevisionAndExportBar";
import { StoryboardPanel } from "./components/StoryboardPanel";
import { ASPECT_DIMENSIONS, SAMPLE_SCRIPT, SAMPLE_TIMELINE, STYLE_PRESETS } from "./data/presets";
import {
  extractStyleFromImageFile,
  extractStyleFromVideoFile,
  getPresetById,
} from "./lib/styleExtractor";
import {
  applyAspectRatioToTimeline,
  applyRevisionPatch,
  buildDeterministicStoryboard,
  buildGeminiStoryboard,
} from "./lib/timelineEngine";
import { transcribeLocallyWithWhisper, transcribeMediaWithGemini, warmUpWhisper } from "./lib/audioTranscriber";
import { ReelComposition } from "./remotion/ReelComposition";
import type {
  AspectRatioKey,
  ProjectTimeline,
  ReelInputProps,
  RevisionEntry,
  Scene,
  StyleDNA,
  StyleReferenceItem,
  UploadedAsset,
} from "./types/reel";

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

function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function readAssetMetadata(
  kind: "video" | "audio" | "image",
  url: string
): Promise<Partial<UploadedAsset>> {
  if (kind === "video") {
    return new Promise((resolve) => {
      const v = document.createElement("video");
      v.src = url;
      v.preload = "metadata";
      const timer = window.setTimeout(() => resolve({}), 5000);
      v.onloadedmetadata = () => {
        window.clearTimeout(timer);
        resolve({
          durationSec: Number.isFinite(v.duration) ? v.duration : undefined,
          width: v.videoWidth || undefined,
          height: v.videoHeight || undefined,
        });
      };
      v.onerror = () => {
        window.clearTimeout(timer);
        resolve({});
      };
    });
  }
  if (kind === "audio") {
    return new Promise((resolve) => {
      const a = document.createElement("audio");
      a.src = url;
      a.preload = "metadata";
      const timer = window.setTimeout(() => resolve({}), 5000);
      a.onloadedmetadata = () => {
        window.clearTimeout(timer);
        resolve({ durationSec: Number.isFinite(a.duration) ? a.duration : undefined });
      };
      a.onerror = () => {
        window.clearTimeout(timer);
        resolve({});
      };
    });
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.src = url;
    const timer = window.setTimeout(() => resolve({}), 5000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve({});
    };
  });
}

export function App() {
  const playerRef = useRef<PlayerRef | null>(null);
  const rawInputRef = useRef<HTMLInputElement | null>(null);
  const refInputRef = useRef<HTMLInputElement | null>(null);

  const [aspect, setAspect] = useState<AspectRatioKey>("9:16");
  const [showSafeZones, setShowSafeZones] = useState(false);

  // 1. Raw footage (+ optional voiceover/image)
  const [assets, setAssets] = useState<UploadedAsset[]>([]);
  const [rawDragOver, setRawDragOver] = useState(false);

  // 2. Style reference
  const [reference, setReference] = useState<StyleReferenceItem | null>(null);
  const [refDragOver, setRefDragOver] = useState(false);
  const [isExtractingStyle, setIsExtractingStyle] = useState(false);
  const [styleError, setStyleError] = useState<string | null>(null);

  // 3. Prompt (+ optional BYOK Gemini key)
  const [prompt, setPrompt] = useState<string>("");
  const [geminiKey, setGeminiKey] = useState<string>(
    () => localStorage.getItem(GEMINI_KEY_STORAGE) || ""
  );
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [keyDraft, setKeyDraft] = useState(() => localStorage.getItem(GEMINI_KEY_STORAGE) || "");

  // Generated Remotion state
  const [styleDNA, setStyleDNA] = useState<StyleDNA>(() => getPresetById("obsidian"));
  const [timeline, setTimeline] = useState<ProjectTimeline>(() => structuredClone(SAMPLE_TIMELINE));
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(
    SAMPLE_TIMELINE.scenes[0]?.id ?? null
  );
  const [hasCreatedOnce, setHasCreatedOnce] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isPlayerPlaying, setIsPlayerPlaying] = useState(false);
  const [buildStatus, setBuildStatus] = useState<string | null>(null);

  // Optional fine-tuning drawer (hidden by default to keep UI super simple)
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [advancedTab, setAdvancedTab] = useState<"beats" | "captions">("beats");

  // Revision chat + Export modal
  const [undoStack, setUndoStack] = useState<{ styleDNA: StyleDNA; timeline: ProjectTimeline }[]>([]);
  const [revisionHistory, setRevisionHistory] = useState<RevisionEntry[]>([]);
  const [isRevising, setIsRevising] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const pushUndo = (dna: StyleDNA, tl: ProjectTimeline) => {
    setUndoStack((prev) => [
      { styleDNA: structuredClone(dna), timeline: structuredClone(tl) },
      ...prev.slice(0, 12),
    ]);
  };

  const saveGeminiKey = (k: string) => {
    const clean = k.trim();
    setGeminiKey(clean);
    setKeyDraft(clean);
    if (clean) localStorage.setItem(GEMINI_KEY_STORAGE, clean);
    else localStorage.removeItem(GEMINI_KEY_STORAGE);
  };

  const handleAddRawFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    const added: UploadedAsset[] = [];
    for (const file of incoming) {
      const kind = classifyFileKind(file);
      if (!kind) continue;
      const url = URL.createObjectURL(file);
      const meta = await readAssetMetadata(kind, url);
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
    if (added.length) {
      setAssets((prev) => [...prev, ...added]);
      if (added.some((a) => a.kind === "video" || a.kind === "audio") && !geminiKey) {
        warmUpWhisper();
      }
    }
  };

  const handleRemoveAsset = (id: string) => {
    const target = assets.find((a) => a.id === id);
    if (target) URL.revokeObjectURL(target.url);
    setAssets((prev) => prev.filter((a) => a.id !== id));
  };

  const handleUploadReference = async (file: File) => {
    const kind = classifyFileKind(file);
    if (kind !== "video" && kind !== "image") {
      setStyleError(`Unsupported reference file: ${file.name}`);
      return;
    }
    setIsExtractingStyle(true);
    setStyleError(null);
    try {
      if (reference?.url) URL.revokeObjectURL(reference.url);
      const extracted =
        kind === "video"
          ? await extractStyleFromVideoFile(file, geminiKey)
          : await extractStyleFromImageFile(file, geminiKey);
      setReference(extracted);
      setStyleDNA(extracted.dna);
      setTimeline((prev) => ({
        ...prev,
        styleDNAId: extracted.dna.name,
        editRhythm: extracted.editRhythm ?? prev.editRhythm,
      }));
    } catch (e: any) {
      setStyleError(e?.message || "Could not analyze reference media. Using current style.");
    } finally {
      setIsExtractingStyle(false);
    }
  };

  const handleClearReference = () => {
    if (reference?.url) URL.revokeObjectURL(reference.url);
    setReference(null);
    const fallback = getPresetById("obsidian");
    setStyleDNA(fallback);
    setTimeline((prev) => {
      const copy = structuredClone(prev);
      copy.styleDNAId = fallback.name;
      delete copy.editRhythm;
      return copy;
    });
  };

  const handleCreateReel = async () => {
    const firstVideo = assets.find((a) => a.kind === "video");
    const firstAudio = assets.find((a) => a.kind === "audio");
    const firstImage = assets.find((a) => a.kind === "image");
    const effectivePrompt =
      prompt.trim() ||
      (firstVideo
        ? "Watch how this works. Here is the main takeaway. Follow for more."
        : SAMPLE_SCRIPT);

    setIsCreating(true);
    setBuildStatus(null);
    pushUndo(styleDNA, timeline);

    try {
      let nextTimeline: ProjectTimeline | null = null;
      let plannerUsed = "deterministic";
      let transcribedCaptions = null;
      let transcriptText: string | null = null;

      const useKineticMiddles = /\b(captions?\s+only|only\s+captions|kinetic\s+captions)\b/i.test(
        effectivePrompt
      );
      const audioSourceUrl = firstAudio?.url || firstVideo?.url;

      if (geminiKey.trim().length >= 20 && audioSourceUrl) {
        setBuildStatus("Transcribing speech from your footage (Gemini)…");
        const tr = await transcribeMediaWithGemini({
          mediaUrl: audioSourceUrl,
          apiKey: geminiKey.trim(),
          maxSec: Math.min(27, firstVideo?.durationSec ?? 27),
          fps: 30,
        });
        if (tr) {
          transcribedCaptions = tr.captions;
          transcriptText = tr.transcript;
        }
      }

      if (!transcribedCaptions && audioSourceUrl) {
        const localTr = await transcribeLocallyWithWhisper({
          mediaUrl: audioSourceUrl,
          maxSec: Math.min(27, firstVideo?.durationSec ?? 27),
          fps: 30,
          onStatus: (msg) => setBuildStatus(msg),
        });
        if (localTr) {
          transcribedCaptions = localTr.captions;
          transcriptText = localTr.transcript;
        }
      }

      if (geminiKey.trim().length >= 20) {
        setBuildStatus("Planning storyboard & styling with Gemini AI…");
        const aiRes = await buildGeminiStoryboard({
          apiKey: geminiKey.trim(),
          prompt: effectivePrompt,
          rawDurationSec: firstVideo?.durationSec ?? 18,
          hasRawVideo: Boolean(firstVideo),
          enforceKineticMiddles: useKineticMiddles,
          styleDNA,
          editRhythm: reference?.editRhythm ?? null,
          aspect,
          transcribedCaptions,
          transcriptText,
        });
        if (aiRes) {
          nextTimeline = aiRes.timeline;
          plannerUsed = "Gemini AI";
        }
      }

      if (!nextTimeline) {
        const built = buildDeterministicStoryboard({
          prompt: effectivePrompt,
          rawDurationSec: firstVideo?.durationSec,
          hasRawVideo: Boolean(firstVideo),
          hasImage: Boolean(firstImage),
          firstImageUrl: firstImage?.url,
          enforceKineticMiddles: useKineticMiddles,
          styleDNA,
          editRhythm: reference?.editRhythm ?? null,
          aspect,
          transcribedCaptions,
          transcriptText,
        });
        nextTimeline = built.timeline;
      }

      if (firstAudio) nextTimeline.audioFile = firstAudio.name;
      if (firstVideo) nextTimeline.videoFile = firstVideo.name;

      setTimeline(nextTimeline);
      setSelectedSceneId(nextTimeline.scenes[0]?.id ?? null);
      setHasCreatedOnce(true);

      const styleMsg = reference
        ? `Matched style from "${reference.name}" (${
            reference.editRhythm ? `${reference.editRhythm.cutCount} cuts` : "palette + typography"
          })`
        : `Preset "${styleDNA.name}"`;

      const capSrcMsg = transcribedCaptions ? "real speech captions" : "prompt captions";
      setBuildStatus(
        `Reel ready (${plannerUsed}) · ${styleMsg} · ${nextTimeline.scenes.length} beats · ${
          nextTimeline.captions.length
        } word cues (${capSrcMsg}).`
      );

      setTimeout(() => {
        playerRef.current?.seekTo(0);
        playerRef.current?.play();
      }, 60);
    } catch (e: any) {
      setBuildStatus(`Error creating reel: ${e?.message || "unknown error"}`);
    } finally {
      setIsCreating(false);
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

  const firstRawVideo = assets.find((a) => a.kind === "video");
  const firstVoiceover = assets.find((a) => a.kind === "audio");
  const hasMedia = assets.some((a) => a.kind === "video" || a.kind === "image");

  useEffect(() => {
    const player = playerRef.current;
    if (!player || !hasCreatedOnce) return;
    const onPlay = () => setIsPlayerPlaying(true);
    const onPause = () => setIsPlayerPlaying(false);
    const onEnded = () => setIsPlayerPlaying(false);
    player.addEventListener("play", onPlay);
    player.addEventListener("pause", onPause);
    player.addEventListener("ended", onEnded);
    return () => {
      player.removeEventListener("play", onPlay);
      player.removeEventListener("pause", onPause);
      player.removeEventListener("ended", onEnded);
    };
  }, [hasCreatedOnce]);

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
        isPlaying: isPlayerPlaying,
      },
    };
  }, [styleDNA, timeline, assets, firstRawVideo?.url, firstVoiceover?.url, showSafeZones, isPlayerPlaying]);

  const totalFrames = Math.max(
    30,
    timeline.durationFrames ?? Math.max(...timeline.scenes.map((s) => s.endFrame), 180)
  );
  const dim = ASPECT_DIMENSIONS[aspect];

  const handleSelectScene = (scene: Scene) => {
    setSelectedSceneId(scene.id);
    playerRef.current?.seekTo(scene.startFrame);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#09090E] text-[#F5F5F7]">
      {/* Simple Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#222230] bg-[#0B0B11]/90 backdrop-blur-md px-4 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#7C5CFF] to-[#00D1FF] flex items-center justify-center shadow-lg shadow-[#7C5CFF]/25">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white">ReelDNA Studio</h1>
            <p className="text-[11px] text-[#8E8E9E]">
              Upload raw footage + style reference + prompt → Remotion builds your reel.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#262635] bg-[#12121A] p-0.5">
            {(["9:16", "4:5", "16:9"] as AspectRatioKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleAspectChange(key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                  aspect === key ? "bg-[#7C5CFF] text-white" : "text-[#9A9AA8] hover:text-white"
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
            disabled={!hasCreatedOnce}
            onClick={() => setExportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7C5CFF] to-[#00B4D8] px-4 py-1.5 text-xs font-bold text-white shadow-lg shadow-[#7C5CFF]/20 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export MP4
          </button>
        </div>
      </header>

      {/* Main 2-Column Simple Flow */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* LEFT: 3 Simple Inputs + 1 Button */}
        <section className="lg:col-span-6 space-y-4">
          {/* 1. Raw Footage */}
          <div className="rounded-2xl border border-[#252533] bg-[#13131A] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-white">1. Upload Raw Footage</h2>
                <p className="text-xs text-[#8E8E9E]">
                  Your talking-head or screen video (optional voiceover or photo too).
                </p>
              </div>
              {assets.length > 0 && (
                <span className="text-[11px] font-mono-code text-[#22C55E]">
                  {assets.length} file{assets.length > 1 ? "s" : ""} ready
                </span>
              )}
            </div>

            <div
              onClick={() => rawInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setRawDragOver(true);
              }}
              onDragLeave={() => setRawDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setRawDragOver(false);
                if (e.dataTransfer.files.length) handleAddRawFiles(e.dataTransfer.files);
              }}
              className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition ${
                rawDragOver
                  ? "border-[#7C5CFF] bg-[#7C5CFF]/10"
                  : "border-[#2A2A38] bg-[#0D0D13] hover:border-[#4A4A62]"
              }`}
            >
              <Upload className="w-5 h-5 mx-auto text-[#7C5CFF] mb-1.5" />
              <div className="text-xs font-medium text-[#E4E4EE]">
                Drop raw video (.mp4 / .mov / .m4v) here or click to choose
              </div>
              <input
                ref={rawInputRef}
                type="file"
                accept="video/*,audio/*,image/*,.m4v,.mov,.mp4"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) handleAddRawFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </div>

            {assets.length > 0 && (
              <div className="space-y-2">
                {assets.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center gap-3 rounded-xl border border-[#242432] bg-[#191922] p-2.5"
                  >
                    {a.kind === "video" ? (
                      <video
                        src={a.url}
                        muted
                        playsInline
                        className="w-10 h-12 rounded object-cover bg-black shrink-0"
                      />
                    ) : a.kind === "image" ? (
                      <img
                        src={a.url}
                        alt={a.name}
                        className="w-10 h-12 rounded object-cover bg-black shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-12 rounded bg-[#0E0E14] flex items-center justify-center shrink-0">
                        <Music className="w-4 h-4 text-[#00D1FF]" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {a.kind === "video" && <Film className="w-3.5 h-3.5 text-[#7C5CFF] shrink-0" />}
                        {a.kind === "image" && (
                          <ImageIcon className="w-3.5 h-3.5 text-[#FFD166] shrink-0" />
                        )}
                        <span className="text-xs font-medium text-white truncate">{a.name}</span>
                      </div>
                      <div className="text-[11px] text-[#8E8E9E]">
                        {a.kind} · {fmtSize(a.size)}
                        {a.durationSec ? ` · ${a.durationSec.toFixed(1)}s` : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAsset(a.id)}
                      className="p-1.5 rounded-lg text-[#8E8E9E] hover:text-[#EF4444] cursor-pointer"
                      title="Remove"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2. Style Reference */}
          <div className="rounded-2xl border border-[#252533] bg-[#13131A] p-4 space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-white">2. Upload Style Reference</h2>
              <p className="text-xs text-[#8E8E9E]">
                Upload a reel whose look, colors, captions & cut rhythm you want to match.
              </p>
            </div>

            {!reference ? (
              <div
                onClick={() => refInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setRefDragOver(true);
                }}
                onDragLeave={() => setRefDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setRefDragOver(false);
                  if (e.dataTransfer.files[0]) handleUploadReference(e.dataTransfer.files[0]);
                }}
                className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition ${
                  refDragOver
                    ? "border-[#00D1FF] bg-[#00D1FF]/10"
                    : "border-[#2A2A38] bg-[#0D0D13] hover:border-[#00D1FF]"
                }`}
              >
                {isExtractingStyle ? (
                  <Loader2 className="w-5 h-5 mx-auto text-[#00D1FF] animate-spin mb-1.5" />
                ) : (
                  <Upload className="w-5 h-5 mx-auto text-[#00D1FF] mb-1.5" />
                )}
                <div className="text-xs font-medium text-[#E4E4EE]">
                  {isExtractingStyle
                    ? "Analyzing reference style & cut rhythm…"
                    : "Drop reference video (.mp4 / .mov) here or click to choose"}
                </div>
                <input
                  ref={refInputRef}
                  type="file"
                  accept="video/*,image/*,.m4v,.mov,.mp4"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleUploadReference(e.target.files[0]);
                    e.target.value = "";
                  }}
                />
              </div>
            ) : (
              <div className="rounded-xl border border-[#7C5CFF]/60 bg-[#0F0F16] p-3 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-white truncate max-w-[200px]">
                        {reference.name}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#1C1C29] text-[#00D1FF] border border-[#2C2C3E]">
                        {reference.method === "gemini" ? "AI Vision StyleDNA" : "Style Matched"}
                      </span>
                      {reference.editRhythm && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#1C1C29] text-[#FFD166] border border-[#2C2C3E]">
                          {reference.editRhythm.cutCount} cuts · {reference.editRhythm.avgShotSeconds}s
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#9A9AA8] mt-1">{reference.summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearReference}
                    className="p-1 rounded-lg text-[#8E8E9E] hover:text-[#EF4444] cursor-pointer"
                    title="Remove reference"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {reference.contactSheet.length > 0 && (
                  <div className="grid grid-cols-6 gap-1">
                    {reference.contactSheet.map((thumb, idx) => (
                      <img
                        key={idx}
                        src={thumb}
                        alt={`Ref frame ${idx + 1}`}
                        className="w-full h-11 object-cover rounded border border-white/10"
                      />
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  {[
                    reference.dna.palette.background,
                    reference.dna.palette.text,
                    reference.dna.palette.accent,
                    reference.dna.palette.highlight,
                  ].map((hex, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 rounded bg-[#181822] px-1.5 py-0.5 border border-[#282838] text-[10px] font-mono-code text-[#C4C4D4]"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-sm border border-white/20"
                        style={{ background: hex }}
                      />
                      {hex}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {styleError && (
              <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#FCA5A5]">
                {styleError}
              </div>
            )}

            {/* Quick preset fallback strip when no reference uploaded */}
            {!reference && (
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                <span className="text-[11px] text-[#7A7A8C] mr-1">Or quick preset:</span>
                {STYLE_PRESETS.map((p) => {
                  const active = styleDNA.name === p.dna.name;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        const dna = getPresetById(p.id);
                        setStyleDNA(dna);
                        setTimeline((prev) => ({ ...prev, styleDNAId: dna.name }));
                      }}
                      className={`text-[11px] px-2.5 py-1 rounded-full border transition cursor-pointer ${
                        active
                          ? "border-[#7C5CFF] bg-[#7C5CFF]/20 text-white"
                          : "border-[#272736] bg-[#0F0F15] text-[#9A9AA8] hover:text-white"
                      }`}
                    >
                      {p.dna.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 3. Prompt */}
          <div className="rounded-2xl border border-[#252533] bg-[#13131A] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-white">3. Prompt</h2>
                <p className="text-xs text-[#8E8E9E]">
                  Tell Remotion what to say and how you want the reel paced.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowKeyBox((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg border border-[#2C2C3C] bg-[#191924] text-[#C8C8D8] hover:border-[#7C5CFF] cursor-pointer"
              >
                <KeyRound className="w-3 h-3 text-[#FFD166]" />
                {geminiKey ? "AI Key Active" : "Optional Gemini Key"}
              </button>
            </div>

            {showKeyBox && (
              <div className="rounded-xl border border-[#2C2C3C] bg-[#0D0D13] p-3 space-y-2">
                <div className="text-[11px] text-[#9A9AA8]">
                  Optional BYOK Gemini key (saved only in your browser). Turns on AI planning & AI Vision style extraction; without it, style matching and storyboard generation still run automatically.
                </div>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={keyDraft}
                    onChange={(e) => setKeyDraft(e.target.value)}
                    placeholder="Paste Google AI Studio key…"
                    className="flex-1 rounded-lg border border-[#2B2B3A] bg-[#161620] px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#7C5CFF]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      saveGeminiKey(keyDraft);
                      setShowKeyBox(false);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#7C5CFF] text-xs font-semibold text-white cursor-pointer"
                  >
                    Save
                  </button>
                  {geminiKey && (
                    <button
                      type="button"
                      onClick={() => saveGeminiKey("")}
                      className="px-2.5 py-1.5 rounded-lg border border-[#EF4444]/40 text-xs text-[#EF4444] cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            )}

            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Stop paying to launch. 237 free sites, one prompt. Paste it, the agent submits them all. Comment LISTINGS and I'll DM you the repo."
              className="w-full rounded-xl border border-[#2A2A38] bg-[#0D0D13] p-3 text-xs leading-relaxed text-white placeholder:text-[#5E5E70] focus:outline-none focus:border-[#7C5CFF]"
            />
          </div>

          {/* Primary Action */}
          <button
            type="button"
            disabled={isCreating || isExtractingStyle}
            onClick={handleCreateReel}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7C5CFF] via-[#6D6AFF] to-[#00B4D8] px-5 py-3.5 text-sm font-bold text-white shadow-xl shadow-[#7C5CFF]/25 hover:brightness-110 disabled:opacity-50 cursor-pointer transition"
          >
            {isCreating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Wand2 className="w-4 h-4" />
            )}
            {isCreating
              ? "Creating Reel…"
              : isExtractingStyle
                ? "Analyzing style reference…"
                : hasMedia
                  ? "Create Reel with Remotion"
                  : "Create Reel Preview"}
          </button>

          {!hasMedia && (
            <p className="text-[11px] text-center text-[#7A7A8C] -mt-2">
              Tip: Upload your raw video above to put your own footage into the hook, kinetic middle, and outro.
            </p>
          )}

          {buildStatus && (
            <div className="rounded-xl border border-[#262635] bg-[#12121A] px-3.5 py-2.5 text-xs text-[#C8C8D8]">
              {buildStatus}
            </div>
          )}

          {/* Optional Collapsed Fine-Tuning Drawer (only after reel is generated) */}
          {hasCreatedOnce && (
            <div className="rounded-2xl border border-[#222230] bg-[#101017]">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-medium text-[#9A9AA8] hover:text-white cursor-pointer"
              >
                <span>Customize Beats & Captions (optional)</span>
                {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {showAdvanced && (
                <div className="border-t border-[#222230] p-4 space-y-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAdvancedTab("beats")}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                        advancedTab === "beats"
                          ? "bg-[#7C5CFF] text-white"
                          : "bg-[#181822] text-[#9A9AA8]"
                      }`}
                    >
                      Beats ({timeline.scenes.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdvancedTab("captions")}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                        advancedTab === "captions"
                          ? "bg-[#7C5CFF] text-white"
                          : "bg-[#181822] text-[#9A9AA8]"
                      }`}
                    >
                      Captions ({timeline.captions.length})
                    </button>
                  </div>

                  {advancedTab === "beats" ? (
                    <StoryboardPanel
                      timeline={timeline}
                      selectedSceneId={selectedSceneId}
                      onSelectScene={handleSelectScene}
                      onUpdateTimeline={setTimeline}
                      assets={assets}
                    />
                  ) : (
                    <CaptionsPanel
                      timeline={timeline}
                      styleDNA={styleDNA}
                      onUpdateTimeline={setTimeline}
                      onSeekFrame={(f) => playerRef.current?.seekTo(f)}
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* RIGHT: Appears once generated (clean waiting state before) */}
        <section className="lg:col-span-6 lg:sticky lg:top-[76px] space-y-4">
          {!hasCreatedOnce ? (
            <div className="rounded-2xl border border-[#262635] bg-[#111118] p-6 flex flex-col items-center justify-center text-center min-h-[540px]">
              <div
                className="rounded-2xl border border-dashed border-[#2C2C3E] bg-[#09090F] flex flex-col items-center justify-center p-6 space-y-5"
                style={{
                  width: aspect === "9:16" ? 290 : aspect === "4:5" ? 340 : "100%",
                  maxWidth: aspect === "16:9" ? 540 : undefined,
                  aspectRatio: `${dim.width} / ${dim.height}`,
                }}
              >
                {isCreating ? (
                  <>
                    <Loader2 className="w-8 h-8 text-[#7C5CFF] animate-spin" />
                    <div>
                      <div className="text-sm font-semibold text-white">Creating your reel…</div>
                      <div className="text-xs text-[#8E8E9E] mt-1">
                        Syncing footage, captions, and style tokens in Remotion
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-2xl bg-[#161622] border border-[#2A2A3B] flex items-center justify-center">
                      <Film className="w-5 h-5 text-[#7C5CFF]" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">
                        Your generated reel will appear here
                      </div>
                      <p className="text-xs text-[#8E8E9E] mt-1">
                        Add your inputs on the left and click <b>Create Reel</b>.
                      </p>
                    </div>

                    <div className="w-full space-y-2 text-left pt-1">
                      <div className="flex items-center gap-2 text-xs rounded-lg border border-[#222230] bg-[#12121A] px-3 py-2">
                        {hasMedia ? (
                          <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-[#5A5A6E] shrink-0" />
                        )}
                        <span className={hasMedia ? "text-white" : "text-[#8E8E9E]"}>
                          1. Raw footage {firstRawVideo ? `(${firstRawVideo.name})` : "(pending)"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs rounded-lg border border-[#222230] bg-[#12121A] px-3 py-2">
                        {reference ? (
                          <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-[#7C5CFF] shrink-0" />
                        )}
                        <span className="text-white truncate">
                          2. Style: {reference ? reference.name : `${styleDNA.name} preset`}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs rounded-lg border border-[#222230] bg-[#12121A] px-3 py-2">
                        {prompt.trim() ? (
                          <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-[#5A5A6E] shrink-0" />
                        )}
                        <span className={prompt.trim() ? "text-white" : "text-[#8E8E9E]"}>
                          3. Prompt {prompt.trim() ? "ready" : "(pending)"}
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="rounded-2xl border border-[#262635] bg-[#111118] p-4 flex flex-col items-center">
                <div className="w-full flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <Play className="w-3.5 h-3.5 text-[#22C55E]" />
                    <span className="text-xs font-semibold text-white">Your Generated Reel</span>
                    <span className="text-[11px] font-mono-code text-[#8E8E9E]">
                      {dim.width}×{dim.height} · {(totalFrames / (timeline.fps || 30)).toFixed(1)}s
                    </span>
                  </div>
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#191924] border border-[#2A2A3B] text-[#C8C8D8]">
                    {styleDNA.name}
                  </span>
                </div>

                <div
                  className="w-full flex justify-center items-center rounded-xl bg-[#07070B] border border-[#22222F] p-3 overflow-hidden"
                  style={{ minHeight: aspect === "16:9" ? 280 : 490 }}
                >
                  <div
                    className="relative rounded-xl overflow-hidden shadow-2xl border border-white/10"
                    style={{
                      width: aspect === "9:16" ? 285 : aspect === "4:5" ? 340 : "100%",
                      maxWidth: aspect === "16:9" ? 560 : undefined,
                      aspectRatio: `${dim.width} / ${dim.height}`,
                    }}
                  >
                    <Player
                      ref={playerRef}
                      component={
                        ReelComposition as unknown as React.ComponentType<Record<string, unknown>>
                      }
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

                <div className="w-full flex items-center justify-between gap-3 mt-3">
                  <div className="flex items-center gap-1.5 overflow-x-auto py-1">
                    {timeline.scenes.map((s, i) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectScene(s)}
                        className={`shrink-0 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition cursor-pointer ${
                          selectedSceneId === s.id
                            ? "border-[#7C5CFF] bg-[#7C5CFF]/20 text-white"
                            : "border-[#252534] bg-[#171720] text-[#9A9AA8] hover:text-white"
                        }`}
                      >
                        #{i + 1} {s.kind === "kinetic" ? "kinetic" : s.beat}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setExportOpen(true)}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#22C55E] px-3.5 py-1.5 text-xs font-bold text-[#07160C] hover:brightness-110 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download MP4
                  </button>
                </div>
              </div>

              <RevisionChatBox
                history={revisionHistory}
                onApplyRevision={handleApplyRevision}
                onUndo={handleUndo}
                canUndo={undoStack.length > 0}
                isApplying={isRevising}
              />
            </>
          )}
        </section>
      </main>

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        styleDNA={styleDNA}
        timeline={timeline}
        rawVideoUrl={firstRawVideo?.url}
        voiceoverUrl={firstVoiceover?.url}
      />
    </div>
  );
}

export default App;
