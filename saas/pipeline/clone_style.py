#!/usr/bin/env python3
"""Clone visual palette, layout archetype, caption style, and pacing cadence from a reference video."""

import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
import av
import cv2
import numpy as np


def rgb_to_hex(rgb) -> str:
    r, g, b = [max(0, min(255, int(round(x)))) for x in rgb]
    return f"#{r:02X}{g:02X}{b:02X}"


def download_or_resolve(source: str, work_dir: str) -> str:
    if os.path.exists(source):
        return os.path.abspath(source)
    if source.startswith("/") or not re.match(r"^https?://", source.strip(), re.I):
        raise FileNotFoundError(f"Local reference file not found: {source}")

    out_tpl = os.path.join(work_dir, "ref_video.%(ext)s")
    cmd = [
        sys.executable,
        "-m",
        "yt_dlp",
        "--no-playlist",
        "-f",
        "bv*[height<=1280][ext=mp4]+ba[ext=m4a]/b[ext=mp4]/b",
        "--merge-output-format",
        "mp4",
        "-o",
        out_tpl,
        source,
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
    if res.returncode != 0:
        raise RuntimeError(f"Failed to download reference URL: {res.stderr.strip()}")

    for fn in sorted(os.listdir(work_dir)):
        if fn.startswith("ref_video."):
            return os.path.join(work_dir, fn)
    raise FileNotFoundError("Downloaded reference video file not found")


def extract_vivid_accents(frames_bgr: list, is_dark: bool) -> tuple[str, str]:
    stack_bgr = np.concatenate([f.reshape(-1, 3) for f in frames_bgr], axis=0)
    stack_rgb = stack_bgr[:, ::-1]
    stack_hsv = cv2.cvtColor(stack_bgr.reshape(1, -1, 3), cv2.COLOR_BGR2HSV).reshape(-1, 3)

    # First pass: pure graphic accents (high saturation so tan/skin/furniture don't win)
    pure_mask = (stack_hsv[:, 1] > 145) & (stack_hsv[:, 2] > 105)
    # Exclude skin/brownish warm low-saturation band if plenty of vivid graphic colors exist
    pure_hues = stack_hsv[pure_mask][:, 0]
    non_brown = pure_mask.copy()
    if np.sum(pure_mask & ((stack_hsv[:, 0] < 8) | (stack_hsv[:, 0] > 22))) > 40:
        non_brown = pure_mask & ((stack_hsv[:, 0] < 8) | (stack_hsv[:, 0] > 22))

    mask = non_brown if np.sum(non_brown) > 40 else (
        pure_mask if np.sum(pure_mask) > 40 else ((stack_hsv[:, 1] > 95) & (stack_hsv[:, 2] > 80))
    )

    vivid_rgb = stack_rgb[mask]
    if len(vivid_rgb) > 30:
        hues = stack_hsv[mask][:, 0]
        hist_hue, edges = np.histogram(hues, bins=18, range=(0, 180))
        top_bins = np.argsort(hist_hue)[::-1]
        b0 = top_bins[0]
        m0 = (hues >= edges[b0]) & (hues <= edges[b0 + 1])
        accent_rgb = np.median(vivid_rgb[m0], axis=0)

        sec_rgb = np.array([75, 75, 255])
        for b in top_bins[1:]:
            if abs(int(b) - int(b0)) >= 3 and hist_hue[b] > 10:
                mb = (hues >= edges[b]) & (hues <= edges[b + 1])
                sec_rgb = np.median(vivid_rgb[mb], axis=0)
                break
    else:
        accent_rgb = np.array([250, 204, 21]) if is_dark else np.array([224, 36, 52])
        sec_rgb = np.array([75, 75, 255])

    return rgb_to_hex(accent_rgb), rgb_to_hex(sec_rgb)


def analyze_reference(video_path: str) -> dict:
    with av.open(video_path) as container:
        vs = container.streams.video[0]
        duration = float(container.duration / av.time_base) if container.duration else 10.0
        duration = max(2.0, duration)

        sample_count = min(48, max(12, int(duration * 2)))
        times = [duration * (i + 0.25) / sample_count for i in range(sample_count)]

        frames_bgr = []
        for t in times:
            container.seek(int(t * av.time_base), any_frame=False, backward=True)
            for frame in container.decode(video=0):
                if float(frame.pts * vs.time_base) >= t or not frames_bgr:
                    img = frame.to_ndarray(format="bgr24")
                    img_sm = cv2.resize(img, (180, 320), interpolation=cv2.INTER_AREA)
                    frames_bgr.append(img_sm)
                    break

    if not frames_bgr:
        raise RuntimeError("Could not decode frames from reference video")

    # 1. Cut & layout-switch detection
    hists = []
    grays = []
    for f in frames_bgr:
        hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV)
        hist = cv2.calcHist([hsv], [0, 1], None, [16, 16], [0, 180, 0, 256])
        cv2.normalize(hist, hist)
        hists.append(hist)
        grays.append(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.float32))

    cuts = 0
    for i in range(1, len(hists)):
        corr = cv2.compareHist(hists[i - 1], hists[i], cv2.HISTCMP_CORREL)
        mae = float(np.mean(np.abs(grays[i] - grays[i - 1])))
        if corr < 0.84 or mae > 16.0:
            cuts += 1

    cuts_per_min = (cuts / max(1.0, duration)) * 60.0
    avg_cut_sec = round(max(2.4, min(6.0, duration / max(2, cuts + 1))), 2)

    # 2. Structural Layout & Studio Signals
    subset = frames_bgr[:: max(1, len(frames_bgr) // 14)]
    gray_all = np.concatenate([cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).reshape(-1) for f in subset])
    bright_white_ratio = float(np.mean(gray_all > 215))

    upper_bgr = np.concatenate([f[:90, :].reshape(-1, 3) for f in subset], axis=0)
    upper_luma = float(np.mean(cv2.cvtColor(upper_bgr.reshape(1, -1, 3), cv2.COLOR_BGR2GRAY)))

    # Bottom pill/card box edge density (distinguishes boxed white captions vs bare studio floor)
    bottom_edges = []
    mid_ui_edges = []
    for f in subset:
        g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
        edges = cv2.Canny(g, 50, 140)
        bottom_edges.append(np.mean(edges[265:305, 18:162] > 0))
        mid_ui_edges.append(np.mean(edges[75:235, 18:162] > 0))
    bottom_edge_density = float(np.mean(bottom_edges))
    mid_edge_density = float(np.mean(mid_ui_edges))

    is_dark = upper_luma < 95.0 and bright_white_ratio < 0.25
    accent_hex, secondary_hex = extract_vivid_accents(subset, is_dark)

    # 3. Archetype + Reference Caption Style Classification
    has_halftone_ring = False
    if not is_dark and bright_white_ratio >= 0.45:
        # AQO7Ma (UI explainer with white cards + bottom white pill text) vs AQOOYA (white studio + halftone + floating mixed top captions)
        if bottom_edge_density > 0.045 and mid_edge_density > 0.065:
            layout_archetype = "studio-card-explainer"
            framing_mode = "split-broll"
            caption_style = "light-pill"
            caption_placement = "bottom"
            caption_theme = "light-pill"
            show_top_progress = True
            transition_style = "flash-cut"
        elif duration <= 22.0 or bottom_edge_density <= 0.045:
            layout_archetype = "layercut-halftone"
            framing_mode = "studio-blend"
            caption_style = "floating-mixed"
            caption_placement = "above-head"
            caption_theme = "floating"
            has_halftone_ring = True
            show_top_progress = False
            transition_style = "halftone-dots"
        else:
            layout_archetype = "studio-minimal-zoom"
            framing_mode = "studio-blend"
            caption_style = "kinetic-word-pop"
            caption_placement = "bottom"
            caption_theme = "dark-pill"
            show_top_progress = False
            transition_style = "halftone-dots"
    elif not is_dark and bright_white_ratio >= 0.30:
        layout_archetype = "studio-minimal-zoom"
        framing_mode = "studio-blend"
        caption_style = "kinetic-word-pop"
        caption_placement = "bottom"
        caption_theme = "dark-pill"
        show_top_progress = False
        transition_style = "whip-streak"
    else:
        layout_archetype = "kinetic-video-overlay"
        framing_mode = "full-overlay"
        caption_style = "kinetic-word-pop"
        caption_placement = "bottom"
        caption_theme = "dark-pill"
        show_top_progress = False
        transition_style = "whip-streak"

    if is_dark:
        bg_top, bg_bottom = "#0D0E14", "#171923"
        ink, ink_muted = "#F8FAFC", "#94A3B8"
        surface = "rgba(255, 255, 255, 0.12)"
    else:
        bg_top, bg_bottom = "#F8F8FA", "#E6E8EE"
        ink, ink_muted = "#141416", "#555866"
        surface = (
            "#FFFFFF" if layout_archetype == "studio-card-explainer" else "rgba(20, 20, 24, 0.90)"
        )

    return {
        "sourceName": os.path.basename(video_path),
        "durationSec": round(duration, 2),
        "avgCutSec": avg_cut_sec,
        "cutsPerMin": round(cuts_per_min, 1),
        "layoutArchetype": layout_archetype,
        "framingMode": framing_mode,
        "transitionStyle": transition_style,
        "hasHalftoneRing": has_halftone_ring,
        "showTopProgress": show_top_progress,
        "captionStyle": caption_style,
        "captionPlacement": caption_placement,
        "captionTheme": caption_theme,
        "captionFontSize": 48 if caption_style in ("floating-mixed", "kinetic-word-pop") else 38,
        "captionBottomPx": 150,
        "theme": {
            "id": "cloned-style",
            "name": "Cloned Style",
            "bgTop": bg_top,
            "bgBottom": bg_bottom,
            "surface": surface,
            "ink": ink,
            "inkMuted": ink_muted,
            "accent": accent_hex,
            "secondaryAccent": secondary_hex,
            "isDark": is_dark,
        },
        "paletteSamples": [bg_top, accent_hex, secondary_hex, ink],
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", required=True, help="Reference video URL or local path")
    ap.add_argument("--out", required=True, help="Output cloned style JSON path")
    args = ap.parse_args()

    with tempfile.TemporaryDirectory(prefix="clone_ref_") as tmp:
        video_path = download_or_resolve(args.source, tmp)
        profile = analyze_reference(video_path)

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(profile, f, indent=2)
    print(json.dumps(profile))


if __name__ == "__main__":
    main()
