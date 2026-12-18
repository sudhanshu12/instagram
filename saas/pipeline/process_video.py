#!/usr/bin/env python3
"""Smart auto-transcription (English & Roman Hinglish), rotation-aware framing, and AI visual beat planning."""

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

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ai_director import generate_ai_edit_plan

STOPWORDS = {
    "the", "and", "that", "this", "these", "those", "with", "for", "are", "you", "your",
    "have", "has", "from", "they", "what", "whats", "when", "where", "which", "will", "would",
    "could", "should", "just", "then", "than", "also", "even", "very", "more", "some", "any",
    "of", "in", "on", "at", "by", "to", "go", "going", "without", "getting", "is", "it", "be",
    "we", "or", "as", "an", "so", "make", "made", "used", "here", "most", "into", "own",
    "only", "tell", "told", "asking", "about", "guys", "hey", "hello", "hi", "ok", "okay",
    "yeah", "yes", "now", "today", "todays", "today's", "video", "lets", "let's", "people",
    "sending", "live", "come", "comes", "want", "wants", "need", "needs", "able",
    "mere", "aap", "aapka", "aapko", "aapne", "aapke", "toh", "hai", "hain", "aur", "par",
    "nahi", "kya", "woh", "yeh", "mein", "main", "kar", "karo", "karna", "karke", "kiye",
    "ke", "ki", "ka", "ko", "se", "ek", "ho", "hote", "hota", "hoon", "apne", "apni",
    "uske", "iske", "bhi", "kuch", "jab", "tab", "phir", "fir", "liye", "dosto", "aaj",
    "yahan", "wahan", "sab", "sa", "tak", "hata", "diye", "diya", "lekar", "aaya", "baat",
}

BUILTIN_PRESETS = {
    "studio-director": {
        "id": "studio-director",
        "name": "Studio Director",
        "bgTop": "#FFFFFF",
        "bgBottom": "#E3E6EE",
        "surface": "#FFFFFF",
        "ink": "#111827",
        "inkMuted": "#6B7280",
        "accent": "#22C55E",
        "secondaryAccent": "#3B82F6",
        "isDark": False,
    },
    "layercut-silver": {
        "id": "layercut-silver",
        "name": "Layercut Silver",
        "bgTop": "#F8F8FA",
        "bgBottom": "#E3E5EA",
        "surface": "rgba(22, 23, 28, 0.90)",
        "ink": "#121318",
        "inkMuted": "#555966",
        "accent": "#4B4BFF",
        "secondaryAccent": "#D4D7E2",
        "isDark": False,
    },
    "layercut-gold": {
        "id": "layercut-gold",
        "name": "Layercut Gold",
        "bgTop": "#FAF8F2",
        "bgBottom": "#E7E1D3",
        "surface": "rgba(20, 20, 22, 0.92)",
        "ink": "#141416",
        "inkMuted": "#5C584F",
        "accent": "#FACC15",
        "secondaryAccent": "#F59E0B",
        "isDark": False,
    },
    "layercut-blue": {
        "id": "layercut-blue",
        "name": "Layercut Blue",
        "bgTop": "#0B0E17",
        "bgBottom": "#141B2D",
        "surface": "rgba(255, 255, 255, 0.10)",
        "ink": "#F8FAFC",
        "inkMuted": "#94A3B8",
        "accent": "#38BDF8",
        "secondaryAccent": "#4B4BFF",
        "isDark": True,
    },
    "viral-crimson": {
        "id": "viral-crimson",
        "name": "Viral Crimson",
        "bgTop": "#FAFAFA",
        "bgBottom": "#E7E7E7",
        "surface": "rgba(22, 22, 24, 0.90)",
        "ink": "#141414",
        "inkMuted": "#555555",
        "accent": "#D81921",
        "secondaryAccent": "#EC2B88",
        "isDark": False,
    },
}

CONSONANTS = {
    "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ng",
    "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "ny",
    "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n",
    "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
    "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m",
    "य": "y", "र": "r", "ल": "l", "व": "v", "श": "sh",
    "ष": "sh", "स": "s", "ह": "h",
    "क़": "q", "ख़": "kh", "ग़": "gh", "ज़": "z", "ड़": "d", "ढ़": "dh", "फ़": "f",
    "\u0958": "q", "\u0959": "kh", "\u095a": "gh", "\u095b": "z", "\u095c": "d", "\u095d": "dh", "\u095e": "f", "\u095f": "y",
    "ळ": "l",
}
INDEP_VOWELS = {
    "अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo",
    "ऋ": "ri", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au",
    "ऑ": "o", "ऍ": "e",
}
MATRAS = {
    "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u",
    "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au",
    "ॉ": "o", "ॅ": "a",
}
HINGLISH_FIXES = {
    "mainne": "maine", "apanee": "apni", "apani": "apni", "apane": "aapne", "aapane": "aapne",
    "aapake": "aapke", "doosto": "dosto", "dostoo": "dosto", "dusto": "dosto", "doston": "dosto",
    "bepsaait": "website", "bepsait": "website", "vebsaait": "website", "vebsait": "website", "vebasait": "website",
    "anteks": "index", "antex": "index", "indeks": "index", "indeksa": "index",
    "prejis": "pages", "pejis": "pages", "pejisa": "pages",
    "vidiyo": "video", "veediyo": "video", "bataunga": "bataunga", "batahunga": "bataunga",
    "veriphikeshan": "verification", "veriphikeshana": "verification", "ekaunt": "account", "akaunt": "account",
    "join": "join", "joinn": "join", "bed": "wait", "list": "list", "lista": "list",
    "stat": "stuck", "stak": "stuck", "staka": "stuck",
    "phadavata": "fatafat", "phadavat": "fatafat", "phataaphat": "fatafat", "phataphat": "fatafat",
    "bhej": "bhej", "raha": "raha", "agar": "agar", "kaise": "kaise",
    "kyuki": "kyunki", "kyunki": "kyunki", "kynki": "kyunki",
    "baata": "baat", "bate": "baatein", "baate": "baatein", "baten": "baatein",
    "savala": "sawaal", "saval": "sawaal", "sawal": "sawaal", "akhasar": "aksar", "akasar": "aksar",
    "bachchaa": "bachcha", "bachcho": "bachchon", "bachchho": "bachchon",
    "paapaa": "papa", "paabhaa": "papa", "pabhaa": "papa", "pabha": "papa", "bapa": "papa",
    "yahaa": "yahan", "yahaan": "yahan", "wahaa": "wahan", "wahaan": "wahan",
    "hameshaa": "hamesha", "darika": "tarika", "tareekaa": "tarika", "aasan": "aasaan",
    "bahala": "pehla", "pahala": "pehla", "tusra": "doosra", "dusra": "doosra",
    "tisra": "teesra", "teesara": "teesra",
    "sahaph": "sirf", "sahf": "sirf", "seph": "sirf", "sirph": "sirf", "paad": "paas",
    "chodi": "chhoti", "choti": "chhoti", "chhotee": "chhoti", "jeet": "jeet", "jit": "jeet",
    "jata": "chahta", "chata": "chahta", "chahata": "chahta",
    "pooshta": "poochhna", "pusht": "poochhna", "pushda": "poochhna",
    "rehete": "rehte", "rahadet": "rehte", "bagdet": "rehte", "rahat": "rehte", "rahate": "rehte",
    "abshchan": "options", "akshana": "options", "akshan": "options", "aukshan": "options",
    "aapshan": "options", "aapshana": "options", "opshan": "options",
    "hun": "hoon", "hu": "hoon", "men": "mein", "me": "mein", "hain": "hain", "to": "toh",
    "fer": "phir", "fir": "phir", "pharak": "farq", "farak": "farq",
    "nakata": "lagta", "nakt": "lagta", "chupani": "chhupane", "chhupani": "chhupane",
    "sher": "share", "lainga": "line", "laing": "line", "phon": "phone", "fon": "phone",
    "betaa": "beta", "bhita": "beta", "saath": "saath", "jaat": "saath", "sath": "saath",
    "moose": "Muse", "muj": "Muse", "muja": "Muse",
}
HINGLISH_PHRASE_FIXES = [
    (r"\btha\s+kocha\b|\bkocha\b|\bkahuchha\b", "pahuncha"),
    (r"\blitar\s+ke\b|\bli[dt]ar\s+ke\b|\ble\s+le\s+darage\b|\ble\s+darage\b", "lekar"),
    (r"\bsab\s+tarika\b|\bsab\s+darika\b|\bsa\s+tarika\b", "sa tarika"),
    (r"\blega\s+ata\b|\bleg\s+aata\b|\blike\s+aata\b", "leke aata"),
    (r"\bkab\s+vo\b|\bkam\s+vo\b", "kam ho"),
    (r"\bfon\s+tarakke\b|\bfon\s+rake\b|\bphon\s+rakke\b|\bphon\s+rakhake\b", "phone rakh ke"),
    (r"\bbaad\s+seph\s+to\b|\bpaas\s+seph\s+do\b|\bpaas\s+sirf\s+do\b", "paas sirf do"),
    (r"\bjoint\s+rate\s+list\b|\bjoin\s+bed\s+list\b|\bjoin\s+wait\s+list\b", "Join Waitlist"),
    (r"\bjoint\s+rate\b|\bjoin\s+bed\b", "join wait"),
    (r"\bmoos\b|\bmoose\b|\bmuja\b", "Muse"),
    (r"\bMuse\s*-+\s*account\b|\bMuse\s+ekaunt\b", "Muse account"),
    (r"\bvida\s+rahi\s+verification\b", "without age verification"),
    (r"\blets\s+go\s+to\s+do\s+screen\b|\blets\s+go\s+toh\s+do\s+screen\b", "let's go to the screen"),
    (r"\bbata\s+hunga\b", "bataunga"),
    (r"\bdo\s+screen\b", "the screen"),
]
NASALS = {"ं", "ँ"}
VIRAMA = "्"
NUKTA = "़"
DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")


