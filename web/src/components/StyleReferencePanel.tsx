import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Link2,
  Lock,
  Palette,
  Sliders,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
} from "lucide-react";
import { STYLE_PRESETS } from "../data/presets";
import { detectReferenceConflicts } from "../lib/styleExtractor";
import type {
  MergeConfig,
  StyleDNA,
  StyleReferenceItem,
  TokenGroupKey,
} from "../types/reel";

interface Props {
  references: StyleReferenceItem[];
  onAddReferenceFiles: (files: FileList | File[]) => void;
  onAddReferenceUrl: (url: string) => void;
  onRemoveReference: (id: string) => void;
  isExtracting: boolean;
  mergeConfig: MergeConfig;
  onUpdateMergeConfig: (next: MergeConfig) => void;
  styleDNA: StyleDNA;
  onUpdateStyleDNA: (next: StyleDNA) => void;
  onApplyPreset: (presetId: string) => void;
}

const GROUP_LABELS: { key: TokenGroupKey; label: string }[] = [
  { key: "palette", label: "Colors & Backdrop" },
  { key: "typography", label: "Fonts & Captions" },
  { key: "framing", label: "Speaker Framing" },
  { key: "pacing", label: "Pacing & Cut Rhythm" },
  { key: "motion", label: "Motion & SFX" },
];

