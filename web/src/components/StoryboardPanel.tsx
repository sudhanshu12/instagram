import React, { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckSquare,
  Copy,
  Film,
  Globe,
  Grid,
  Image as ImageIcon,
  MessageSquare,
  Plus,
  Terminal,
  Trash2,
  Type,
  Zap,
} from "lucide-react";
import { defaultPropsForKind, recalibrateSceneFrames } from "../lib/timelineEngine";
import type { Beat, ProjectTimeline, Scene, SceneKind, UploadedAsset } from "../types/reel";

interface Props {
  timeline: ProjectTimeline;
  selectedSceneId: string | null;
  onSelectScene: (scene: Scene) => void;
  onUpdateTimeline: (next: ProjectTimeline) => void;
  assets: UploadedAsset[];
}

const SCENE_KIND_META: { kind: SceneKind; label: string; icon: React.ReactNode }[] = [
  { kind: "kinetic", label: "Kinetic Footage", icon: <Zap className="w-3.5 h-3.5 text-[#FF3D8B]" /> },
  { kind: "video_clip", label: "Raw Video Clip", icon: <Film className="w-3.5 h-3.5 text-[#7C5CFF]" /> },
  { kind: "speaker", label: "Headline Card", icon: <Type className="w-3.5 h-3.5 text-[#E4E4EE]" /> },
  { kind: "image_card", label: "Photo Card", icon: <ImageIcon className="w-3.5 h-3.5 text-[#FFD166]" /> },
  { kind: "browser_product_card", label: "Browser Product", icon: <Globe className="w-3.5 h-3.5 text-[#00D1FF]" /> },
  { kind: "terminal_command_card", label: "Terminal Log", icon: <Terminal className="w-3.5 h-3.5 text-[#22C55E]" /> },
  { kind: "checklist_progress_card", label: "Checklist", icon: <CheckSquare className="w-3.5 h-3.5 text-[#7C5CFF]" /> },
  { kind: "showcase_grid_card", label: "Stats Grid", icon: <Grid className="w-3.5 h-3.5 text-[#FFD166]" /> },
  { kind: "comment_to_dm_card", label: "Comment to DM", icon: <MessageSquare className="w-3.5 h-3.5 text-[#00D1FF]" /> },
];