def devanagari_word_to_hinglish(word: str) -> str:
    if not DEVANAGARI_RE.search(word):
        return word

    out = []
    i = 0
    chars = list(word)
    n = len(chars)
    while i < n:
        ch = chars[i]
        if ch == "।":
            out.append(".")
            i += 1
            continue
        if not ("\u0900" <= ch <= "\u097F"):
            out.append(ch)
            i += 1
            continue

        pair = ch + (chars[i + 1] if i + 1 < n and chars[i + 1] == NUKTA else "")
        if len(pair) == 2 and pair in CONSONANTS:
            c_rom = CONSONANTS[pair]
            i += 2
        elif ch in CONSONANTS:
            c_rom = CONSONANTS[ch]
            i += 1
        elif ch in INDEP_VOWELS:
            out.append(INDEP_VOWELS[ch])
            i += 1
            continue
        elif ch in NASALS:
            out.append("n")
            i += 1
            continue
        elif ch == "ः":
            out.append("h")
            i += 1
            continue
        else:
            i += 1
            continue

        out.append(c_rom)
        if i < n and chars[i] == VIRAMA:
            i += 1
            continue
        if i < n and chars[i] in MATRAS:
            out.append(MATRAS[chars[i]])
            i += 1
            if i < n and chars[i] in NASALS:
                out.append("n")
                i += 1
            continue

        has_next_dev = i < n and ("\u0900" <= chars[i] <= "\u097F")
        if has_next_dev and chars[i] not in NASALS:
            out.append("a")
        elif i < n and chars[i] in NASALS:
            nxt = chars[i + 1] if i + 1 < n else ""
            out.append("an" if nxt not in ("प", "फ", "ब", "भ", "म") else "am")
            i += 1

    return "".join(out)


def to_roman_hinglish(text: str) -> str:
    if not text:
        return ""
    has_dev = bool(DEVANAGARI_RE.search(text))
    if has_dev:
        words = [devanagari_word_to_hinglish(w) for w in text.split()]
        fixed_words = []
        for tok in words:
            m_p = re.match(r"^([^A-Za-z0-9]*)([A-Za-z0-9']+)([^A-Za-z0-9]*)$", tok)
            if m_p:
                pre, core, post = m_p.groups()
                repl = HINGLISH_FIXES.get(core.lower())
                fixed_words.append(f"{pre}{repl if repl else core}{post}")
            else:
                fixed_words.append(tok)
        text = " ".join(fixed_words)
    cleaned = re.sub(r"[^A-Za-z0-9\s.,!?;:\"'()\-/&+%$#@]", "", text)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if not re.search(r"[A-Za-z0-9]", cleaned):
        return ""
    return cleaned


def apply_hinglish_phrase_fixes(text: str) -> str:
    out = text
    for pat, rep in HINGLISH_PHRASE_FIXES:
        out = re.sub(pat, rep, out, flags=re.IGNORECASE)
    return out


def probe_video(path: str) -> dict:
    with av.open(path) as c:
        vs = c.streams.video[0]
        dur = float(c.duration / av.time_base) if c.duration else 10.0
        return {
            "width": vs.width,
            "height": vs.height,
            "fps": 30,
            "durationSec": round(dur, 3),
        }


def get_display_rotation(vs, video_path: str | None = None) -> int:
    rot = 0
    try:
        for sd in getattr(vs, "side_data", []) or []:
            if "DISPLAY" in str(sd.type).upper() or hasattr(sd, "rotation"):
                r = getattr(sd, "rotation", None)
                if r is not None:
                    rot = int(round(float(r))) % 360
    except Exception:
        pass
    try:
        if "rotate" in (vs.metadata or {}):
            rot = int(round(float(vs.metadata["rotate"]))) % 360
    except Exception:
        pass
    if rot == 0 and video_path:
        ffprobe_bin = "/Volumes/Storage/reels/remotion/node_modules/@remotion/compositor-darwin-arm64/ffprobe"
        if os.path.exists(ffprobe_bin):
            try:
                env = os.environ.copy()
                env["DYLD_LIBRARY_PATH"] = os.path.dirname(ffprobe_bin)
                res = subprocess.run(
                    [ffprobe_bin, "-v", "quiet", "-print_format", "json", "-show_streams", video_path],
                    env=env,
                    capture_output=True,
                    text=True,
                    timeout=10,
                )
                if res.returncode == 0:
                    info = json.loads(res.stdout)
                    for st in info.get("streams") or []:
                        if st.get("codec_type") != "video":
                            continue
                        for sd in st.get("side_data_list") or []:
                            if sd.get("rotation") is not None:
                                rot = int(round(float(sd["rotation"]))) % 360
                                return rot
            except Exception:
                pass
    return rot


def apply_rotation_bgr(bgr: np.ndarray, rot: int) -> np.ndarray:
    # QuickTime rotation metadata is counter-clockwise degrees needed to display upright
    if rot in (90, -270):
        return cv2.rotate(bgr, cv2.ROTATE_90_COUNTERCLOCKWISE)
    if rot in (270, -90):
        return cv2.rotate(bgr, cv2.ROTATE_90_CLOCKWISE)
    if rot in (180, -180):
        return cv2.rotate(bgr, cv2.ROTATE_180)
    return bgr


def detect_head_top_ratio(path: str, duration: float) -> float:
    cascade_path = os.path.join(cv2.data.haarcascades, "haarcascade_frontalface_default.xml")
    detector = cv2.CascadeClassifier(cascade_path)
    ratios = []

    with av.open(path) as c:
        vs = c.streams.video[0]
        rot = get_display_rotation(vs, path)
        for i in range(6):
            t = duration * (i + 0.5) / 6.0
            c.seek(int(t * av.time_base), any_frame=False, backward=True)
            for frame in c.decode(video=0):
                if float(frame.pts * vs.time_base) >= t or True:
                    bgr = apply_rotation_bgr(frame.to_ndarray(format="bgr24"), rot)
                    h, _w = bgr.shape[:2]
                    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
                    faces = detector.detectMultiScale(gray, 1.12, 4, minSize=(48, 48))
                    if len(faces) > 0:
                        _fx, fy, _fw, fh = max(faces, key=lambda r: r[2] * r[3])
                        crown_y = max(0.0, fy - 0.35 * fh)
                        ratios.append(crown_y / float(h))
                    break

    if not ratios:
        return 0.34
    med = float(np.median(ratios))
    return round(max(0.16, min(0.55, med)), 3)


