import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Code2,
  Download,
  Loader2,
  Send,
  Server,
  Undo2,
  Video,
  Wand2,
  X,
} from "lucide-react";
import { exportReelInBrowser, type ExportResult } from "../lib/browserExporter";
import type { ProjectTimeline, RevisionEntry, StyleDNA } from "../types/reel";

interface RevisionChatProps {
  history: RevisionEntry[];
  onApplyRevision: (instruction: string) => void;
  onUndo: () => void;
  canUndo: boolean;
  isApplying: boolean;
}

const QUICK_PATCHES = [
  "Fix banding",
  "Captions on top",
  "Captions on bottom",
  "Faster & punchier",
  "Slow down bridge",
  "Bigger captions",
  "Kinetic Neon",
  "Cream Editorial",
];

export const RevisionChatBox: React.FC<RevisionChatProps> = ({
  history,
  onApplyRevision,
  onUndo,
  canUndo,
  isApplying,
}) => {
  const [input, setInput] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isApplying) return;
    onApplyRevision(input.trim());
    setInput("");
  };

  return (
    <div className="rounded-xl border border-[#262633] bg-[#13131A] p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Wand2 className="w-3.5 h-3.5 text-[#7C5CFF]" />
          <span className="text-xs font-semibold text-[#F5F5F7]">
            Revision Chat (Instant JSON Patch)
          </span>
        </div>
        {canUndo && (
          <button
            type="button"
            onClick={onUndo}
            className="inline-flex items-center gap-1 text-[11px] text-[#B8B8C8] hover:text-white cursor-pointer"
          >
            <Undo2 className="w-3 h-3" />
            Undo
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_PATCHES.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={isApplying}
            onClick={() => onApplyRevision(chip)}
            className="text-[11px] px-2 py-0.5 rounded-full border border-[#282838] bg-[#0F0F16] text-[#C8C8D8] hover:border-[#7C5CFF] hover:text-white transition cursor-pointer"
          >
            {chip}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='e.g. "slow down bridge", "accent #FF3D8B", "fix banding"'
          className="flex-1 rounded-lg border border-[#2A2A38] bg-[#0D0D13] px-3 py-1.5 text-xs text-white placeholder:text-[#5E5E70] focus:outline-none focus:border-[#7C5CFF]"
        />
        <button
          type="submit"
          disabled={!input.trim() || isApplying}
          className="inline-flex items-center gap-1 rounded-lg bg-[#7C5CFF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#6A48F5] disabled:opacity-45 cursor-pointer"
        >
          {isApplying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          Patch
        </button>
      </form>

      {history.length > 0 && (
        <div className="space-y-1 max-h-24 overflow-y-auto pt-1">
          {history.slice(0, 4).map((h) => (
            <div
              key={h.id}
              className="text-[11px] flex items-baseline justify-between gap-2 text-[#9A9AA8] bg-[#0E0E14] rounded-md px-2 py-1 border border-[#222230]"
            >
              <span className="truncate">
                <b className="text-[#E4E4EE]">{h.prompt}:</b> {h.summary}
              </span>
              <span className="text-[10px] font-mono-code shrink-0 text-[#7C5CFF]">
                {h.source}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  styleDNA: StyleDNA;
  timeline: ProjectTimeline;
  rawVideoUrl?: string;
  voiceoverUrl?: string;
}

function downloadJson(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  onClose,
  styleDNA,
  timeline,
  rawVideoUrl,
  voiceoverUrl,
}) => {
  const [rendering, setRendering] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");
  const [result, setResult] = useState<ExportResult | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showJson, setShowJson] = useState(false);
  const [phase0Status, setPhase0Status] = useState<string | null>(null);
  const autoKeyRef = useRef<string>("");

  const currentRenderKey = `${timeline.id}:${styleDNA.name}:${timeline.width}x${timeline.height}:${timeline.scenes.length}`;

  useEffect(() => {
    if (open && !rendering && autoKeyRef.current !== currentRenderKey) {
      autoKeyRef.current = currentRenderKey;
      void startBrowserRender();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, currentRenderKey]);

  if (!open) return null;

  const startBrowserRender = async () => {
    setRendering(true);
    setError(null);
    setProgressPct(0);
    setProgressLabel("Preparing canvas & media…");
    if (resultUrl) {
      URL.revokeObjectURL(resultUrl);
      setResultUrl(null);
    }
    try {
      const res = await exportReelInBrowser({
        styleDNA,
        timeline,
        rawVideoUrl,
        voiceoverUrl,
        onProgress: (pct, label) => {
          setProgressPct(pct);
          setProgressLabel(label);
        },
      });
      const url = URL.createObjectURL(res.blob);
      setResult(res);
      setResultUrl(url);
    } catch (e: any) {
      setError(e?.message || "Browser export failed");
    } finally {
      setRendering(false);
    }
  };

  const checkPhase0Server = async () => {
    setPhase0Status("Checking http://127.0.0.1:3001/api/health …");
    try {
      const r = await fetch("http://127.0.0.1:3001/api/health");
      if (r.ok) {
        setPhase0Status(
          "Local Phase 0 render server detected at 127.0.0.1:3001! Download props.json below and render with: npx remotion render GithubListingsReel out.mp4 --props=props.json"
        );
      } else {
        setPhase0Status("Local Phase 0 server responded with an error.");
      }
    } catch {
      setPhase0Status(
        "Local Phase 0 server is not running (run `npm run phase0:interface` to start it), or export MP4 directly in your browser above."
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-2xl border border-[#2C2C3D] bg-[#121219] p-5 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-white">Export Reel & Pipeline JSON</h3>
            <p className="text-xs text-[#8E8E9E]">
              {timeline.width}×{timeline.height} · {timeline.fps}fps ·{" "}
              {((timeline.durationFrames ?? 810) / (timeline.fps || 30)).toFixed(1)}s
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8E8E9E] hover:text-white hover:bg-[#1E1E2A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Browser MP4 Export */}
        <div className="rounded-xl border border-[#272736] bg-[#0D0D13] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-white flex items-center gap-2">
                <Video className="w-4 h-4 text-[#7C5CFF]" />
                Render Video in Browser
              </div>
              <div className="text-xs text-[#8E8E9E] mt-0.5">
                Deterministic frame-by-frame WebCodecs H.264 MP4 export (or WebM fallback).
              </div>
            </div>
            <button
              type="button"
              disabled={rendering}
              onClick={startBrowserRender}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#7C5CFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6A48F5] disabled:opacity-50 cursor-pointer shrink-0"
            >
              {rendering ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Video className="w-3.5 h-3.5" />}
              {rendering ? "Rendering…" : result ? "Re-render" : "Render MP4"}
            </button>
          </div>

          {rendering && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] text-[#B8B8C8]">
                <span>{progressLabel}</span>
                <span className="font-mono-code">{progressPct}%</span>
              </div>
              <div className="h-2 rounded-full bg-[#1C1C28] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#7C5CFF] to-[#00D1FF] transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {error && (
            <div className="text-xs text-[#EF4444] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-lg p-2.5">
              {error}
            </div>
          )}

          {result && resultUrl && (
            <div className="space-y-3 pt-2 border-t border-[#222230]">
              <video
                src={resultUrl}
                controls
                playsInline
                className="w-full max-h-[280px] rounded-xl bg-black mx-auto"
              />
              <div className="grid grid-cols-2 gap-1.5">
                {result.qaChecks.map((qc) => (
                  <div
                    key={qc.name}
                    className="flex items-center justify-between text-[11px] rounded-lg bg-[#15151E] border border-[#242432] px-2.5 py-1.5"
                  >
                    <span className="flex items-center gap-1 text-[#D8D8E6]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" />
                      {qc.name}
                    </span>
                    <span className="font-mono-code text-[#8E8E9E]">{qc.value}</span>
                  </div>
                ))}
              </div>
              <a
                href={resultUrl}
                download={result.filename}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#22C55E] px-4 py-2.5 text-xs font-bold text-[#07160C] hover:brightness-110 transition"
              >
                <Download className="w-4 h-4" />
                Download {result.filename} ({result.codecLabel})
              </a>
            </div>
          )}
        </div>

        {/* Remotion CLI / Lambda JSON Contract */}
        <div className="rounded-xl border border-[#272736] bg-[#0D0D13] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-white flex items-center gap-2">
                <Code2 className="w-4 h-4 text-[#00D1FF]" />
                Remotion Pipeline JSON Contract
              </div>
              <div className="text-xs text-[#8E8E9E]">
                Export deterministic `StyleDNA` + `ProjectTimeline` for `npx remotion render` or Lambda.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowJson((v) => !v)}
              className="text-xs text-[#00D1FF] hover:underline cursor-pointer"
            >
              {showJson ? "Hide JSON" : "Inspect JSON"}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => downloadJson({ styleDNA, timeline }, `${timeline.id}-props.json`)}
              className="rounded-lg border border-[#2C2C3E] bg-[#161620] px-2.5 py-2 text-xs font-medium text-white hover:border-[#7C5CFF] cursor-pointer"
            >
              props.json
            </button>
            <button
              type="button"
              onClick={() => downloadJson(styleDNA, `${timeline.id}.style-dna.json`)}
              className="rounded-lg border border-[#2C2C3E] bg-[#161620] px-2.5 py-2 text-xs font-medium text-white hover:border-[#7C5CFF] cursor-pointer"
            >
              style-dna.json
            </button>
            <button
              type="button"
              onClick={() => downloadJson(timeline, `${timeline.id}.timeline.json`)}
              className="rounded-lg border border-[#2C2C3E] bg-[#161620] px-2.5 py-2 text-xs font-medium text-white hover:border-[#7C5CFF] cursor-pointer"
            >
              timeline.json
            </button>
          </div>

          <button
            type="button"
            onClick={checkPhase0Server}
            className="inline-flex items-center gap-1.5 text-[11px] text-[#9A9AA8] hover:text-white cursor-pointer"
          >
            <Server className="w-3.5 h-3.5" />
            Check Local Phase 0 Remotion Server (127.0.0.1:3001)
          </button>
          {phase0Status && (
            <div className="text-[11px] text-[#C8C8D8] bg-[#15151E] border border-[#252534] rounded-lg p-2.5">
              {phase0Status}
            </div>
          )}

          {showJson && (
            <pre className="text-[11px] font-mono-code text-[#B8B8C8] bg-[#07070A] border border-[#222230] rounded-lg p-3 max-h-52 overflow-auto">
              {JSON.stringify({ styleDNA, timeline }, null, 2)}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
};