export const StoryboardPanel: React.FC<Props> = ({
  timeline,
  selectedSceneId,
  onSelectScene,
  onUpdateTimeline,
  assets,
}) => {
  const [addKind, setAddKind] = useState<SceneKind>("browser_product_card");
  const fps = timeline.fps || 30;
  const imageAssets = assets.filter((a) => a.kind === "image");

  const updateScenes = (scenes: Scene[], recalibrate = true) => {
    const total = timeline.durationFrames ?? Math.max(...scenes.map((s) => s.endFrame), 90);
    const nextScenes = recalibrate ? recalibrateSceneFrames(scenes, total) : scenes;
    onUpdateTimeline({ ...timeline, scenes: nextScenes, durationFrames: total });
  };

  const moveScene = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= timeline.scenes.length) return;
    const copy = [...timeline.scenes];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    updateScenes(copy);
  };

  const removeScene = (index: number) => {
    if (timeline.scenes.length <= 1) return;
    const copy = timeline.scenes.filter((_, i) => i !== index);
    updateScenes(copy);
  };

  const duplicateScene = (scene: Scene, index: number) => {
    const clone: Scene = {
      ...structuredClone(scene),
      id: `${scene.id}-copy-${Date.now()}`,
    };
    const copy = [...timeline.scenes];
    copy.splice(index + 1, 0, clone);
    updateScenes(copy);
  };

  const addScene = () => {
    const total = timeline.durationFrames ?? 810;
    const newScene: Scene = {
      id: `s-${addKind}-${Date.now()}`,
      beat: "custom",
      kind: addKind,
      startFrame: 0,
      endFrame: 90,
      props: defaultPropsForKind(addKind),
      audio: { source: "camera", tempo: 1 },
      sfx: [{ kind: "pop", frame: 0 }],
    };
    const copy = [...timeline.scenes, newScene];
    const nextTotal = total + 90;
    const nextScenes = recalibrateSceneFrames(copy, nextTotal);
    onUpdateTimeline({ ...timeline, scenes: nextScenes, durationFrames: nextTotal });
    onSelectScene(nextScenes[nextScenes.length - 1]);
  };

  const patchScene = (index: number, mutator: (s: Scene) => Scene) => {
    const next = timeline.scenes.map((s, i) => (i === index ? mutator(structuredClone(s)) : s));
    onUpdateTimeline({ ...timeline, scenes: next });
  };

  return (
    <div className="space-y-3">
      {/* Add Beat Bar */}
      <div className="rounded-xl border border-[#262633] bg-[#13131A] p-3 flex items-center gap-2">
        <select
          value={addKind}
          onChange={(e) => setAddKind(e.target.value as SceneKind)}
          className="flex-1 rounded-lg border border-[#2B2B3A] bg-[#0E0E14] px-2.5 py-1.5 text-xs text-white"
        >
          {SCENE_KIND_META.map((m) => (
            <option key={m.kind} value={m.kind}>
              {m.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={addScene}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C5CFF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#6A48F5] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Beat
        </button>
      </div>

      {/* Beat Cards */}
      <div className="space-y-2.5">
        {timeline.scenes.map((scene, index) => {
          const isSelected = selectedSceneId === scene.id;
          const meta = SCENE_KIND_META.find((m) => m.kind === scene.kind);
          const secStart = (scene.startFrame / fps).toFixed(1);
          const secEnd = (scene.endFrame / fps).toFixed(1);
          const p = scene.props ?? {};

          const previewTitle =
            p.headline || p.title || p.prompt || p.keyword || scene.beat.toUpperCase();

          return (
            <div
              key={scene.id}
              className={`rounded-xl border transition ${
                isSelected
                  ? "border-[#7C5CFF] bg-[#171624]"
                  : "border-[#252533] bg-[#13131A] hover:border-[#3A3A4E]"
              }`}
            >
              <div
                onClick={() => onSelectScene(scene)}
                className="p-3 flex items-start justify-between gap-2 cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-mono-code px-1.5 py-0.5 rounded bg-[#1E1E2A] text-[#A9A9BA]">
                      #{index + 1} · {secStart}s–{secEnd}s
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-[#1B1B26] text-[#E4E4EE] border border-[#2C2C3C]">
                      {meta?.icon}
                      {meta?.label || scene.kind}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-[#7C5CFF] font-semibold">
                      {scene.beat}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-[#F5F5F7] mt-1.5 truncate">
                    {previewTitle}
                  </div>
                </div>

                <div
                  className="flex items-center gap-0.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveScene(index, -1)}
                    className="p-1 rounded text-[#8E8E9E] hover:text-white disabled:opacity-30 cursor-pointer"
                    title="Move up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={index === timeline.scenes.length - 1}
                    onClick={() => moveScene(index, 1)}
                    className="p-1 rounded text-[#8E8E9E] hover:text-white disabled:opacity-30 cursor-pointer"
                    title="Move down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateScene(scene, index)}
                    className="p-1 rounded text-[#8E8E9E] hover:text-white cursor-pointer"
                    title="Duplicate beat"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={timeline.scenes.length <= 1}
                    onClick={() => removeScene(index)}
                    className="p-1 rounded text-[#8E8E9E] hover:text-[#EF4444] disabled:opacity-30 cursor-pointer"
                    title="Delete beat"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {isSelected && (
                <div className="border-t border-[#262636] p-3 space-y-2.5 bg-[#0F0F16] rounded-b-xl">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-[11px] text-[#9A9AA8] space-y-1">
                      <span>Beat Role</span>
                      <select
                        value={scene.beat}
                        onChange={(e) =>
                          patchScene(index, (s) => ({ ...s, beat: e.target.value as Beat }))
                        }
                        className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2 py-1 text-xs text-white"
                      >
                        <option value="hook">Hook</option>
                        <option value="product">Product</option>
                        <option value="workflow">Workflow</option>
                        <option value="bridge">Bridge</option>
                        <option value="cta">CTA</option>
                        <option value="custom">Custom</option>
                      </select>
                    </label>

                    <label className="text-[11px] text-[#9A9AA8] space-y-1">
                      <span>Card Type</span>
                      <select
                        value={scene.kind}
                        onChange={(e) => {
                          const newKind = e.target.value as SceneKind;
                          patchScene(index, (s) => ({
                            ...s,
                            kind: newKind,
                            props: {
                              ...defaultPropsForKind(newKind),
                              headline: s.props?.headline || defaultPropsForKind(newKind).headline,
                            },
                          }));
                        }}
                        className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2 py-1 text-xs text-white"
                      >
                        {SCENE_KIND_META.map((m) => (
                          <option key={m.kind} value={m.kind}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {/* Duration & Video Trim */}
                  {(scene.kind === "video_clip" || scene.kind === "kinetic") && (
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[11px] text-[#9A9AA8] space-y-1">
                        <span>Raw Video Start (sec)</span>
                        <input
                          type="number"
                          min={0}
                          step={0.1}
                          value={p.videoStartSec ?? 0}
                          onChange={(e) =>
                            patchScene(index, (s) => ({
                              ...s,
                              props: { ...s.props, videoStartSec: Number(e.target.value) },
                            }))
                          }
                          className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2 py-1 text-xs text-white"
                        />
                      </label>
                      <label className="text-[11px] text-[#9A9AA8] space-y-1">
                        <span>Raw Video End (sec)</span>
                        <input
                          type="number"
                          min={0.5}
                          step={0.1}
                          value={p.videoEndSec ?? 5}
                          onChange={(e) =>
                            patchScene(index, (s) => ({
                              ...s,
                              props: { ...s.props, videoEndSec: Number(e.target.value) },
                            }))
                          }
                          className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2 py-1 text-xs text-white"
                        />
                      </label>
                    </div>
                  )}

                  {/* Common Headline/Subhead */}
                  {["speaker", "image_card", "video_clip", "kinetic", "custom_card"].includes(
                    scene.kind
                  ) && (
                    <div className="space-y-2">
                      <label className="block text-[11px] text-[#9A9AA8] space-y-1">
                        <span>Headline</span>
                        <input
                          type="text"
                          value={p.headline || ""}
                          onChange={(e) =>
                            patchScene(index, (s) => ({
                              ...s,
                              props: { ...s.props, headline: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2.5 py-1.5 text-xs text-white"
                        />
                      </label>
                      <label className="block text-[11px] text-[#9A9AA8] space-y-1">
                        <span>Subhead</span>
                        <input
                          type="text"
                          value={p.subhead || ""}
                          onChange={(e) =>
                            patchScene(index, (s) => ({
                              ...s,
                              props: { ...s.props, subhead: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2.5 py-1.5 text-xs text-white"
                        />
                      </label>
                    </div>
                  )}

                  {scene.kind === "image_card" && (
                    <div className="space-y-2">
                      {imageAssets.length > 0 && (
                        <label className="block text-[11px] text-[#9A9AA8] space-y-1">
                          <span>Pick Uploaded Image</span>
                          <select
                            value={p.imageDataUrl || ""}
                            onChange={(e) =>
                              patchScene(index, (s) => ({
                                ...s,
                                props: { ...s.props, imageDataUrl: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2 py-1 text-xs text-white"
                          >
                            <option value="">-- Choose uploaded image --</option>
                            {imageAssets.map((ia) => (
                              <option key={ia.id} value={ia.url}>
                                {ia.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                      <label className="block text-[11px] text-[#9A9AA8] space-y-1">
                        <span>Or Image URL</span>
                        <input
                          type="text"
                          value={p.imageSrc || ""}
                          onChange={(e) =>
                            patchScene(index, (s) => ({
                              ...s,
                              props: { ...s.props, imageSrc: e.target.value },
                            }))
                          }
                          placeholder="https://..."
                          className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2.5 py-1.5 text-xs text-white"
                        />
                      </label>
                    </div>
                  )}

                  {scene.kind === "browser_product_card" && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <label className="text-[11px] text-[#9A9AA8] space-y-1">
                          <span>Title</span>
                          <input
                            type="text"
                            value={p.title || ""}
                            onChange={(e) =>
                              patchScene(index, (s) => ({
                                ...s,
                                props: { ...s.props, title: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2 py-1 text-xs text-white"
                          />
                        </label>
                        <label className="text-[11px] text-[#9A9AA8] space-y-1">
                          <span>URL</span>
                          <input
                            type="text"
                            value={p.url || ""}
                            onChange={(e) =>
                              patchScene(index, (s) => ({
                                ...s,
                                props: { ...s.props, url: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2 py-1 text-xs text-white"
                          />
                        </label>
                      </div>
                      <label className="block text-[11px] text-[#9A9AA8] space-y-1">
                        <span>CTA Label</span>
                        <input
                          type="text"
                          value={p.ctaLabel || ""}
                          onChange={(e) =>
                            patchScene(index, (s) => ({
                              ...s,
                              props: { ...s.props, ctaLabel: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2 py-1 text-xs text-white"
                        />
                      </label>
                      <label className="block text-[11px] text-[#9A9AA8] space-y-1">
                        <span>Stat Pills (format: value:label, comma-separated)</span>
                        <input
                          type="text"
                          value={(p.statPills || [])
                            .map((sp: any) => `${sp.value}:${sp.label}`)
                            .join(", ")}
                          onChange={(e) => {
                            const statPills = e.target.value
                              .split(",")
                              .map((part) => part.trim())
                              .filter(Boolean)
                              .map((part) => {
                                const [value, ...rest] = part.split(":");
                                return {
                                  value: (value || "").trim(),
                                  label: rest.join(":").trim() || "metric",
                                };
                              });
                            patchScene(index, (s) => ({
                              ...s,
                              props: { ...s.props, statPills },
                            }));
                          }}
                          className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2 py-1 text-xs text-white"
                        />
                      </label>
                    </div>
                  )}

                  {scene.kind === "terminal_command_card" && (
                    <div className="space-y-2">
                      <label className="block text-[11px] text-[#9A9AA8] space-y-1">
                        <span>Command Prompt</span>
                        <input
                          type="text"
                          value={p.prompt || ""}
                          onChange={(e) =>
                            patchScene(index, (s) => ({
                              ...s,
                              props: { ...s.props, prompt: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2 py-1 text-xs text-white font-mono-code"
                        />
                      </label>
                      <label className="block text-[11px] text-[#9A9AA8] space-y-1">
                        <span>Log Lines (one per line)</span>
                        <textarea
                          rows={3}
                          value={(p.logLines || []).join("\n")}
                          onChange={(e) =>
                            patchScene(index, (s) => ({
                              ...s,
                              props: {
                                ...s.props,
                                logLines: e.target.value.split("\n"),
                              },
                            }))
                          }
                          className="w-full rounded-lg border border-[#282836] bg-[#161620] p-2 text-xs text-white font-mono-code"
                        />
                      </label>
                    </div>
                  )}

                  {scene.kind === "checklist_progress_card" && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-3 gap-2">
                        <label className="col-span-2 text-[11px] text-[#9A9AA8] space-y-1">
                          <span>Title</span>
                          <input
                            type="text"
                            value={p.title || ""}
                            onChange={(e) =>
                              patchScene(index, (s) => ({
                                ...s,
                                props: { ...s.props, title: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2 py-1 text-xs text-white"
                          />
                        </label>
                        <label className="text-[11px] text-[#9A9AA8] space-y-1">
                          <span>Progress %</span>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={p.progressPct ?? 100}
                            onChange={(e) =>
                              patchScene(index, (s) => ({
                                ...s,
                                props: { ...s.props, progressPct: Number(e.target.value) },
                              }))
                            }
                            className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2 py-1 text-xs text-white"
                          />
                        </label>
                      </div>
                      <label className="block text-[11px] text-[#9A9AA8] space-y-1">
                        <span>Rows (format: Label:Count per line)</span>
                        <textarea
                          rows={3}
                          value={(p.rows || [])
                            .map((r: any) => `${r.label}${r.count != null ? `:${r.count}` : ""}`)
                            .join("\n")}
                          onChange={(e) => {
                            const rows = e.target.value
                              .split("\n")
                              .filter((l) => l.trim())
                              .map((l) => {
                                const [label, cnt] = l.split(":");
                                return {
                                  label: label.trim(),
                                  done: true,
                                  count: cnt !== undefined && cnt.trim() !== "" ? Number(cnt) : undefined,
                                };
                              });
                            patchScene(index, (s) => ({
                              ...s,
                              props: { ...s.props, rows },
                            }));
                          }}
                          className="w-full rounded-lg border border-[#282836] bg-[#161620] p-2 text-xs text-white"
                        />
                      </label>
                    </div>
                  )}

                  {scene.kind === "showcase_grid_card" && (
                    <div className="space-y-2">
                      <label className="block text-[11px] text-[#9A9AA8] space-y-1">
                        <span>Grid Title</span>
                        <input
                          type="text"
                          value={p.title || ""}
                          onChange={(e) =>
                            patchScene(index, (s) => ({
                              ...s,
                              props: { ...s.props, title: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2 py-1 text-xs text-white"
                        />
                      </label>
                      <label className="block text-[11px] text-[#9A9AA8] space-y-1">
                        <span>Counters (format: Value:Label per line)</span>
                        <textarea
                          rows={3}
                          value={(p.stats || [])
                            .map((st: any) => `${st.value}${st.suffix || ""}:${st.label}`)
                            .join("\n")}
                          onChange={(e) => {
                            const stats = e.target.value
                              .split("\n")
                              .filter((l) => l.trim())
                              .map((l) => {
                                const [valStr, ...rest] = l.split(":");
                                const numMatch = (valStr || "0").match(/^([0-9.]+)(.*)$/);
                                return {
                                  value: Number(numMatch?.[1] || 0),
                                  suffix: (numMatch?.[2] || "").trim(),
                                  label: rest.join(":").trim() || "Metric",
                                };
                              });
                            patchScene(index, (s) => ({
                              ...s,
                              props: { ...s.props, stats },
                            }));
                          }}
                          className="w-full rounded-lg border border-[#282836] bg-[#161620] p-2 text-xs text-white"
                        />
                      </label>
                    </div>
                  )}

                  {scene.kind === "comment_to_dm_card" && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <label className="text-[11px] text-[#9A9AA8] space-y-1">
                          <span>Keyword</span>
                          <input
                            type="text"
                            value={p.keyword || ""}
                            onChange={(e) =>
                              patchScene(index, (s) => ({
                                ...s,
                                props: { ...s.props, keyword: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2 py-1 text-xs text-white"
                          />
                        </label>
                        <label className="text-[11px] text-[#9A9AA8] space-y-1">
                          <span>Handle</span>
                          <input
                            type="text"
                            value={p.handle || ""}
                            onChange={(e) =>
                              patchScene(index, (s) => ({
                                ...s,
                                props: { ...s.props, handle: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2 py-1 text-xs text-white"
                          />
                        </label>
                      </div>
                      <label className="block text-[11px] text-[#9A9AA8] space-y-1">
                        <span>Prompt</span>
                        <input
                          type="text"
                          value={p.prompt || ""}
                          onChange={(e) =>
                            patchScene(index, (s) => ({
                              ...s,
                              props: { ...s.props, prompt: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2 py-1 text-xs text-white"
                        />
                      </label>
                      <label className="block text-[11px] text-[#9A9AA8] space-y-1">
                        <span>DM Unlock Text</span>
                        <input
                          type="text"
                          value={p.dmText || ""}
                          onChange={(e) =>
                            patchScene(index, (s) => ({
                              ...s,
                              props: { ...s.props, dmText: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-[#282836] bg-[#161620] px-2 py-1 text-xs text-white"
                        />
                      </label>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
