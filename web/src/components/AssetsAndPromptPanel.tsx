import React, { useRef, useState } from "react";
import {
  Film,
  Image as ImageIcon,
  KeyRound,
  Music,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from "lucide-react";
import type { UploadedAsset } from "../types/reel";

interface Props {
  assets: UploadedAsset[];
  onAddFiles: (files: FileList | File[]) => void;
  onRemoveAsset: (id: string) => void;
  prompt: string;
  onPromptChange: (v: string) => void;
  enforceKineticMiddles: boolean;
  onToggleEnforceKinetic: (v: boolean) => void;
  geminiKey: string;
  onSaveGeminiKey: (k: string) => void;
  onGenerateStoryboard: () => void;
  isPlanning: boolean;
  plannerStatus: string | null;
  onLoadSample: () => void;
}

function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const AssetsAndPromptPanel: React.FC<Props> = ({
  assets,
  onAddFiles,
  onRemoveAsset,
  prompt,
  onPromptChange,
  enforceKineticMiddles,
  onToggleEnforceKinetic,
  geminiKey,
  onSaveGeminiKey,
  onGenerateStoryboard,
  isPlanning,
  plannerStatus,
  onLoadSample,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [keyDraft, setKeyDraft] = useState(geminiKey);
  const [showKeyBox, setShowKeyBox] = useState(false);

  const hasRawVideo = assets.some((a) => a.kind === "video");

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#262633] bg-[#13131A] p-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div>
            <h2 className="text-sm font-semibold text-[#F5F5F7]">1. Raw Footage & Media</h2>
            <p className="text-xs text-[#8E8E9E]">
              Drop raw talking-head / screen video, voiceover audio, or product screenshots.
            </p>
          </div>
          <button
            type="button"
            onClick={onLoadSample}
            className="text-[11px] font-medium px-2.5 py-1 rounded-lg border border-[#2D2D3D] bg-[#1A1A24] text-[#C8C8D8] hover:text-white hover:border-[#7C5CFF] transition cursor-pointer"
          >
            Load Sample
          </button>
        </div>

        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (e.dataTransfer.files.length) onAddFiles(e.dataTransfer.files);
          }}
          className={`mt-2 border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition ${
            dragOver
              ? "border-[#7C5CFF] bg-[#7C5CFF]/10"
              : "border-[#2A2A38] bg-[#0E0E14] hover:border-[#46465C]"
          }`}
        >
          <Upload className="w-5 h-5 mx-auto text-[#7C5CFF] mb-1.5" />
          <div className="text-xs font-medium text-[#E4E4EE]">
            Drop MP4 / MOV / MP3 / PNG here or click to browse
          </div>
          <div className="text-[11px] text-[#7A7A8C] mt-0.5">
            Plays locally in your browser — nothing uploaded to third-party servers
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="video/*,audio/*,image/*,.m4v,.mov,.mp4"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) onAddFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>

        {assets.length > 0 && (
          <div className="mt-3 space-y-2">
            {assets.map((a) => (
              <div
                key={a.id}
                className="flex items-center gap-3 rounded-lg border border-[#242432] bg-[#191922] p-2.5"
              >
                {a.kind === "video" ? (
                  <video
                    src={a.url}
                    muted
                    playsInline
                    className="w-11 h-14 rounded object-cover bg-black shrink-0"
                  />
                ) : a.kind === "image" ? (
                  <img
                    src={a.url}
                    alt={a.name}
                    className="w-11 h-14 rounded object-cover bg-black shrink-0"
                  />
                ) : (
                  <div className="w-11 h-14 rounded bg-[#0E0E14] flex items-center justify-center shrink-0">
                    <Music className="w-4 h-4 text-[#00D1FF]" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {a.kind === "video" && <Film className="w-3.5 h-3.5 text-[#7C5CFF] shrink-0" />}
                    {a.kind === "image" && <ImageIcon className="w-3.5 h-3.5 text-[#FFD166] shrink-0" />}
                    {a.kind === "audio" && <Music className="w-3.5 h-3.5 text-[#00D1FF] shrink-0" />}
                    <span className="text-xs font-medium text-[#F5F5F7] truncate">{a.name}</span>
                  </div>
                  <div className="text-[11px] text-[#8E8E9E] mt-0.5">
                    {a.kind} · {fmtSize(a.size)}
                    {a.durationSec ? ` · ${a.durationSec.toFixed(1)}s` : ""}
                    {a.width && a.height ? ` · ${a.width}×${a.height}` : ""}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveAsset(a.id)}
                  className="p-1.5 rounded-lg text-[#8E8E9E] hover:text-[#EF4444] hover:bg-[#EF4444]/10 transition cursor-pointer"
                  title="Remove asset"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-[#262633] bg-[#13131A] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#F5F5F7]">2. Prompt & Storyboard Script</h2>
            <p className="text-xs text-[#8E8E9E]">
              Each sentence becomes a beat & word-timed caption track.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowKeyBox((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg border border-[#2D2D3D] bg-[#1A1A24] text-[#C8C8D8] hover:border-[#7C5CFF] cursor-pointer"
          >
            <KeyRound className="w-3 h-3 text-[#FFD166]" />
            {geminiKey ? "AI Key Saved" : "Add Gemini Key"}
          </button>
        </div>

        {showKeyBox && (
          <div className="rounded-lg border border-[#2D2D3D] bg-[#0D0D13] p-3 space-y-2">
            <div className="text-[11px] text-[#9A9AA8]">
              Optional BYOK Gemini API key (saved only in browser localStorage). Enables AI Vision StyleDNA extraction, AI Storyboard planning, and open-ended Revision Chat patches.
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
                  onSaveGeminiKey(keyDraft.trim());
                  setShowKeyBox(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#7C5CFF] text-xs font-semibold text-white hover:bg-[#6A48F5] cursor-pointer"
              >
                Save
              </button>
              {geminiKey && (
                <button
                  type="button"
                  onClick={() => {
                    setKeyDraft("");
                    onSaveGeminiKey("");
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-[#EF4444]/40 text-xs text-[#EF4444] hover:bg-[#EF4444]/10 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}

        <textarea
          value={prompt}
          onChange={(e) => onPromptChange(e.target.value)}
          rows={5}
          placeholder="Stop paying to launch. 237 free sites, one prompt. Paste it, the agent submits them all. Comment LISTINGS and I'll DM you the repo."
          className="w-full rounded-xl border border-[#2A2A38] bg-[#0D0D13] p-3 text-xs leading-relaxed text-[#F5F5F7] placeholder:text-[#5E5E70] focus:outline-none focus:border-[#7C5CFF]"
        />

        {hasRawVideo && (
          <label className="flex items-center justify-between gap-2 rounded-lg border border-[#242432] bg-[#171720] px-3 py-2 cursor-pointer">
            <div>
              <div className="text-xs font-medium text-[#E4E4EE]">
                Kinetic middles over footage (Slice 9)
              </div>
              <div className="text-[11px] text-[#8E8E9E]">
                Hook & outro show raw clips; middle beats render full-bleed with giant kinetic words.
              </div>
            </div>
            <input
              type="checkbox"
              checked={enforceKineticMiddles}
              onChange={(e) => onToggleEnforceKinetic(e.target.checked)}
              className="accent-[#7C5CFF] w-4 h-4"
            />
          </label>
        )}

        <button
          type="button"
          disabled={isPlanning || !prompt.trim()}
          onClick={onGenerateStoryboard}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7C5CFF] to-[#5B7CFF] px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-[#7C5CFF]/20 hover:brightness-110 disabled:opacity-45 cursor-pointer transition"
        >
          {geminiKey ? <Sparkles className="w-4 h-4" /> : <Wand2 className="w-4 h-4" />}
          {isPlanning
            ? "Building Storyboard…"
            : geminiKey
              ? "Build Storyboard with Gemini AI"
              : "Build Storyboard & Sync Captions"}
        </button>

        {plannerStatus && (
          <div className="text-[11px] text-[#A4A4B8] bg-[#0E0E14] border border-[#242432] rounded-lg px-3 py-2">
            {plannerStatus}
          </div>
        )}
      </div>
    </div>
  );
};