export const StyleReferencePanel: React.FC<Props> = ({
  references,
  onAddReferenceFiles,
  onAddReferenceUrl,
  onRemoveReference,
  isExtracting,
  mergeConfig,
  onUpdateMergeConfig,
  styleDNA,
  onUpdateStyleDNA,
  onApplyPreset,
}) => {
  const refInput = useRef<HTMLInputElement | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [showTokens, setShowTokens] = useState(false);

  const conflicts = detectReferenceConflicts(references);

  const updatePalette = (key: keyof StyleDNA["palette"], val: string) => {
    const next = structuredClone(styleDNA);
    (next.palette as any)[key] = val;
    if (key === "accent") {
      next.palette.accentGradient = [val, next.palette.highlight];
      next.backgroundEngine.glowColor = val;
    }
    onUpdateStyleDNA(next);
  };

  return (
    <div className="space-y-4">
      {/* Presets */}
      <div className="rounded-xl border border-[#262633] bg-[#13131A] p-4">
        <div className="flex items-center justify-between mb-2.5">
          <div>
            <h2 className="text-sm font-semibold text-[#F5F5F7]">Style Presets</h2>
            <p className="text-xs text-[#8E8E9E]">Start from a tuned StyleDNA pack or extract from your own references below.</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {STYLE_PRESETS.map((p) => {
            const active = styleDNA.name === p.dna.name;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onApplyPreset(p.id)}
                className={`text-left rounded-xl border p-2.5 transition cursor-pointer ${
                  active
                    ? "border-[#7C5CFF] bg-[#7C5CFF]/10"
                    : "border-[#262634] bg-[#0F0F15] hover:border-[#3F3F54]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F5F5F7] truncate">{p.dna.name}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/20"
                      style={{ background: p.dna.palette.background }}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ background: p.dna.palette.accent }}
                    />
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ background: p.dna.palette.highlight }}
                    />
                  </div>
                </div>
                <div className="text-[10px] text-[#8E8E9E] mt-1 truncate">{p.tag}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Reference Upload (1 to 3 videos/images) */}
      <div className="rounded-xl border border-[#262633] bg-[#13131A] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#F5F5F7]">
              Reference Style Extractor (1–3 refs)
            </h2>
            <p className="text-xs text-[#8E8E9E]">
              Extracts palette, typography, caption treatment & shot cut rhythm — never copies footage or logos.
            </p>
          </div>
        </div>

        <div
          onClick={() => refInput.current?.click()}
          className="border-2 border-dashed border-[#2A2A38] bg-[#0E0E14] hover:border-[#7C5CFF] rounded-xl p-4 text-center cursor-pointer transition"
        >
          <Upload className="w-4 h-4 mx-auto text-[#00D1FF] mb-1" />
          <div className="text-xs font-medium text-[#E4E4EE]">
            {isExtracting
              ? "Sampling frames & detecting cut rhythm…"
              : "Upload Reference MP4 / MOV or Screenshot (up to 3)"}
          </div>
          <div className="text-[11px] text-[#7A7A8C] mt-0.5">
            Works 100% offline with pixel & shot-cut analysis, or enhanced with Gemini Vision
          </div>
          <input
            ref={refInput}
            type="file"
            accept="video/*,image/*,.m4v,.mov,.mp4"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) onAddReferenceFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <Link2 className="w-3.5 h-3.5 text-[#7A7A8C] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Optional reference Reel/YouTube URL (stored as provenance note)"
              className="w-full rounded-lg border border-[#282836] bg-[#0E0E14] pl-8 pr-2.5 py-1.5 text-xs text-white placeholder:text-[#5E5E70] focus:outline-none focus:border-[#7C5CFF]"
            />
          </div>
          <button
            type="button"
            disabled={!urlInput.trim()}
            onClick={() => {
              onAddReferenceUrl(urlInput.trim());
              setUrlInput("");
            }}
            className="px-3 py-1.5 rounded-lg border border-[#2E2E3E] bg-[#1A1A24] text-xs font-medium text-[#E4E4EE] hover:border-[#7C5CFF] disabled:opacity-40 cursor-pointer"
          >
            Attach
          </button>
        </div>

        {references.length > 0 && (
          <div className="space-y-2.5 pt-1">
            {references.map((ref) => {
              const isPrimary = (mergeConfig.primaryId ?? references[0]?.id) === ref.id;
              return (
                <div
                  key={ref.id}
                  className={`rounded-xl border p-3 transition ${
                    isPrimary
                      ? "border-[#7C5CFF]/80 bg-[#7C5CFF]/8"
                      : "border-[#252533] bg-[#0F0F16]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-semibold text-[#F5F5F7] truncate max-w-[180px]">
                          {ref.name}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-[#1E1E2B] text-[#00D1FF] border border-[#2C2C3E]">
                          {ref.method === "gemini" && <Sparkles className="w-2.5 h-2.5" />}
                          {ref.method === "gemini" ? "Gemini Vision" : ref.method === "pixel" ? "Pixel + FF-Cut" : "URL Note"}
                        </span>
                        {ref.editRhythm && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#1E1E2B] text-[#FFD166] border border-[#2C2C3E]">
                            {ref.editRhythm.cutCount} cuts · {ref.editRhythm.avgShotSeconds}s avg
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#9A9AA8] mt-1">{ref.summary}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {references.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateMergeConfig({ ...mergeConfig, primaryId: ref.id })
                          }
                          className={`text-[10px] px-2 py-1 rounded-md font-medium cursor-pointer ${
                            isPrimary
                              ? "bg-[#7C5CFF] text-white"
                              : "bg-[#1A1A26] text-[#B8B8C8] hover:text-white"
                          }`}
                        >
                          {isPrimary ? "Primary" : "Make Primary"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemoveReference(ref.id)}
                        className="p-1 rounded-md text-[#8E8E9E] hover:text-[#EF4444] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Contact Sheet */}
                  {ref.contactSheet.length > 0 && (
                    <div className="grid grid-cols-6 gap-1 mt-2.5">
                      {ref.contactSheet.map((thumb, idx) => (
                        <img
                          key={idx}
                          src={thumb}
                          alt={`Frame ${idx + 1}`}
                          className="w-full h-12 object-cover rounded border border-white/10"
                        />
                      ))}
                    </div>
                  )}

                  {/* Swatches */}
                  <div className="flex items-center gap-1.5 mt-2.5">
                    {[
                      { label: "BG", hex: ref.dna.palette.background },
                      { label: "TXT", hex: ref.dna.palette.text },
                      { label: "ACC", hex: ref.dna.palette.accent },
                      { label: "HI", hex: ref.dna.palette.highlight },
                    ].map((sw) => (
                      <div
                        key={sw.label}
                        className="flex items-center gap-1 rounded bg-[#181822] px-1.5 py-0.5 border border-[#282838]"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-sm border border-white/20"
                          style={{ background: sw.hex }}
                        />
                        <span className="text-[10px] font-mono-code text-[#C4C4D4]">
                          {sw.hex}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Multi-reference Merge Matrix */}
        {references.length >= 2 && (
          <div className="rounded-xl border border-[#2C2C3E] bg-[#0E0E15] p-3 space-y-2.5">
            <div className="text-xs font-semibold text-[#F5F5F7]">
              Multi-Reference Merge Rules
            </div>
            {conflicts.map((c, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-2 text-[11px] text-[#FDE68A]"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{c}</span>
              </div>
            ))}
            <div className="space-y-1.5">
              {GROUP_LABELS.map(({ key, label }) => {
                const locked = mergeConfig.locks[key];
                const selectedId = mergeConfig.picks[key] ?? mergeConfig.primaryId ?? references[0].id;
                return (
                  <div key={key} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#B8B8C8]">{label}</span>
                    <div className="flex items-center gap-1.5">
                      <select
                        disabled={locked}
                        value={selectedId}
                        onChange={(e) =>
                          onUpdateMergeConfig({
                            ...mergeConfig,
                            picks: { ...mergeConfig.picks, [key]: e.target.value },
                          })
                        }
                        className="rounded-md border border-[#2B2B3A] bg-[#161620] px-2 py-1 text-[11px] text-[#E4E4EE] disabled:opacity-50"
                      >
                        {references.map((r, ri) => (
                          <option key={r.id} value={r.id}>
                            Ref {ri + 1}: {r.name.slice(0, 18)}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateMergeConfig({
                            ...mergeConfig,
                            locks: { ...mergeConfig.locks, [key]: !locked },
                          })
                        }
                        title={locked ? "Unlock token group" : "Lock token group"}
                        className={`p-1 rounded-md border cursor-pointer ${
                          locked
                            ? "border-[#7C5CFF] bg-[#7C5CFF]/20 text-[#C4B5FD]"
                            : "border-[#2B2B3A] text-[#8E8E9E] hover:text-white"
                        }`}
                      >
                        {locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Active StyleDNA Preview & Token Editor */}
      <div className="rounded-xl border border-[#262633] bg-[#13131A] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-[#7C5CFF]" />
            <div>
              <h2 className="text-sm font-semibold text-[#F5F5F7]">Active StyleDNA: {styleDNA.name}</h2>
              <p className="text-[11px] text-[#8E8E9E]">
                {styleDNA.typography.headlineFont} · {styleDNA.captionStyle.position} captions ·{" "}
                {styleDNA.backgroundEngine.kind}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowTokens((v) => !v)}
            className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg border border-[#2D2D3D] bg-[#1A1A24] text-[#D8D8E6] hover:border-[#7C5CFF] cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5" />
            {showTokens ? "Hide Tokens" : "Tweak Tokens"}
          </button>
        </div>

        {/* Mini DNA Swatch Card */}
        <div
          className="rounded-xl p-3.5 border flex items-center justify-between gap-3"
          style={{
            background: styleDNA.palette.background,
            borderColor: styleDNA.palette.hairline,
            color: styleDNA.palette.text,
          }}
        >
          <div>
            <div
              className="text-sm font-bold leading-tight"
              style={{ fontFamily: styleDNA.typography.headlineFont }}
            >
              Sample{" "}
              <span style={{ color: styleDNA.palette.accent }}>Accent</span> &{" "}
              <span style={{ color: styleDNA.palette.highlight }}>Highlight</span>
            </div>
            <div className="text-[11px] mt-0.5" style={{ color: styleDNA.palette.mutedText }}>
              Spring {styleDNA.motionProfile.springStiffness} · Dither{" "}
              {(styleDNA.backgroundEngine.dither ?? 0).toFixed(2)} · Radius{" "}
              {styleDNA.speakerFraming.borderRadius}px
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {[
              styleDNA.palette.background,
              styleDNA.palette.surface,
              styleDNA.palette.accent,
              styleDNA.palette.highlight,
              styleDNA.palette.text,
            ].map((hex, i) => (
              <span
                key={i}
                className="w-5 h-5 rounded-md border border-white/15"
                style={{ background: hex }}
                title={hex}
              />
            ))}
          </div>
        </div>

        {showTokens && (
          <div className="space-y-3 pt-1 border-t border-[#242432]">
            <div className="grid grid-cols-3 gap-2 pt-2">
              {(
                [
                  ["background", "Backdrop"],
                  ["surface", "Card"],
                  ["text", "Text"],
                  ["accent", "Accent"],
                  ["highlight", "Highlight"],
                  ["hairline", "Border"],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="flex items-center justify-between rounded-lg border border-[#252533] bg-[#0E0E14] px-2 py-1.5 text-[11px] text-[#C8C8D8]">
                  <span>{label}</span>
                  <input
                    type="color"
                    value={styleDNA.palette[k]}
                    onChange={(e) => updatePalette(k, e.target.value.toUpperCase())}
                    className="w-6 h-5 rounded bg-transparent border-0 cursor-pointer"
                  />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] text-[#9A9AA8] space-y-1">
                <span>Headline Font</span>
                <select
                  value={styleDNA.typography.headlineFont}
                  onChange={(e) =>
                    onUpdateStyleDNA({
                      ...styleDNA,
                      typography: { ...styleDNA.typography, headlineFont: e.target.value },
                    })
                  }
                  className="w-full rounded-lg border border-[#282836] bg-[#0E0E14] px-2 py-1.5 text-xs text-white"
                >
                  <option value="Inter">Inter</option>
                  <option value="Space Grotesk">Space Grotesk</option>
                  <option value="Georgia">Georgia (Serif)</option>
                  <option value="JetBrains Mono">JetBrains Mono</option>
                  <option value="Courier New">Courier New</option>
                </select>
              </label>

              <label className="text-[11px] text-[#9A9AA8] space-y-1">
                <span>Caption Position</span>
                <select
                  value={styleDNA.captionStyle.position}
                  onChange={(e) =>
                    onUpdateStyleDNA({
                      ...styleDNA,
                      captionStyle: {
                        ...styleDNA.captionStyle,
                        position: e.target.value as "top" | "middle" | "bottom",
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[#282836] bg-[#0E0E14] px-2 py-1.5 text-xs text-white"
                >
                  <option value="bottom">Bottom Safe Zone</option>
                  <option value="top">Top Safe Zone</option>
                  <option value="middle">Middle (Kinetic Default)</option>
                </select>
              </label>

              <label className="text-[11px] text-[#9A9AA8] space-y-1">
                <span>Background Engine</span>
                <select
                  value={styleDNA.backgroundEngine.kind}
                  onChange={(e) =>
                    onUpdateStyleDNA({
                      ...styleDNA,
                      backgroundEngine: {
                        ...styleDNA.backgroundEngine,
                        kind: e.target.value as any,
                      },
                    })
                  }
                  className="w-full rounded-lg border border-[#282836] bg-[#0E0E14] px-2 py-1.5 text-xs text-white"
                >
                  <option value="radial_glow_dither">Radial Glow + Dither</option>
                  <option value="grain">Editorial Grain</option>
                  <option value="torn_paper">Dot Matrix / Paper</option>
                  <option value="flat">Flat Solid</option>
                </select>
              </label>

              <label className="text-[11px] text-[#9A9AA8] space-y-1">
                <span>Word Highlight Color</span>
                <div className="flex items-center gap-2 rounded-lg border border-[#282836] bg-[#0E0E14] px-2 py-1">
                  <input
                    type="color"
                    value={styleDNA.captionStyle.wordHighlight}
                    onChange={(e) =>
                      onUpdateStyleDNA({
                        ...styleDNA,
                        captionStyle: {
                          ...styleDNA.captionStyle,
                          wordHighlight: e.target.value.toUpperCase(),
                        },
                      })
                    }
                    className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                  />
                  <span className="font-mono-code text-[11px] text-[#E4E4EE]">
                    {styleDNA.captionStyle.wordHighlight}
                  </span>
                </div>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <label className="text-[11px] text-[#9A9AA8] space-y-1">
                <div className="flex justify-between">
                  <span>Anti-banding Dither</span>
                  <span className="font-mono-code text-[#E4E4EE]">
                    {(styleDNA.backgroundEngine.dither ?? 0.04).toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.16}
                  step={0.01}
                  value={styleDNA.backgroundEngine.dither ?? 0.04}
                  onChange={(e) =>
                    onUpdateStyleDNA({
                      ...styleDNA,
                      backgroundEngine: {
                        ...styleDNA.backgroundEngine,
                        dither: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full accent-[#7C5CFF]"
                />
              </label>

              <label className="text-[11px] text-[#9A9AA8] space-y-1">
                <div className="flex justify-between">
                  <span>Card Corner Radius</span>
                  <span className="font-mono-code text-[#E4E4EE]">
                    {styleDNA.speakerFraming.borderRadius}px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={48}
                  step={2}
                  value={styleDNA.speakerFraming.borderRadius}
                  onChange={(e) =>
                    onUpdateStyleDNA({
                      ...styleDNA,
                      speakerFraming: {
                        ...styleDNA.speakerFraming,
                        borderRadius: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full accent-[#7C5CFF]"
                />
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