def analyze_video_timeline(path: str, duration: float) -> list[dict]:
    """Scan frames across the video to detect letterbox bounds and speaker vs screen-recording chunks."""
    detector_default = cv2.CascadeClassifier(
        os.path.join(cv2.data.haarcascades, "haarcascade_frontalface_default.xml")
    )
    detector_alt = cv2.CascadeClassifier(
        os.path.join(cv2.data.haarcascades, "haarcascade_frontalface_alt2.xml")
    )

    step = 1.5 if duration > 25.0 else 1.0
    sample_times = []
    t = 0.25
    while t < max(0.5, duration - 0.1):
        sample_times.append(round(t, 2))
        t += step
    if not sample_times:
        sample_times = [0.1]

    samples = []
    with av.open(path) as c:
        vs = c.streams.video[0]
        rot = get_display_rotation(vs, path)
        for st in sample_times:
            c.seek(int(max(0.0, st) * av.time_base), any_frame=False, backward=True)
            chosen_frame = None
            for frame in c.decode(video=0):
                chosen_frame = frame
                f_pts = float(frame.pts * vs.time_base) if frame.pts is not None else st
                if f_pts >= st - 0.15:
                    break
            if chosen_frame is not None:
                bgr = apply_rotation_bgr(chosen_frame.to_ndarray(format="bgr24"), rot)
                h, w = bgr.shape[:2]
                # 480px width detects faces reliably even on 4K landscape shots while staying fast
                scale_w = 480
                scale_h = max(120, int(round(h * scale_w / max(1, w))))
                sm = cv2.resize(bgr, (scale_w, scale_h), interpolation=cv2.INTER_AREA)

                row_mean = sm.mean(axis=(1, 2))
                col_mean = sm.mean(axis=(0, 2))
                active_rows = np.where(row_mean > 14.0)[0]
                active_cols = np.where(col_mean > 14.0)[0]
                y0 = int(active_rows[0]) if len(active_rows) > 8 else 0
                y1 = int(active_rows[-1]) + 1 if len(active_rows) > 8 else scale_h
                x0 = int(active_cols[0]) if len(active_cols) > 8 else 0
                x1 = int(active_cols[-1]) + 1 if len(active_cols) > 8 else scale_w

                roi = sm[y0:y1, x0:x1]
                hsv = cv2.cvtColor(roi, cv2.COLOR_BGR2HSV)
                gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
                # Screen recordings have large monochrome light/dark UI surfaces + crisp edges and ZERO visible face
                white_frac = float(((hsv[:, :, 1] < 28) & (hsv[:, :, 2] > 205)).mean())
                dark_ui_frac = float(((hsv[:, :, 1] < 40) & (hsv[:, :, 2] < 45)).mean())
                edges = cv2.Canny(gray, 75, 170)
                sharp_edge_density = float(np.mean(edges > 0))
                f1 = detector_default.detectMultiScale(gray, 1.1, 3, minSize=(20, 20))
                f2 = detector_alt.detectMultiScale(gray, 1.1, 3, minSize=(20, 20)) if len(f1) == 0 else ()
                has_face = (len(f1) > 0) or (len(f2) > 0)

                top_ratio = y0 / float(scale_h)
                crop_h = (y1 - y0) / float(scale_h)
                is_letterboxed_screen = (top_ratio >= 0.12) and (0.28 <= crop_h <= 0.58)
                is_screen = (not has_face) and (
                    white_frac >= 0.11
                    or dark_ui_frac >= 0.25
                    or (white_frac >= 0.05 and sharp_edge_density >= 0.07)
                    or (is_letterboxed_screen and (white_frac >= 0.06 or dark_ui_frac >= 0.12))
                )

                crop = {
                    "topRatio": round(y0 / float(scale_h), 3),
                    "heightRatio": round(max(0.18, (y1 - y0) / float(scale_h)), 3),
                    "leftRatio": round(x0 / float(scale_w), 3),
                    "widthRatio": round(max(0.25, (x1 - x0) / float(scale_w)), 3),
                }
                samples.append({
                    "t": st,
                    "contentType": "screen" if is_screen else "speaker",
                    "crop": crop,
                })

    if not samples:
        return [{
            "startSec": 0.0,
            "endSec": round(duration, 3),
            "contentType": "speaker",
            "activeCrop": {"topRatio": 0.0, "heightRatio": 1.0, "leftRatio": 0.0, "widthRatio": 1.0},
        }]

    # Coalesce consecutive same-type samples into contiguous source chunks
    chunks = []
    cur_start = 0.0
    cur_type = samples[0]["contentType"]
    cur_crops = [samples[0]["crop"]]

    for idx in range(1, len(samples)):
        s = samples[idx]
        if s["contentType"] != cur_type:
            boundary = round((samples[idx - 1]["t"] + s["t"]) / 2.0, 3)
            med_crop = {
                k: round(float(np.median([c[k] for c in cur_crops])), 3)
                for k in ("topRatio", "heightRatio", "leftRatio", "widthRatio")
            }
            chunks.append({
                "startSec": round(cur_start, 3),
                "endSec": boundary,
                "contentType": cur_type,
                "activeCrop": med_crop,
            })
            cur_start = boundary
            cur_type = s["contentType"]
            cur_crops = [s["crop"]]
        else:
            cur_crops.append(s["crop"])

    med_crop = {
        k: round(float(np.median([c[k] for c in cur_crops])), 3)
        for k in ("topRatio", "heightRatio", "leftRatio", "widthRatio")
    }
    chunks.append({
        "startSec": round(cur_start, 3),
        "endSec": round(duration, 3),
        "contentType": cur_type,
        "activeCrop": med_crop,
    })

    # Absorb tiny <1.4s flickers into neighbors to prevent jarring flashes
    smoothed = []
    for ch in chunks:
        if smoothed and (ch["endSec"] - ch["startSec"] < 1.4 or ch["contentType"] == smoothed[-1]["contentType"]):
            smoothed[-1]["endSec"] = ch["endSec"]
        else:
            smoothed.append(ch)
    if len(smoothed) >= 2 and smoothed[0]["endSec"] - smoothed[0]["startSec"] < 1.2:
        smoothed[1]["startSec"] = 0.0
        smoothed.pop(0)
    return smoothed


def remap_visual_chunks(source_chunks: list[dict], segments: list[dict]) -> list[dict]:
    """Project source-video visual chunks onto trimmed timeline segments."""
    mapped = []
    for seg in segments:
        s0, s1 = seg["sourceStartSec"], seg["sourceEndSec"]
        t0_base = seg["timelineStartSec"]
        for ch in source_chunks:
            ov0 = max(s0, ch["startSec"])
            ov1 = min(s1, ch["endSec"])
            if ov1 - ov0 < 0.05:
                continue
            mapped.append({
                "startSec": round(t0_base + (ov0 - s0), 3),
                "endSec": round(t0_base + (ov1 - s0), 3),
                "contentType": ch["contentType"],
                "activeCrop": ch["activeCrop"],
            })
    return mapped or source_chunks


def normalize_audio_wav(video_path: str, out_wav: str) -> str:
    ffmpeg_bin = "/Volumes/Storage/reels/remotion/node_modules/@remotion/compositor-darwin-arm64/ffmpeg"
    ffmpeg_dir = os.path.dirname(ffmpeg_bin)
    if os.path.exists(ffmpeg_bin):
        env = os.environ.copy()
        env["DYLD_LIBRARY_PATH"] = ffmpeg_dir
        res = subprocess.run(
            [ffmpeg_bin, "-y", "-i", video_path, "-vn", "-ac", "1", "-ar", "16000", "-af", "loudnorm", out_wav],
            env=env,
            capture_output=True,
            timeout=45,
        )
        if res.returncode == 0 and os.path.exists(out_wav):
            return out_wav
    return video_path


def _extract_words_from_segs(segs) -> tuple[list, float]:
    segs_list = list(segs)
    if not segs_list:
        return [], -99.0
    avg_lp = sum(s.avg_logprob for s in segs_list) / len(segs_list)
    words = []
    for seg in segs_list:
        if getattr(seg, "words", None):
            for w in seg.words:
                raw_tok = w.word.strip()
                txt = to_roman_hinglish(raw_tok)
                if txt:
                    words.append({
                        "word": txt,
                        "raw": raw_tok,
                        "start": round(float(w.start), 3),
                        "end": round(float(w.end), 3),
                    })
        elif seg.text.strip():
            parts_raw = seg.text.strip().split()
            step = (seg.end - seg.start) / max(1, len(parts_raw))
            for idx, r_tok in enumerate(parts_raw):
                txt = to_roman_hinglish(r_tok) or r_tok
                words.append({
                    "word": txt,
                    "raw": r_tok,
                    "start": round(float(seg.start + idx * step), 3),
                    "end": round(float(seg.start + (idx + 1) * step), 3),
                })
    return words, avg_lp


