import React, { useState } from "react";
import { FileText, Sparkles, Upload } from "lucide-react";
import { buildCaptionsFromScript, parseSrtOrWhisper } from "../lib/timelineEngine";
import type { CaptionCue, ProjectTimeline, StyleDNA } from "../types/reel";

interface Props {
  timeline: ProjectTimeline;
  styleDNA: StyleDNA;
  onUpdateTimeline: (next: ProjectTimeline) => void;
  onSeekFrame: (frame: number) => void;
}

export const CaptionsPanel: React.FC<Props> = ({
  timeline,
  styleDNA,
  onUpdateTimeline,
  onSeekFrame,
}) => {
  const [scriptText, setScriptText] = useState(
    timeline.captions.map((c) => c.word).join(" ")
  );
  const [importText, setImportText] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const totalFrames =
    timeline.durationFrames ??
    Math.max(...timeline.scenes.map((s) => s.endFrame), 180);

  const syncFromScript = () => {
    const cues = buildCaptionsFromScript(scriptText, totalFrames);
    onUpdateTimeline({ ...timeline, captions: cues });
  };

  const toggleEmphasis = (idx: number) => {
    const next = timeline.captions.map((c, i) =>
      i === idx ? { ...c, emphasis: !c.emphasis } : c
    );
    onUpdateTimeline({ ...timeline, captions: next });
  };

  const handleImport = () => {
    setImportError(null);
    const parsed = parseSrtOrWhisper(importText, timeline.fps || 30);
    if (!parsed) {
      setImportError("Could not parse SRT or Whisper JSON. Check formatting.");
      return;
    }
    setScriptText(parsed.map((c) => c.word).join(" "));
    onUpdateTimeline({ ...timeline, captions: parsed });
    setShowImport(false);
    setImportText("");
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#262633] bg-[#13131A] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#F5F5F7]">Word-Timed Captions</h2>
            <p className="text-xs text-[#8E8E9E]">
              Click any word pill to toggle accent emphasis ({styleDNA.captionStyle.wordHighlight}).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowImport((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg border border-[#2D2D3D] bg-[#1A1A24] text-[#D8D8E6] hover:border-[#7C5CFF] cursor-pointer"
          >
            <Upload className="w-3 h-3" />
            Import SRT / Whisper
          </button>
        </div>

        {showImport && (
          <div className="rounded-xl border border-[#2A2A38] bg-[#0D0D13] p-3 space-y-2">
            <div className="text-[11px] text-[#9A9AA8]">
              Paste `.srt` subtitles or `faster-whisper` JSON (`{"{ segments: [{ words: [...] }] }"}`).
            </div>
            <textarea
              rows={4}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="1&#10;00:00:00,000 --> 00:00:02,500&#10;Stop paying to launch."
              className="w-full rounded-lg border border-[#282836] bg-[#15151E] p-2 text-xs text-white font-mono-code"
            />
            {importError && <div className="text-[11px] text-[#EF4444]">{importError}</div>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowImport(false)}
                className="px-2.5 py-1 text-xs text-[#9A9AA8] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImport}
                className="px-3 py-1 rounded-lg bg-[#7C5CFF] text-xs font-semibold text-white cursor-pointer"
              >
                Apply Timestamps
              </button>
            </div>
          </div>
        )}

        <textarea
          rows={3}
          value={scriptText}
          onChange={(e) => setScriptText(e.target.value)}
          placeholder="Type or edit spoken words…"
          className="w-full rounded-xl border border-[#2A2A38] bg-[#0E0E14] p-2.5 text-xs text-[#F5F5F7] focus:outline-none focus:border-[#7C5CFF]"
        />

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-[#8E8E9E] flex items-center gap-1">
            <FileText className="w-3.5 h-3.5" />
            {timeline.captions.length} word cues · {(totalFrames / (timeline.fps || 30)).toFixed(1)}s
          </span>
          <button
            type="button"
            onClick={syncFromScript}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F1E2E] border border-[#7C5CFF]/60 px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#7C5CFF] transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Sync Words to Timeline
          </button>
        </div>
      </div>

      {/* Word Pills */}
      <div className="rounded-xl border border-[#262633] bg-[#13131A] p-4">
        <div className="text-xs font-semibold text-[#F5F5F7] mb-2">
          Tap Word to Toggle Emphasis / Seek
        </div>
        <div className="flex flex-wrap gap-1.5 max-h-[340px] overflow-y-auto pr-1">
          {timeline.captions.map((c: CaptionCue, idx: number) => (
            <button
              key={`${idx}-${c.startFrame}`}
              type="button"
              onClick={() => {
                toggleEmphasis(idx);
                onSeekFrame(c.startFrame);
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium border transition cursor-pointer"
              style={{
                background: c.emphasis ? `${styleDNA.palette.accent}24` : "#0E0E14",
                borderColor: c.emphasis ? styleDNA.palette.accent : "#262634",
                color: c.emphasis ? styleDNA.palette.highlight : "#E4E4EE",
              }}
              title={`Frame ${c.startFrame}–${c.endFrame} (click to toggle emphasis)`}
            >
              <span>{c.word}</span>
              <span className="text-[9px] font-mono-code opacity-55">
                {(c.startFrame / (timeline.fps || 30)).toFixed(1)}s
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