def _probe_mid_clip_hindi(
    model, wav_path: str, tmp_dir: str, pcm_arr: np.ndarray | None
) -> bool:
    """Detect Hinglish videos that open with a 3-5s English hook so Whisper won't translate Hindi into English."""
    if pcm_arr is None or len(pcm_arr) < 16000 * 14:
        return False
    sr = 16000
    start_samp = min(len(pcm_arr) - 16000 * 10, int(sr * 5.0))
    end_samp = min(len(pcm_arr), start_samp + sr * 20)
    if end_samp - start_samp < sr * 8:
        return False
    sample_wav = os.path.join(tmp_dir, "mid_probe.wav")
    try:
        import wave
        pcm_i16 = np.clip(pcm_arr[start_samp:end_samp] * 32768.0, -32768, 32767).astype(np.int16)
        with wave.open(sample_wav, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(sr)
            wf.writeframes(pcm_i16.tobytes())
        segs_hi, _ = model.transcribe(
            sample_wav,
            language="hi",
            beam_size=1,
            vad_filter=False,
            no_speech_threshold=None,
            log_prob_threshold=None,
            word_timestamps=False,
            condition_on_previous_text=False,
        )
        segs_hi_l = list(segs_hi)
        if not segs_hi_l:
            return False
        lp_hi = sum(s.avg_logprob for s in segs_hi_l) / len(segs_hi_l)
        txt_hi = " ".join(s.text for s in segs_hi_l)
        dev_words = sum(1 for w in txt_hi.split() if DEVANAGARI_RE.search(w))
        return lp_hi >= -0.78 and dev_words >= 8
    except Exception:
        return False


def transcribe_words(path: str) -> tuple[list, np.ndarray | None, list]:
    pcm_arr = None
    with tempfile.TemporaryDirectory(prefix="asr_") as tmp:
        wav_path = normalize_audio_wav(path, os.path.join(tmp, "audio.wav"))
        if os.path.exists(wav_path) and wav_path.lower().endswith(".wav"):
            try:
                import wave
                with wave.open(wav_path, "rb") as wf:
                    pcm_arr = (
                        np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32)
                        / 32768.0
                    )
            except Exception:
                pcm_arr = None
        try:
            from faster_whisper import WhisperModel
            try:
                model = WhisperModel(
                    "large-v3-turbo",
                    device="cpu",
                    compute_type="int8",
                    cpu_threads=4,
                    local_files_only=True,
                )
            except Exception:
                model = WhisperModel(
                    "small",
                    device="cpu",
                    compute_type="int8",
                    cpu_threads=4,
                    local_files_only=True,
                )
            segs_auto, info = model.transcribe(
                wav_path,
                beam_size=2,
                vad_filter=False,
                no_speech_threshold=None,
                log_prob_threshold=None,
                word_timestamps=True,
                condition_on_previous_text=False,
            )
            words_auto, lp_auto = _extract_words_from_segs(segs_auto)

            # Re-run with language="hi" if auto picked "en" solely because of a short opening English hook,
            # while preserving the crisp English opening words before the Hindi switch.
            if info.language == "en" and _probe_mid_clip_hindi(model, wav_path, tmp, pcm_arr):
                segs_hi, _ = model.transcribe(
                    wav_path,
                    language="hi",
                    beam_size=2,
                    vad_filter=False,
                    no_speech_threshold=None,
                    log_prob_threshold=None,
                    word_timestamps=True,
                    condition_on_previous_text=False,
                )
                words_hi, lp_hi = _extract_words_from_segs(segs_hi)
                if words_hi and lp_hi >= -0.88:
                    first_hi_start = words_hi[0]["start"]
                    opening_en = [w for w in words_auto if w["end"] <= max(0.0, first_hi_start - 0.1)]
                    words_auto = opening_en + words_hi
                    lp_auto = lp_hi
                    info_lang = "hi"
                else:
                    info_lang = info.language
            else:
                info_lang = info.language

            en_hints = []
            # Re-run explicit English ONLY when auto-detect clearly mis-detected non-English on English audio
            is_likely_garbled = (
                info_lang != "en"
                and (
                    len(words_auto) < 4
                    or lp_auto < -1.12
                    or info_lang in ("ur", "ar", "fa", "ta", "te")
                )
            ) or (lp_auto < -1.2)
            if is_likely_garbled:
                segs_en, _ = model.transcribe(
                    wav_path,
                    language="en",
                    beam_size=3,
                    vad_filter=False,
                    no_speech_threshold=None,
                    log_prob_threshold=None,
                    word_timestamps=True,
                    condition_on_previous_text=False,
                )
                words_en, lp_en = _extract_words_from_segs(segs_en)
                if words_en and (lp_en >= lp_auto + 0.28 or not words_auto):
                    return words_en, pcm_arr, []
            if words_auto:
                return words_auto, pcm_arr, en_hints
        except Exception:
            pass

    import whisper
    m = whisper.load_model("base")
    res = m.transcribe(path, word_timestamps=True, no_speech_threshold=None)
    words = []
    for seg in res.get("segments", []):
        seg_words = seg.get("words") or []
        if seg_words:
            for w in seg_words:
                raw_tok = str(w.get("word", "")).strip()
                txt = to_roman_hinglish(raw_tok)
                if txt or raw_tok:
                    words.append({
                        "word": txt or raw_tok,
                        "raw": raw_tok,
                        "start": round(float(w["start"]), 3),
                        "end": round(float(w["end"]), 3),
                    })
    return words, pcm_arr, []


def _window_is_acoustically_silent(
    pcm: np.ndarray | None, t0: float, t1: float, sr: int = 16000, rms_thresh: float = 0.0085
) -> bool:
    if pcm is None or t1 - t0 < 0.2:
        return True
    i0 = max(0, int((t0 + 0.12) * sr))
    i1 = min(len(pcm), int((t1 - 0.12) * sr))
    if i1 <= i0:
        return True
    seg = pcm[i0:i1]
    # Check 0.25s blocks — only silent if NO block exceeds speech energy threshold
    step = max(1, int(0.25 * sr))
    for k in range(0, len(seg), step):
        blk = seg[k : k + step]
        if len(blk) > 100 and float(np.sqrt(np.mean(blk * blk))) > rms_thresh:
            return False
    return True


def build_segments_and_remap(
    words: list, duration: float, cut_silences: bool, pcm: np.ndarray | None = None
):
    if not cut_silences or not words:
        return (
            [
                {
                    "id": "seg-1",
                    "sourceStartSec": 0.0,
                    "sourceEndSec": round(duration, 3),
                    "timelineStartSec": 0.0,
                    "timelineEndSec": round(duration, 3),
                    "zoom": 1.0,
                }
            ],
            words,
            duration,
        )

    runs = []
    first_start = 0.0 if (words[0]["start"] < 1.1 or not _window_is_acoustically_silent(pcm, 0.0, words[0]["start"])) else max(0.0, words[0]["start"] - 0.28)
    cur_start = first_start
    cur_end = min(duration, words[0]["end"] + 0.28)
    run_words = [words[0]]

    for w in words[1:]:
        prev_raw = str(run_words[-1].get("raw") or run_words[-1]["word"])
        ends_sent = prev_raw.endswith((".", "!", "?", "।"))
        gap = w["start"] - cur_end
        # Only trim a gap when BOTH pause length matches AND WAV acoustic energy confirms dead silence
        candidate_gap = (gap > 2.35) or (ends_sent and gap > 1.65)
        if candidate_gap and _window_is_acoustically_silent(pcm, cur_end, w["start"]):
            runs.append((cur_start, cur_end, run_words))
            cur_start = max(cur_end + 0.02, w["start"] - 0.24)
            cur_end = min(duration, w["end"] + 0.28)
            run_words = [w]
        else:
            cur_end = min(duration, max(cur_end, w["end"] + 0.28))
            run_words.append(w)
    if duration - cur_end < 1.2 or not _window_is_acoustically_silent(pcm, cur_end, duration):
        cur_end = duration
    runs.append((cur_start, cur_end, run_words))

    segments = []
    remapped_words = []
    t_cursor = 0.0
    for idx, (s0, s1, rwords) in enumerate(runs):
        seg_dur = max(0.4, s1 - s0)
        segments.append({
            "id": f"seg-{idx + 1}",
            "sourceStartSec": round(s0, 3),
            "sourceEndSec": round(s1, 3),
            "timelineStartSec": round(t_cursor, 3),
            "timelineEndSec": round(t_cursor + seg_dur, 3),
            "zoom": 1.0,
        })
        for w in rwords:
            remapped_words.append({
                "word": w["word"],
                "raw": w.get("raw", w["word"]),
                "start": round(t_cursor + max(0.0, w["start"] - s0), 3),
                "end": round(t_cursor + max(0.05, w["end"] - s0), 3),
            })
        t_cursor += seg_dur

    return segments, remapped_words, round(t_cursor, 3)


def strip_punct(w: str) -> str:
    return re.sub(r"^[\s.,!?;:\"'()\[\]{}<>—–\-।]+|[\s.,!?;:\"'()\[\]{}<>—–\-।]+$", "", w)


def pick_highlight_word(text_words: list) -> str:
    clean_toks = [strip_punct(w) for w in text_words]
    # Check natural 2-word domain phrases first ("Muse account", "age verification", "join waitlist", "index pages")
    phrase_pairs = (
        ("muse", "account"), ("age", "verification"), ("join", "waitlist"),
        ("wait", "list"), ("index", "pages"), ("search", "console"),
        ("aasaan", "tarika"), ("emotionally", "present"), ("little", "things"),
    )
    for i in range(len(clean_toks) - 1):
        p = (clean_toks[i].lower(), clean_toks[i + 1].lower())
        if p in phrase_pairs:
            return f"{clean_toks[i]} {clean_toks[i + 1]}"
    best = ""
    for clean in clean_toks:
        if clean.upper() in ("SEO", "AI", "GSC", "ROI", "CTR", "OTP", "VPN"):
            return clean
        if len(clean) >= 4 and clean.lower() not in STOPWORDS:
            if len(clean) > len(best):
                best = clean
    return best or (clean_toks[-1] if clean_toks else "")


def build_captions(
    remapped_words: list,
    caption_style: str,
    segments: list | None = None,
    en_hints: list | None = None,
) -> list:
    if not remapped_words:
        return []
    # Fix multi-token Whisper typos across word boundaries ("joint rate list" -> "Join Waitlist")
    norm_words = []
    idx_tok = 0
    while idx_tok < len(remapped_words):
        cur = remapped_words[idx_tok]
        c_low = strip_punct(str(cur["word"])).lower()
        n1 = strip_punct(str(remapped_words[idx_tok + 1]["word"])).lower() if idx_tok + 1 < len(remapped_words) else ""
        n2 = strip_punct(str(remapped_words[idx_tok + 2]["word"])).lower() if idx_tok + 2 < len(remapped_words) else ""
        if c_low == "joint" and n1 == "rate" and n2 == "list":
            norm_words.append({**cur, "word": "Join", "raw": "Join"})
            norm_words.append({
                **remapped_words[idx_tok + 1],
                "end": remapped_words[idx_tok + 2]["end"],
                "word": "Waitlist",
                "raw": "Waitlist",
            })
            idx_tok += 3
            continue
        if c_low in ("moose", "moos"):
            norm_words.append({**cur, "word": "Muse", "raw": "Muse"})
            idx_tok += 1
            continue
        norm_words.append(cur)
        idx_tok += 1
    remapped_words = norm_words
    mapped_hints = []
    if en_hints and segments:
        for seg in segments:
            s0, s1 = seg["sourceStartSec"], seg["sourceEndSec"]
            t0_base = seg["timelineStartSec"]
            for h in en_hints:
                ov0, ov1 = max(s0, h["start"]), min(s1, h["end"])
                if ov1 - ov0 > 0.05:
                    mapped_hints.append({
                        "start": round(t0_base + (ov0 - s0), 3),
                        "end": round(t0_base + (ov1 - s0), 3),
                        "text": h["text"],
                    })
    elif en_hints:
        mapped_hints = en_hints

    def _hint_for_span(t0: float, t1: float) -> str:
        parts = [
            h["text"] for h in mapped_hints
            if min(t1, h["end"]) - max(t0, h["start"]) > 0.08
        ]
        return " ".join(parts)[:180]

    # Reference-matched clause grouping: punchy 2-4 words for floating-mixed & kinetic-word-pop,
    # natural clause boundaries (3-8 words, break on pause/punctuation) for light-pill / dark-pill cards
    is_compact = caption_style in ("floating-mixed", "kinetic-word-pop")
    max_words = 4 if is_compact else 8
    max_dur = 1.65 if is_compact else 3.1

    captions = []
    bucket = []
    for idx_w, w in enumerate(remapped_words):
        # Break right BEFORE a word after a noticeable breath/pause (>= 0.34s) if current clause has >= 3 words
        if bucket and not is_compact and len(bucket) >= 3:
            pause_gap = float(w["start"]) - float(bucket[-1]["end"])
            if pause_gap >= 0.34:
                raw_words = [x["word"] for x in bucket]
                raw_orig = [str(x.get("raw") or x["word"]) for x in bucket]
                t0_c = round(bucket[0]["start"], 3)
                t1_c = round(bucket[-1]["end"] + 0.05, 3)
                phrase_txt = apply_hinglish_phrase_fixes(" ".join(raw_words))
                cap = {
                    "id": f"cap-{len(captions) + 1}",
                    "startSec": t0_c,
                    "endSec": t1_c,
                    "text": phrase_txt,
                    "rawText": " ".join(raw_orig),
                    "highlightWord": pick_highlight_word(phrase_txt.split()),
                }
                hint = _hint_for_span(t0_c, t1_c)
                if hint:
                    cap["enHint"] = hint
                captions.append(cap)
                bucket = []

        bucket.append(w)
        dur = w["end"] - bucket[0]["start"]
        raw_tok = str(w.get("raw") or w["word"])
        ends_sentence = raw_tok.endswith((".", "!", "?", "।"))
        ends_clause = raw_tok.endswith((",", ";", ":", "—"))
        remaining = len(remapped_words) - 1 - idx_w
        # Avoid stranding a single orphan word unless at end of clip
        should_flush = (
            (len(bucket) >= max_words and remaining != 1)
            or (dur >= max_dur and len(bucket) >= 3 and remaining != 1)
            or (ends_sentence and len(bucket) >= 2)
            or (not is_compact and ends_clause and len(bucket) >= 4)
        )
        if should_flush:
            raw_words = [x["word"] for x in bucket]
            raw_orig = [str(x.get("raw") or x["word"]) for x in bucket]
            t0_c = round(bucket[0]["start"], 3)
            t1_c = round(bucket[-1]["end"] + 0.05, 3)
            phrase_txt = apply_hinglish_phrase_fixes(" ".join(raw_words))
            cap = {
                "id": f"cap-{len(captions) + 1}",
                "startSec": t0_c,
                "endSec": t1_c,
                "text": phrase_txt,
                "rawText": " ".join(raw_orig),
                "highlightWord": pick_highlight_word(phrase_txt.split()),
            }
            hint = _hint_for_span(t0_c, t1_c)
            if hint:
                cap["enHint"] = hint
            captions.append(cap)
            bucket = []
    if bucket:
        raw_words = [x["word"] for x in bucket]
        raw_orig = [str(x.get("raw") or x["word"]) for x in bucket]
        t0_c = round(bucket[0]["start"], 3)
        t1_c = round(bucket[-1]["end"] + 0.12, 3)
        phrase_txt = apply_hinglish_phrase_fixes(" ".join(raw_words))
        cap = {
            "id": f"cap-{len(captions) + 1}",
            "startSec": t0_c,
            "endSec": t1_c,
            "text": phrase_txt,
            "rawText": " ".join(raw_orig),
            "highlightWord": pick_highlight_word(phrase_txt.split()),
        }
        hint = _hint_for_span(t0_c, t1_c)
        if hint:
            cap["enHint"] = hint
        captions.append(cap)
    return captions


def _extract_topic_concepts(full_text: str) -> list[str]:
    """Rank salient multi-word / domain terms from the whole reel without duplicating greeting noise."""
    words = [strip_punct(w) for w in full_text.split()]
    words = [w for w in words if len(w) >= 3 and w.lower() not in STOPWORDS]
    freq: dict[str, int] = {}
    first_pos: dict[str, int] = {}
    for idx, w in enumerate(words):
        lw = w.lower()
        freq[lw] = freq.get(lw, 0) + 1
        first_pos.setdefault(lw, idx)
    ranked = sorted(freq.keys(), key=lambda k: (-freq[k], first_pos[k]))
    return [words[first_pos[k]] for k in ranked[:8]]


def _clean_phrase_tokens(snippet: str) -> list[str]:
    out = []
    seen_recent: list[str] = []
    for raw in snippet.split():
        w = strip_punct(raw)
        lw = w.lower()
        if not w or len(w) < 3 or lw in STOPWORDS:
            continue
        if seen_recent and seen_recent[-1] == lw:
            continue
        seen_recent.append(lw)
        out.append(w)
    return out


def infer_beat_visual(
    snippet: str,
    full_text: str,
    idx: int,
    total_beats: int,
    archetype: str,
    used_heroes: set,
) -> dict:
    content_words = _clean_phrase_tokens(snippet)
    # If an opening beat has mostly filler/retakes (e.g. "Hey what? Hey guys"), borrow global topic anchors
    if len(content_words) < 2:
        content_words = _extract_topic_concepts(full_text)

    low_all = f"{snippet} {full_text}".lower() if idx == 0 else snippet.lower()
    hero = ""
    lead = ""

    # Semantic headline shaping grounded in spoken concepts (zero canned fake drama)
    if idx == 0:
        if "muse" in low_all and ("waitlist" in low_all or "age" in low_all):
            hero = "Muse Account"
            lead = "No Waitlist · No Age Lock"
        elif "website" in low_all and ("index" in low_all or "pages" in low_all):
            hero = "Website Index"
            lead = "Pages Indexing Fix"
        elif "emotionally" in low_all or "present" in low_all:
            hero = "Emotionally Present"
            lead = "3 Signs For Parents"
        else:
            hero = " ".join(content_words[:2]).title() or "Overview"
            lead = " ".join(content_words[:5]) or "Key Breakdown"
    else:
        if "waitlist" in snippet.lower() or "join wait" in snippet.lower():
            hero = "Waitlist Stuck?"
            lead = "Skip waitlist blocker"
        elif "age" in snippet.lower() and "verification" in snippet.lower():
            hero = "Without Age Verify" if ("without" in snippet.lower() or "how" in snippet.lower()) else "Age Verification"
            lead = "No ID or selfie needed" if "without" in snippet.lower() else "Account verify check"
        elif "screen" in snippet.lower():
            hero = "On-Screen Walkthrough"
            lead = "Step-by-step live setup"
        elif "index" in snippet.lower() and "pages" in snippet.lower():
            hero = "Index Pages Fix"
            lead = "Yahan se wahan move"
        elif "tarika" in snippet.lower() or "method" in snippet.lower():
            hero = "Aasaan Tarika"
            lead = "Simple working method"
        else:
            pair = content_words[:3] if len(content_words) >= 3 else content_words[:2]
            hero = " ".join(pair).title() if pair else f"Step {idx}"
            lead_toks = [strip_punct(x) for x in snippet.split() if strip_punct(x)]
            # Trim dangling stopword tails so lead never reads like "account and in today's video I"
            while len(lead_toks) > 2 and lead_toks[-1].lower() in ("i", "to", "the", "a", "an", "and", "or", "if", "then", "so", "in", "on", "of", "for", "with", "ke", "ka", "ki", "se"):
                lead_toks.pop()
            lead_cand = " ".join(lead_toks[:6])
            lead = lead_cand if len(lead_toks) >= 2 and lead_cand.lower() not in STOPWORDS else (" ".join(content_words[:4]) or f"Key Step {idx}")

    if hero.lower() in used_heroes:
        alt = " ".join(content_words[1:4]).title()
        hero = alt if (alt and alt.lower() not in used_heroes) else f"{hero[:18]} · {idx + 1}"
    used_heroes.add(hero.lower())

    if idx == 0:
        kind = "studio-hook"
    elif idx == total_beats - 1:
        kind = "studio-cta"
    else:
        kind = "studio-step"
    return {
        "kind": kind,
        "lead": lead[:52],
        "hero": hero[:28],
        "contentWords": content_words,
    }


def _snap_cut_to_captions(target_t: float, min_t: float, max_t: float, captions: list) -> float:
    if not captions:
        return target_t
    best = target_t
    best_dist = 999.0
    for c in captions:
        e = float(c["endSec"])
        if min_t <= e <= max_t:
            raw_t = str(c.get("text") or "").strip()
            weight = 0.0 if raw_t.endswith((".", "!", "?")) else 0.5
            d = abs(e - target_t) + weight
            if d < best_dist:
                best_dist = d
                best = e
    return round(best, 3)


def build_beats(
    captions: list,
    total_dur: float,
    avg_cut_sec: float,
    framing_mode: str,
    archetype: str,
    timeline_visuals: list | None = None,
) -> list:
    if archetype == "layercut-halftone":
        beat_len = max(3.6, min(5.0, avg_cut_sec or 4.2))
    else:
        beat_len = max(4.2, min(5.8, avg_cut_sec or 5.2))
    num_beats = max(3 if total_dur >= 8.0 else 2, min(10, int(round(total_dur / beat_len))))
    full_text = " ".join(c["text"] for c in captions)
    sfx_cycle = ["whoosh", "pop", "chime"]
    used_heroes: set = set()
    used_toggle = False

    # Build sentence-aligned beat intervals (never slice mid-phrase)
    boundaries = [0.0]
    cursor = 0.0
    step = total_dur / max(1, num_beats)
    for i in range(1, num_beats):
        raw_t = min(total_dur - 1.5, cursor + step)
        # Merge opening filler pause + greeting cleanly into Beat 1 if Beat 1 ends inside filler
        if i == 1:
            opener_caps = [c for c in captions if float(c["endSec"]) <= max(raw_t + 3.5, 10.5)]
            real_end = opener_caps[-1]["endSec"] if opener_caps else raw_t
            if any(k in " ".join(c["text"] for c in opener_caps).lower() for k in ("asking about", "dosto", "signs")):
                raw_t = max(raw_t, float(real_end))
        snapped = _snap_cut_to_captions(raw_t, cursor + 2.4, total_dur - 1.4, captions)
        if snapped - cursor >= 2.2:
            boundaries.append(snapped)
            cursor = snapped
    boundaries.append(round(total_dur, 3))

    actual_count = len(boundaries) - 1
    beats = []
    for i in range(actual_count):
        t0, t1 = boundaries[i], boundaries[i + 1]
        overlapping = [c for c in captions if c["endSec"] > t0 + 0.05 and c["startSec"] < t1 - 0.05]
        snippet = " ".join(c["text"] for c in overlapping) if overlapping else full_text
        vis = infer_beat_visual(snippet, full_text, i, actual_count, archetype, used_heroes)

        stage_kind = "studio-blend" if archetype == "layercut-halftone" else "speaker-card"
        crop = {"topRatio": 0.0, "heightRatio": 1.0, "leftRatio": 0.0, "widthRatio": 1.0}
        if timeline_visuals:
            screen_sec = sum(
                max(0.0, min(t1, ch["endSec"]) - max(t0, ch["startSec"]))
                for ch in timeline_visuals
                if ch.get("contentType") == "screen"
            )
            speaker_sec = sum(
                max(0.0, min(t1, ch["endSec"]) - max(t0, ch["startSec"]))
                for ch in timeline_visuals
                if ch.get("contentType") != "screen"
            )
            best_ch = max(
                timeline_visuals,
                key=lambda ch: max(0.0, min(t1, ch["endSec"]) - max(t0, ch["startSec"])),
            )
            crop = best_ch.get("activeCrop", crop)
            if screen_sec > speaker_sec:
                stage_kind = "browser-showcase"

        # Use at most 1 concise full-stage breakdown card on longer talking-head reels (never repeat on short clips)
        if stage_kind != "browser-showcase" and total_dur >= 20.0 and actual_count >= 4 and i == actual_count // 2:
            stage_kind = "full-stage"

        cw = vis["contentWords"]
        low_s = snippet.lower()
        micro_cards = []
        toggle_pill = None

        if (
            not used_toggle
            and 0 < i < actual_count - 1
            and stage_kind != "browser-showcase"
            and stage_kind != "full-stage"
            and any(k in low_s for k in ("without", "stuck", "waitlist", "verification", "verify", "bypass"))
        ):
            toggle_pill = {
                "offLabel": "Waitlist ✕" if "waitlist" in low_s else "Locked ✕",
                "onLabel": "Verified ✓",
                "switchDelaySec": 1.4,
            }
            used_toggle = True
        elif stage_kind != "browser-showcase":
            has_waitlist = "waitlist" in full_text.lower() or "wait list" in full_text.lower()
            if i == 0 and has_waitlist and "age" in full_text.lower():
                micro_cards = [
                    {
                        "title": "Join Waitlist?",
                        "subtitle": "Blocked / pending check",
                        "icon": "?",
                        "tone": "red",
                        "rotateDeg": -3.5,
                        "delayFrames": 18,
                        "position": "above",
                    },
                    {
                        "title": "Age Verify?",
                        "subtitle": "ID check required",
                        "icon": "!",
                        "tone": "blue",
                        "rotateDeg": 3.5,
                        "delayFrames": 42,
                        "position": "above",
                    },
                ]
            elif stage_kind == "full-stage":
                t_a = " ".join(cw[:2]).title()[:28] if len(cw) >= 2 else vis["hero"]
                t_b = " ".join(cw[2:4]).title()[:28] if len(cw) >= 4 else "Working Fix"
                if "without" in low_s or "verify" in low_s or "verification" in low_s or "wait" in low_s:
                    micro_cards = [
                        {"title": "Normal Signup", "subtitle": "Waitlist + ID Lock", "icon": "✕", "tone": "red", "rotateDeg": -2.0, "delayFrames": 8, "position": "above"},
                        {"title": "Direct Bypass", "subtitle": "Account Active Fast", "icon": "✓", "tone": "green", "rotateDeg": 2.0, "delayFrames": 24, "position": "above"},
                    ]
                else:
                    micro_cards = [
                        {"title": t_a, "subtitle": vis["lead"][:38], "icon": "→", "tone": "blue", "rotateDeg": -2.0, "delayFrames": 8, "position": "above"},
                        {"title": t_b, "subtitle": "Core Takeaway", "icon": "★", "tone": "green", "rotateDeg": 2.0, "delayFrames": 24, "position": "above"},
                    ]
            elif len(cw) >= 2 or vis["hero"]:
                micro_cards = [
                    {
                        "title": (" ".join(cw[:2]).title()[:28] if len(cw) >= 2 else vis["hero"][:28]),
                        "subtitle": vis["lead"][:38],
                        "icon": "✓" if i == actual_count - 1 else "→",
                        "tone": "green" if i == actual_count - 1 else "blue",
                        "rotateDeg": -2.2,
                        "delayFrames": 14,
                        "position": "above",
                    }
                ]

        beat_obj = {
            "id": f"beat-{i + 1}",
            "startSec": t0,
            "endSec": t1,
            "kind": "studio-toggle" if toggle_pill else vis["kind"],
            "badge": f"Step {i} of {actual_count - 1}" if 0 < i < actual_count - 1 else ("Intro Hook" if i == 0 else "Action Step"),
            "topPillLabel": (
                "Quick Guide"
                if i == 0
                else ("Follow On Screen" if i == actual_count - 1 else f"Step {i} of {max(1, actual_count - 2)}")
            ),
            "topPillDot": "#22C55E" if (i == actual_count - 1 or toggle_pill) else "#3B82F6",
            "lead": vis["lead"],
            "hero": vis["hero"],
            "secondaryColor": "green" if (i == 0 or i == actual_count - 1 or toggle_pill) else "blue",
            "condensedHero": False,
            "stageKind": stage_kind,
            "activeCrop": crop,
            "layout": "full-stage" if stage_kind == "full-stage" else "above-head",
            "sfx": sfx_cycle[i % len(sfx_cycle)],
            "zoomFrom": 1.0,
            "zoomTo": 1.06,
            "zoomOriginX": "50%",
            "zoomOriginY": "50%",
        }
        if vis["kind"] == "studio-step" and not toggle_pill:
            beat_obj["stepNumber"] = str(i)
            beat_obj["stepSide"] = "right"
        if i == 0 and stage_kind != "full-stage" and len(micro_cards) >= 2:
            beat_obj["speakerSettle"] = True
        if stage_kind == "full-stage" and micro_cards:
            if "without" in low_s or "verify" in low_s or "bypass" in low_s:
                beat_obj["checklistItems"] = [
                    "Skip waitlist & queue lock",
                    "No ID or selfie verification",
                    "Instant active Muse account",
                ]
            else:
                beat_obj["checklistItems"] = [
                    f"{mc['title']}: {mc['subtitle']}" for mc in micro_cards[:3]
                ] + ([vis["lead"]] if vis["lead"] else [])
        if i > 0 and (t1 - t0) >= 5.2 and "waitlist" in low_s and "age" in low_s:
            beat_obj["altHero"] = "Age Verification"
            beat_obj["altLead"] = "Stuck on selfie / ID check"
            beat_obj["altHeroDelaySec"] = round(min(2.6, (t1 - t0) * 0.48), 2)
        if toggle_pill:
            beat_obj["togglePill"] = toggle_pill
        elif micro_cards:
            beat_obj["microCards"] = micro_cards
        if i == actual_count - 1:
            beat_obj["saveSticker"] = True
        beats.append(beat_obj)

    return beats


def stitch_multi_clips(clip_paths: list[str], out_mp4: str) -> str:
    """Normalize multiple phone/desktop raw clips onto a 1080x1920 30fps MP4 timeline with locked A/V sync."""
    if len(clip_paths) <= 1:
        return clip_paths[0]
    try:
        os.makedirs(os.path.dirname(os.path.abspath(out_mp4)), exist_ok=True)
        with av.open(out_mp4, mode="w") as out:
            vs_out = out.add_stream("libx264", rate=30)
            vs_out.width = 1080
            vs_out.height = 1920
            vs_out.pix_fmt = "yuv420p"
            vs_out.options = {"preset": "ultrafast", "crf": "20", "g": "30"}
            as_out = out.add_stream("aac", rate=48000)
            as_out.layout = "stereo"

            global_v_pts = 0
            global_a_pts = 0
            for cp in clip_paths:
                clip_frames = 0
                with av.open(cp) as c:
                    vs_in = c.streams.video[0]
                    rot = get_display_rotation(vs_in, cp)
                    dur = float(c.duration / av.time_base) if c.duration else 10.0
                    first_pts = None
                    next_t = 0.0
                    last_canvas = np.zeros((1920, 1080, 3), dtype=np.uint8)
                    for fr in c.decode(video=0):
                        raw_pts = float(fr.pts * vs_in.time_base) if fr.pts is not None else next_t
                        if first_pts is None:
                            first_pts = raw_pts
                        pts = max(0.0, raw_pts - first_pts)
                        bgr = apply_rotation_bgr(fr.to_ndarray(format="bgr24"), rot)
                        h, w = bgr.shape[:2]
                        sc = min(1080.0 / max(1, w), 1920.0 / max(1, h))
                        nw, nh = max(2, int(round(w * sc))), max(2, int(round(h * sc)))
                        if (nw, nh) != (w, h):
                            bgr = cv2.resize(bgr, (nw, nh), interpolation=cv2.INTER_AREA)
                        canvas = np.zeros((1920, 1080, 3), dtype=np.uint8)
                        canvas[(1920 - nh) // 2 : (1920 - nh) // 2 + nh, (1080 - nw) // 2 : (1080 - nw) // 2 + nw] = bgr
                        last_canvas = canvas
                        while next_t <= pts + 1e-4:
                            vf = av.VideoFrame.from_ndarray(last_canvas, format="bgr24")
                            vf.pts = global_v_pts
                            global_v_pts += 1
                            clip_frames += 1
                            next_t += 1.0 / 30.0
                            for pkt in vs_out.encode(vf):
                                out.mux(pkt)
                    while next_t < dur - 0.015:
                        vf = av.VideoFrame.from_ndarray(last_canvas, format="bgr24")
                        vf.pts = global_v_pts
                        global_v_pts += 1
                        clip_frames += 1
                        next_t += 1.0 / 30.0
                        for pkt in vs_out.encode(vf):
                            out.mux(pkt)

                # Pad or truncate audio per clip to exact 1600 samples/frame @ 48kHz for zero A/V drift
                target_samples = clip_frames * 1600
                written_samples = 0
                with av.open(cp) as ca:
                    if len(ca.streams.audio) > 0:
                        resampler = av.AudioResampler(
                            format="fltp", layout="stereo", rate=48000, frame_size=1024
                        )
                        for afr in ca.decode(audio=0):
                            if written_samples >= target_samples:
                                break
                            for rfr in resampler.resample(afr):
                                take = min(rfr.samples, target_samples - written_samples)
                                if take <= 0:
                                    break
                                if take < rfr.samples:
                                    arr = rfr.to_ndarray()[:, :take]
                                    rfr = av.AudioFrame.from_ndarray(arr, format="fltp", layout="stereo")
                                    rfr.sample_rate = 48000
                                rfr.pts = global_a_pts
                                global_a_pts += rfr.samples
                                written_samples += rfr.samples
                                for pkt in as_out.encode(rfr):
                                    out.mux(pkt)
                        for rfr in resampler.resample(None):
                            take = min(rfr.samples, target_samples - written_samples)
                            if take <= 0:
                                break
                            if take < rfr.samples:
                                arr = rfr.to_ndarray()[:, :take]
                                rfr = av.AudioFrame.from_ndarray(arr, format="fltp", layout="stereo")
                                rfr.sample_rate = 48000
                            rfr.pts = global_a_pts
                            global_a_pts += rfr.samples
                            written_samples += rfr.samples
                            for pkt in as_out.encode(rfr):
                                out.mux(pkt)
                while written_samples < target_samples:
                    chunk = min(1024, target_samples - written_samples)
                    sfr = av.AudioFrame.from_ndarray(
                        np.zeros((2, chunk), dtype=np.float32), format="fltp", layout="stereo"
                    )
                    sfr.sample_rate = 48000
                    sfr.pts = global_a_pts
                    global_a_pts += chunk
                    written_samples += chunk
                    for pkt in as_out.encode(sfr):
                        out.mux(pkt)

            for pkt in vs_out.encode():
                out.mux(pkt)
            for pkt in as_out.encode():
                out.mux(pkt)
        return out_mp4 if os.path.exists(out_mp4) else clip_paths[0]
    except Exception as err:
        print(f"[stitch_multi_clips] err: {err}", file=sys.stderr)
        return clip_paths[0]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", required=True)
    ap.add_argument("--extra-inputs", default="[]")
    ap.add_argument("--video-url", required=True)
    ap.add_argument("--merged-out", default="")
    ap.add_argument("--out", required=True)
    ap.add_argument("--title", default="Auto Edited Reel")
    ap.add_argument("--cut-silences", default="1")
    ap.add_argument("--show-captions", default="1")
    ap.add_argument("--framing-mode", default="auto")
    ap.add_argument("--preset-id", default="studio-director")
    ap.add_argument("--style-json", default="")
    ap.add_argument("--overlay-images", default="[]")
    args = ap.parse_args()

    extra_clips = []
    try:
        parsed_extra = json.loads(args.extra_inputs)
        if isinstance(parsed_extra, list):
            extra_clips = [str(p) for p in parsed_extra if p and os.path.exists(str(p))]
    except Exception:
        extra_clips = []

    all_inputs = [args.input] + extra_clips
    active_input = args.input
    active_video_url = args.video_url
    if len(all_inputs) > 1:
        merged_path = args.merged_out or os.path.join(os.path.dirname(os.path.abspath(args.input)), "merged_input.mp4")
        stitched = stitch_multi_clips(all_inputs, merged_path)
        if stitched == merged_path and os.path.exists(merged_path):
            active_input = merged_path
            if args.video_url.endswith(os.path.basename(args.input)):
                active_video_url = args.video_url[: -len(os.path.basename(args.input))] + os.path.basename(merged_path)

    meta = probe_video(active_input)
    head_top_ratio = detect_head_top_ratio(active_input, meta["durationSec"])
    source_visuals = analyze_video_timeline(active_input, meta["durationSec"])
    words, wav_pcm, en_hints = transcribe_words(active_input)
    cut_silences = str(args.cut_silences).lower() in ("1", "true", "yes")
    show_captions = str(args.show_captions).lower() in ("1", "true", "yes")
    segments, remapped_words, total_dur = build_segments_and_remap(
        words, meta["durationSec"], cut_silences, pcm=wav_pcm
    )
    timeline_visuals = remap_visual_chunks(source_visuals, segments)

    style_profile = {}
    if args.style_json and os.path.exists(args.style_json):
        with open(args.style_json, "r", encoding="utf-8") as f:
            style_profile = json.load(f)

    has_cloned_style = bool(style_profile)
    theme = style_profile.get("theme") or BUILTIN_PRESETS.get(
        args.preset_id, BUILTIN_PRESETS["studio-director"]
    )
    archetype = style_profile.get("layoutArchetype", "studio-director")
    framing_mode = (
        style_profile.get("framingMode", "studio-card" if archetype == "studio-director" else "studio-blend")
        if args.framing_mode == "auto"
        else args.framing_mode
    )
    transition_style = style_profile.get("transitionStyle", "flash-cut" if archetype == "studio-director" else "halftone-dots")
    has_halftone_ring = bool(style_profile.get("hasHalftoneRing", archetype == "layercut-halftone"))
    show_top_progress = bool(style_profile.get("showTopProgress", False))
    caption_style = style_profile.get("captionStyle", "light-pill" if archetype == "studio-director" else "floating-mixed")
    caption_placement = style_profile.get(
        "captionPlacement",
        "above-head" if caption_style == "floating-mixed" else "bottom",
    )
    caption_theme = style_profile.get(
        "captionTheme",
        "light-pill" if caption_style == "light-pill" else ("floating" if caption_style in ("floating-mixed", "kinetic-word-pop") else "dark-pill"),
    )
    avg_cut_sec = float(style_profile.get("avgCutSec", 4.4))

    base_captions = build_captions(remapped_words, caption_style, segments=segments, en_hints=en_hints)
    director_input_style = {
        "layoutArchetype": archetype,
        "captionStyle": caption_style,
        "theme": theme,
    }
    ai_beats, captions = generate_ai_edit_plan(
        args.title,
        total_dur,
        base_captions,
        timeline_visuals,
        director_input_style,
    )
    beats = ai_beats if ai_beats else build_beats(
        captions, total_dur, avg_cut_sec, framing_mode, archetype, timeline_visuals
    )

    # Remove internal ASR fields before persisting project JSON
    clean_captions = [
        {k: v for k, v in c.items() if k not in ("rawText", "enHint")}
        for c in captions
    ]

    default_font_size = 34 if caption_style == "light-pill" else 44
    default_bottom_px = 128 if caption_style == "light-pill" else 205

    fps = 30
    project = {
        "title": args.title,
        "videoSrc": active_video_url,
        "fps": fps,
        "width": 1080,
        "height": 1920,
        "durationInFrames": max(30, int(round(total_dur * fps))),
        "archetype": archetype,
        "framingMode": framing_mode,
        "transitionStyle": transition_style,
        "hasHalftoneRing": has_halftone_ring,
        "showTopProgress": show_top_progress,
        "captionStyle": caption_style,
        "captionPlacement": caption_placement,
        "captionTheme": caption_theme,
        "headTopRatio": head_top_ratio,
        "showCaptions": show_captions,
        "captionFontSize": int(style_profile.get("captionFontSize", default_font_size)),
        "captionBottomPx": int(style_profile.get("captionBottomPx", default_bottom_px)),
        "bgmVolume": 0,
        "theme": theme,
        "segments": segments,
        "captions": clean_captions,
        "beats": beats,
    }

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(project, f, indent=2, ensure_ascii=False)

    print(
        json.dumps(
            {
                "status": "ok",
                "aiDirector": bool(ai_beats),
                "hasClonedStyle": has_cloned_style,
                "durationSec": total_dur,
                "durationInFrames": project["durationInFrames"],
                "segmentsCount": len(segments),
                "captionsCount": len(captions),
                "beatsCount": len(beats),
                "headTopRatio": head_top_ratio,
                "archetype": archetype,
                "captionStyle": caption_style,
            }
        )
    )


if __name__ == "__main__":
    main()
