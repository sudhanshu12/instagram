#!/usr/bin/env python3
"""AI Video Director for ReelCut SaaS backend.

Stage 1: Bilingual English + Roman Hinglish caption proofreading (preserves
         exact Whisper timestamps; translates Devanagari Hindi cleanly).
Stage 2: Sentence-locked Antigravity / HyperFrames visual beat direction
         (hook, contrast cards, step callouts, comparison cards, camera zoom, SFX).
"""

from __future__ import annotations

import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any

_ENV_LOADED = False


def _ensure_env_loaded() -> None:
    """Load key=value pairs from project .env files if not already exported."""
    global _ENV_LOADED
    if _ENV_LOADED:
        return
    _ENV_LOADED = True
    here = Path(__file__).resolve()
    candidates = [
        here.parent.parent / ".env",       # saas/.env
        here.parent.parent.parent / ".env", # repo root .env
    ]
    for env_path in candidates:
        if not env_path.is_file():
            continue
        try:
            for raw_line in env_path.read_text(encoding="utf-8").splitlines():
                line = raw_line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                if line.startswith("export "):
                    line = line[7:].strip()
                k, v = line.split("=", 1)
                k = k.strip()
                v = v.strip().strip('"').strip("'")
                if k and v and k not in os.environ:
                    os.environ[k] = v
        except Exception:
            pass

VALID_KINDS = {
    "kinetic-title",
    "glass-plate",
    "chart-card",
    "image-card",
    "studio-hook",
    "studio-toggle",
    "studio-step",
    "studio-cta",
}
VALID_SFX = {
    "none",
    "whoosh",
    "pop",
    "chime",
    "impact",
    "switch",
    "mouse-click",
    "ding",
    "click-soft",
}
VALID_SEC_COLORS = {"blue", "green", "red", "dark", "accent"}
VALID_TONES = {"neutral", "red", "green", "blue"}
VALID_BADGE_TONES = {"blue", "green", "red"}
VALID_STAGE_KINDS = {"speaker-card", "browser-showcase", "studio-blend", "full-stage"}
DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")


def _call_gemini_text(prompt: str, max_tokens: int = 4096) -> str | None:
    _ensure_env_loaded()
    key = (
        os.environ.get("GEMINI_API_KEY", "").strip()
        or os.environ.get("GOOGLE_API_KEY", "").strip()
        or os.environ.get("GOOGLE_GEMINI_API_KEY", "").strip()
    )
    if not key:
        return None
    model = os.environ.get("GEMINI_DIRECTOR_MODEL", "gemini-3.5-flash-lite").strip()
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.15, "maxOutputTokens": max_tokens},
    }
    try:
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=60) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
        parts = raw.get("candidates", [{}])[0].get("content", {}).get("parts", [])
        return (
            "".join(
                p.get("text", "")
                for p in parts
                if isinstance(p, dict) and not p.get("thought")
            ).strip()
            or None
        )
    except urllib.error.HTTPError as err:
        print(f"[ai_director] gemini http {err.code}", file=sys.stderr)
        return None
    except Exception as err:
        print(f"[ai_director] gemini err: {type(err).__name__}", file=sys.stderr)
        return None


def _call_openai_text(prompt: str, max_tokens: int = 4096) -> str | None:
    key = os.environ.get("OPENAI_API_KEY", "").strip()
    if not key:
        return None
    base = os.environ.get("OPENAI_BASE_URL", "https://api.openai.com/v1").strip().rstrip("/")
    model = os.environ.get("OPENAI_DIRECTOR_MODEL", "gpt-4o-mini").strip()
    payload = {
        "model": model,
        "temperature": 0.15,
        "max_tokens": max_tokens,
        "messages": [{"role": "user", "content": prompt}],
    }
    try:
        req = urllib.request.Request(
            f"{base}/chat/completions",
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {key}",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=60) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
        return str(raw.get("choices", [{}])[0].get("message", {}).get("content") or "").strip() or None
    except Exception as err:
        print(f"[ai_director] openai err: {type(err).__name__}", file=sys.stderr)
        return None


def _call_anthropic_text(prompt: str, max_tokens: int = 4096) -> str | None:
    # Prefer direct Gemini or OpenAI key if configured for production SaaS usage
    gem = _call_gemini_text(prompt, max_tokens=max_tokens)
    if gem:
        return gem
    oai = _call_openai_text(prompt, max_tokens=max_tokens)
    if oai:
        return oai

    base = os.environ.get("ANTHROPIC_BASE_URL", "").strip().rstrip("/") or "https://api.anthropic.com"
    token = (
        os.environ.get("ANTHROPIC_AUTH_TOKEN", "").strip()
        or os.environ.get("ANTHROPIC_API_KEY", "").strip()
    )
    if not base or not token:
        return None

    model = (
        os.environ.get("ANTHROPIC_DEFAULT_SONNET_MODEL")
        or os.environ.get("ANTHROPIC_DEFAULT_HAIKU_MODEL")
        or "claude-sonnet-4-5"
    )
    payload = {
        "model": model,
        "max_tokens": max_tokens,
        "temperature": 0.15,
        "thinking": {"type": "disabled"},
        "messages": [{"role": "user", "content": prompt}],
    }
    payload_bytes = json.dumps(payload).encode("utf-8")
    for attempt in range(3):
        try:
            req = urllib.request.Request(
                f"{base}/v1/messages",
                data=payload_bytes,
                headers={
                    "Content-Type": "application/json",
                    "x-api-key": token,
                    "anthropic-version": "2023-06-01",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=65) as resp:
                raw = json.loads(resp.read().decode("utf-8"))
            blocks = raw.get("content") or []
            txt = "".join(b.get("text", "") for b in blocks if isinstance(b, dict)).strip()
            if txt:
                return txt
        except urllib.error.HTTPError as err:
            # Fail fast on quota/billing 402/429 instead of sleeping on every batch
            if err.code in (401, 402, 403, 429):
                print(f"[ai_director] api err: HTTP {err.code}", file=sys.stderr)
                return None
            if attempt < 2:
                time.sleep(1.0 * (attempt + 1))
                continue
            print(f"[ai_director] api err: HTTP {err.code}", file=sys.stderr)
            return None
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as err:
            if attempt < 2:
                time.sleep(1.0 * (attempt + 1))
                continue
            print(f"[ai_director] api err: {type(err).__name__}", file=sys.stderr)
            return None
    return None


def _call_anthropic_json(prompt: str, max_tokens: int = 4096) -> Any | None:
    text = _call_anthropic_text(prompt, max_tokens=max_tokens)
    if not text:
        return None
    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    m = re.search(r"[\{\[][\s\S]*[\}\]]", text)
    if not m:
        return None
    return json.loads(m.group(0))


def _trim_words(text: str, max_chars: int) -> str:
    s = re.sub(r"\s+", " ", str(text or "")).strip()
    if len(s) <= max_chars:
        return s
    cut = s[:max_chars].rsplit(" ", 1)[0].strip(" ,.;:-")
    return cut or s[:max_chars].strip()


def _clean_caption_phonetics(text: str) -> str:
    fixes = [
        (r"\bmoose\b", "Muse"),
        (r"\bjoint\s+rate\s+list\b", "Join Waitlist"),
        (r"\bjoint\s+rate\b", "join wait"),
        (r"\bbepsait\b", "website"),
        (r"\bantex\b|\banteks\b", "index"),
        (r"\bprejis\b", "pages"),
        (r"\bsahaph\b|\bsahf\b", "sirf"),
    ]
    out = text
    for pat, rep in fixes:
        out = re.sub(pat, rep, out, flags=re.IGNORECASE)
    return out


def _pick_hl(text: str) -> str:
    stop = {"the", "and", "that", "this", "for", "you", "are", "hai", "hain", "toh", "mein", "par", "aur", "yeh", "woh", "kya", "mere", "apne", "aap", "ki", "ka", "ke", "ko", "se", "hi", "ek", "ho"}
    best = ""
    for raw_w in text.split():
        w = re.sub(r"^[^\w]+|[^\w]+$", "", raw_w)
        if len(w) >= 3 and w.lower() not in stop and len(w) > len(best):
            best = w
    return best or (re.sub(r"^[^\w]+|[^\w]+$", "", text.split()[-1]) if text.split() else "")


def _looks_translated_to_english(raw_t: str, cleaned: str) -> bool:
    """Reject outputs that illegally translated a Devanagari Hindi phrase into pure English."""
    if not DEVANAGARI_RE.search(raw_t):
        return False
    # Count non-ASCII / Devanagari words vs English words already present in raw_t
    raw_dev_words = sum(1 for tok in raw_t.split() if DEVANAGARI_RE.search(tok))
    if raw_dev_words < 2:
        return False
    hinglish_markers = {
        "aap", "ap", "aapne", "apne", "apni", "aapke", "aapka", "main", "mein", "mera",
        "mere", "meri", "hum", "tum", "woh", "ye", "yeh", "hai", "hain", "ho", "hota",
        "hote", "tha", "the", "thi", "toh", "par", "aur", "se", "ko", "ki", "ke", "ka",
        "kya", "kyunki", "kyuki", "jab", "tab", "phir", "fir", "nahi", "na", "papa",
        "beta", "bachcha", "bachche", "dosto", "yahan", "wahan", "sab", "ek", "do",
        "sirf", "baat", "baatein", "saath", "liye", "leke", "lekar", "aata", "aaya",
        "kar", "karna", "karke", "dekho", "rehte", "rehna", "aksar", "sawaal",
    }
    toks = [re.sub(r"[^\w]", "", w).lower() for w in cleaned.split()]
    return not any(t in hinglish_markers for t in toks)


def _proofread_batch(batch: list[dict[str, Any]], title: str) -> dict[str, dict[str, str]]:
    lines = []
    orig_by_id: dict[str, str] = {}
    raw_by_id: dict[str, str] = {}
    for c in batch:
        raw_t = str(c.get("rawText") or "").strip()
        rom_t = str(c.get("text") or "").strip()
        val = raw_t if (raw_t and raw_t != rom_t) else rom_t
        orig_by_id[c["id"]] = rom_t or val
        raw_by_id[c["id"]] = raw_t or rom_t
        lines.append(f"{c['id']}|{val}")

    prompt = f"""Fix spelling, broken phonetics & ASR typos in these consecutive subtitle slots for a reel titled "{title}".
STRICT RULES:
1. SAME LANGUAGE ONLY:
   - Spoken Hindi / Devanagari / phonetic Hindi MUST become crisp, natural **Roman Hinglish** (Latin letters ONLY, ZERO Devanagari script). NEVER translate Hindi phrases into English!
   - Spoken English stays in clean natural English (fix accented ASR slips like `Moose` -> `Muse`, `joint rate` -> `join wait`, `sait` -> `signs`).
2. STRICT 1-TO-1 FRAGMENT SLOT:
   - Each line corresponds ONLY to the audio words in that exact timestamp slot.
   - NEVER repeat the same phrase across consecutive lines, NEVER copy extra words from other lines or add commentary!
   - Keep numeric counts (`3`, `2`, `1`) accurately aligned to what was spoken.
3. Output EXACTLY {len(lines)} lines in `id|corrected text` format (no markdown, no explanations):

{chr(10).join(lines)}"""

    for attempt in range(2):
        try:
            resp = _call_anthropic_text(prompt, max_tokens=2048)
            if not resp:
                continue
            clean_map: dict[str, dict[str, str]] = {}
            prev_txt = ""
            for line in resp.splitlines():
                if "|" not in line:
                    continue
                cid, txt = line.split("|", 1)
                cid = cid.strip()
                txt = re.sub(r"^(?:OUTPUT)\s*:\s*", "", txt.strip(), flags=re.IGNORECASE).strip()
                if cid not in orig_by_id or not txt or DEVANAGARI_RE.search(txt):
                    continue
                orig_wc = max(1, len(orig_by_id[cid].split()))
                new_wc = len(txt.split())
                if new_wc > max(9, int(orig_wc * 2.1)):
                    continue
                if _looks_translated_to_english(raw_by_id[cid], txt):
                    continue
                fixed_txt = _clean_caption_phonetics(txt)
                if len(fixed_txt.split()) >= 3 and fixed_txt.lower() == prev_txt.lower() and orig_by_id[cid].lower() != prev_txt.lower():
                    continue
                prev_txt = fixed_txt
                clean_map[cid] = {"text": fixed_txt, "highlightWord": _pick_hl(fixed_txt)}
            if len(clean_map) >= max(1, int(len(batch) * 0.55)):
                return clean_map
        except Exception as err:
            if attempt == 1:
                print(f"[ai_director] caption proofread err: {type(err).__name__}", file=sys.stderr)
    return {}


def _proofread_all_captions(
    base_captions: list[dict[str, Any]], title: str
) -> list[dict[str, Any]]:
    if not base_captions:
        return base_captions
    # Sequential/gentle chunks of 30 in lightweight pipe-delimited format avoid proxy 429 throttling
    batch_size = 30
    batches = [
        base_captions[i : i + batch_size]
        for i in range(0, len(base_captions), batch_size)
    ]
    merged_fixes: dict[str, dict[str, str]] = {}
    with ThreadPoolExecutor(max_workers=2) as pool:
        for res in pool.map(lambda b: _proofread_batch(b, title), batches):
            merged_fixes.update(res)

    out = []
    for c in base_captions:
        updated = dict(c)
        fix = merged_fixes.get(c["id"])
        if fix:
            updated["text"] = fix["text"]
            if fix.get("highlightWord"):
                updated["highlightWord"] = fix["highlightWord"]
        else:
            fallback_txt = _clean_caption_phonetics(str(updated.get("text") or ""))
            updated["text"] = fallback_txt
            updated["highlightWord"] = _pick_hl(fallback_txt)
        out.append(updated)

    # Deduplicate accidental repeated boundary word across adjacent slots (e.g. "waitlist" | "list ...")
    for i in range(len(out) - 1):
        t_cur = str(out[i]["text"]).strip()
        t_nxt = str(out[i + 1]["text"]).strip()
        if re.search(r"\bwaitlist$", t_cur, re.IGNORECASE) and re.match(r"^list\b", t_nxt, re.IGNORECASE):
            out[i]["text"] = re.sub(r"\bwaitlist$", "join wait", t_cur, flags=re.IGNORECASE)
            if t_cur.lower().endswith("join waitlist"):
                out[i]["text"] = re.sub(r"\bjoin\s+waitlist$", "join wait", t_cur, flags=re.IGNORECASE)
    return out


def _crop_for_interval(
    t0: float,
    t1: float,
    timeline_visuals: list[dict[str, Any]],
    archetype: str,
) -> tuple[str, dict[str, float]]:
    speaker_sec = 0.0
    screen_sec = 0.0
    best_overlap = -1.0
    best_chunk: dict[str, Any] | None = None

    for ch in timeline_visuals:
        ov = max(0.0, min(t1, ch["endSec"]) - max(t0, ch["startSec"]))
        if ov <= 0:
            continue
        if ch.get("contentType") == "screen":
            screen_sec += ov
        else:
            speaker_sec += ov
        if ov > best_overlap:
            best_overlap = ov
            best_chunk = ch

    default_crop = {"topRatio": 0.0, "heightRatio": 1.0, "leftRatio": 0.0, "widthRatio": 1.0}
    crop = (best_chunk or {}).get("activeCrop") or default_crop

    if screen_sec > speaker_sec:
        return "browser-showcase", crop
    if archetype == "layercut-halftone":
        return "studio-blend", crop
    return "speaker-card", crop


def _snap_to_sentence_end(
    t_val: float,
    min_t: float,
    max_t: float,
    captions: list[dict[str, Any]],
) -> float:
    if not captions:
        return round(t_val, 3)
    sent_ends = [
        float(c["endSec"])
        for c in captions
        if str(c.get("rawText") or c.get("text") or "").strip().endswith((".", "!", "?", "।"))
    ]
    all_ends = [float(c["endSec"]) for c in captions]
    best = t_val
    best_dist = 999.0
    for c_t in sent_ends:
        if min_t <= c_t <= max_t and abs(c_t - t_val) <= 2.4 and abs(c_t - t_val) < best_dist:
            best = c_t
            best_dist = abs(c_t - t_val)
    if best_dist < 999.0:
        return round(best, 3)
    for c_t in all_ends:
        if min_t <= c_t <= max_t and abs(c_t - t_val) <= 1.4 and abs(c_t - t_val) < best_dist:
            best = c_t
            best_dist = abs(c_t - t_val)
    return round(best, 3)


def _sanitize_beats(
    raw_beats: list[dict[str, Any]],
    total_dur: float,
    timeline_visuals: list[dict[str, Any]],
    archetype: str,
    captions: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    if not raw_beats:
        return []

    is_short = total_dur < 24.0
    min_dur = 1.6 if is_short else 3.2
    max_dur = 6.5 if is_short else 15.5

    raw_beats = sorted(raw_beats, key=lambda x: float(x.get("startSec", 0.0)))
    # Subdivide any overly long trailing/middle beats before sanitizing so no beat stalls for 30-50s
    expanded: list[dict[str, Any]] = []
    for idx, b in enumerate(raw_beats):
        s0 = float(b.get("startSec", 0.0))
        s1 = total_dur if idx == len(raw_beats) - 1 else float(b.get("endSec", min(total_dur, s0 + 6.0)))
        if s1 - s0 > max_dur + 2.0:
            n_sub = max(2, int(round((s1 - s0) / (9.5 if not is_short else 4.5))))
            step = (s1 - s0) / n_sub
            for k in range(n_sub):
                sub = dict(b)
                sub["startSec"] = s0 + k * step
                sub["endSec"] = s0 + (k + 1) * step
                if k > 0:
                    if sub.get("stageKind") == "full-stage":
                        sub["stageKind"] = "studio-blend" if archetype == "layercut-halftone" else "speaker-card"
                    overlapping_caps = [
                        c["text"] for c in captions
                        if float(c["endSec"]) > sub["startSec"] and float(c["startSec"]) < sub["endSec"]
                    ]
                    if overlapping_caps:
                        words_slice = " ".join(overlapping_caps).split()
                        sub["lead"] = _trim_words(" ".join(words_slice[:6]), 46)
                        sub["hero"] = f"{_trim_words(str(b.get('hero', 'POINT')), 18)} · {k + 1}"
                        sub.pop("microCards", None)
                expanded.append(sub)
        else:
            expanded.append(b)

    cleaned: list[dict[str, Any]] = []
    cursor = 0.0
    total_count = len(expanded)
    used_toggle = False
    last_hero = ""

    for idx, b in enumerate(expanded):
        t0 = cursor
        raw_t1 = float(b.get("endSec", min(total_dur, t0 + 6.0)))
        if idx == total_count - 1:
            t1 = total_dur
        else:
            t1 = _snap_to_sentence_end(
                raw_t1,
                t0 + min_dur,
                min(total_dur - min_dur, t0 + max_dur),
                captions,
            )
            t1 = min(total_dur - 1.2, max(t0 + min_dur, t1))
        if t1 - t0 < 1.0:
            continue
        cursor = t1

        detected_stage, crop = _crop_for_interval(t0, t1, timeline_visuals, archetype)
        stage_kind = str(b.get("stageKind") or detected_stage)
        if stage_kind not in VALID_STAGE_KINDS:
            stage_kind = detected_stage
        if detected_stage == "browser-showcase":
            stage_kind = "browser-showcase"
        elif stage_kind == "browser-showcase":
            stage_kind = detected_stage
        if archetype == "layercut-halftone" and stage_kind == "speaker-card":
            stage_kind = "studio-blend"
        # Keep full-stage B-roll punchy (never longer than 10s without returning to speaker)
        if stage_kind == "full-stage" and (t1 - t0) > 10.5 and detected_stage != "browser-showcase":
            stage_kind = "studio-blend" if archetype == "layercut-halftone" else "speaker-card"

        kind = str(b.get("kind") or "studio-hook")
        if kind not in VALID_KINDS:
            kind = "studio-hook"
        sec_col = str(b.get("secondaryColor") or "green")
        if sec_col not in VALID_SEC_COLORS:
            sec_col = "green"
        sfx = str(b.get("sfx") or "pop")
        if sfx not in VALID_SFX:
            sfx = "pop"

        hero = _trim_words(str(b.get("hero") or f"POINT {len(cleaned) + 1}"), 28)
        if hero.lower() == last_hero.lower():
            hero = f"{_trim_words(hero, 18)} · {len(cleaned) + 1}"
        last_hero = hero

        toggle_pill = None
        if (
            not used_toggle
            and 0 < idx < total_count - 1
            and stage_kind != "browser-showcase"
            and isinstance(b.get("togglePill"), dict)
            and b["togglePill"].get("offLabel")
            and b["togglePill"].get("onLabel")
        ):
            tp = b["togglePill"]
            toggle_pill = {
                "offLabel": str(tp["offLabel"])[:24],
                "onLabel": str(tp["onLabel"])[:24],
                "switchDelaySec": max(0.4, min(4.0, float(tp.get("switchDelaySec", 1.6)))),
            }
            used_toggle = True

        micro_cards = []
        if not toggle_pill:
            for mc in (b.get("microCards") or [])[:2]:
                if not isinstance(mc, dict) or not mc.get("title"):
                    continue
                tone = str(mc.get("tone") or "neutral")
                if tone not in VALID_TONES:
                    tone = "neutral"
                pos = "below" if stage_kind == "browser-showcase" else str(mc.get("position") or "above")
                if pos not in ("above", "below"):
                    pos = "above"
                micro_cards.append({
                    "title": str(mc["title"])[:32],
                    "subtitle": str(mc.get("subtitle") or "")[:44],
                    "icon": str(mc.get("icon") or "•")[:3],
                    "tone": tone,
                    "rotateDeg": float(mc.get("rotateDeg", -2.5 if len(micro_cards) == 0 else 2.5)),
                    "delayFrames": max(0, min(90, int(mc.get("delayFrames", 16 if len(micro_cards) == 0 else 48)))),
                    "position": pos,
                })

        target_reticle = None
        if stage_kind == "browser-showcase" and isinstance(b.get("targetReticle"), dict):
            tr = b["targetReticle"]
            try:
                target_reticle = {
                    "xPercent": max(8.0, min(92.0, float(tr["xPercent"]))),
                    "yPercent": max(8.0, min(92.0, float(tr["yPercent"]))),
                    "label": str(tr.get("label") or "")[:24] or None,
                }
            except (KeyError, TypeError, ValueError):
                target_reticle = None

        badge_tone = str(b.get("cardBadgeTone") or "blue")
        if badge_tone not in VALID_BADGE_TONES:
            badge_tone = "blue"
        step_side = str(b.get("stepSide") or "right")
        if step_side not in ("left", "right"):
            step_side = "right"

        chart_bars = None
        if kind == "chart-card" and isinstance(b.get("chartBars"), list) and len(b["chartBars"]) >= 2:
            chart_bars = [max(10, min(100, int(round(float(v))))) for v in b["chartBars"][:6]]

        is_last = idx == total_count - 1
        beat_obj: dict[str, Any] = {
            "id": f"beat-{len(cleaned) + 1}",
            "startSec": round(t0, 3),
            "endSec": round(t1, 3),
            "kind": kind,
            "badge": _trim_words(str(b.get("topPillLabel") or b.get("badge") or f"Scene {len(cleaned) + 1}"), 36),
            "lead": _trim_words(str(b.get("lead") or ""), 54),
            "hero": hero,
            "topPillLabel": _trim_words(str(b.get("topPillLabel") or b.get("badge") or f"Scene {len(cleaned) + 1}"), 42),
            "topPillDot": str(b.get("topPillDot") or "#3B82F6"),
            "secondaryColor": sec_col,
            "condensedHero": bool(b.get("condensedHero", False)),
            "stageKind": stage_kind,
            "layout": "full-stage" if stage_kind == "full-stage" else "above-head",
            "sfx": sfx,
            "zoomFrom": max(0.94, min(1.8, float(b.get("zoomFrom", 1.0)))),
            "zoomTo": max(0.94, min(1.85, float(b.get("zoomTo", 1.12 if stage_kind == "browser-showcase" else 1.04)))),
            "zoomOriginX": str(b.get("zoomOriginX") or "50%"),
            "zoomOriginY": str(b.get("zoomOriginY") or "50%"),
            "activeCrop": crop,
        }
        if b.get("topPillTag"):
            beat_obj["topPillTag"] = str(b["topPillTag"])[:24]
        if b.get("eyebrow"):
            beat_obj["eyebrow"] = str(b["eyebrow"])[:32]
        if b.get("stepNumber") and kind == "studio-step":
            beat_obj["stepNumber"] = str(b["stepNumber"])[:4]
            beat_obj["stepSide"] = step_side
        if b.get("cardBadgeText") and stage_kind == "browser-showcase":
            beat_obj["cardBadgeText"] = str(b["cardBadgeText"])[:30]
            beat_obj["cardBadgeTone"] = badge_tone
        if micro_cards:
            beat_obj["microCards"] = micro_cards
        if toggle_pill:
            beat_obj["togglePill"] = toggle_pill
        if target_reticle:
            beat_obj["targetReticle"] = target_reticle
        if bool(b.get("saveSticker")) and is_last:
            beat_obj["saveSticker"] = True
        if b.get("metricValue") and kind in ("chart-card", "glass-plate"):
            beat_obj["metricValue"] = str(b["metricValue"])[:16]
        if chart_bars:
            beat_obj["chartBars"] = chart_bars
        if bool(b.get("speakerSettle")) and stage_kind != "full-stage":
            beat_obj["speakerSettle"] = True
        if b.get("altHero"):
            beat_obj["altHero"] = _trim_words(str(b["altHero"]), 28)
            if b.get("altLead"):
                beat_obj["altLead"] = _trim_words(str(b["altLead"]), 52)
            beat_obj["altHeroDelaySec"] = max(0.8, min(4.5, float(b.get("altHeroDelaySec", 1.9))))
        if isinstance(b.get("checklistItems"), list) and len(b["checklistItems"]) >= 2:
            beat_obj["checklistItems"] = [
                _trim_words(str(item), 42) for item in b["checklistItems"][:4] if str(item).strip()
            ]
        if b.get("imageSrc"):
            beat_obj["imageSrc"] = str(b["imageSrc"])

        cleaned.append(beat_obj)

    if cleaned:
        cleaned[0]["startSec"] = 0.0
        cleaned[-1]["endSec"] = round(total_dur, 3)
    return cleaned


def _direct_story_beats(
    title: str,
    total_dur: float,
    clean_captions: list[dict[str, Any]],
    timeline_visuals: list[dict[str, Any]],
    style_profile: dict[str, Any],
) -> list[dict[str, Any]] | None:
    archetype = style_profile.get("layoutArchetype", "studio-director")
    accent = style_profile.get("theme", {}).get("accent", "#22C55E")
    is_short = total_dur < 24.0
    target_beats = "4 to 5" if is_short else "8 to 11"

    transcript_lines = "\n".join(
        f"[{c['startSec']:.2f}-{c['endSec']:.2f}] {c['text']}"
        for c in clean_captions
    )
    visual_summary = [
        {"startSec": ch["startSec"], "endSec": ch["endSec"], "contentType": ch["contentType"]}
        for ch in timeline_visuals
    ]

    prompt = f"""You are a senior Antigravity / HyperFrames + Remotion Motion Director.
Design the complete visual scene timeline for this vertical reel (1080x1920) spanning the ENTIRE duration `0.00s` to `{total_dur:.2f}s`.

REEL DETAILS:
- Title: {title}
- Duration: {total_dur:.2f}s (MUST cover 0.00s all the way to {total_dur:.2f}s evenly!)
- Style archetype: {archetype} (accent: {accent})
- Detected camera vs screen windows: {json.dumps(visual_summary)}

CLEAN TIMED TRANSCRIPT:
{transcript_lines}

RETURN STRICT COMPACT JSON ONLY (`{{"beats": [...]}}`, omit null/false/empty fields):
{{
  "beats": [
    {{
      "startSec": 0.0,
      "endSec": 10.5,
      "kind": "studio-hook" | "studio-toggle" | "studio-step" | "studio-cta" | "chart-card" | "kinetic-title" | "glass-plate",
      "stageKind": "speaker-card" | "browser-showcase" | "studio-blend" | "full-stage",
      "topPillLabel": "<2-4 word HUD label>",
      "topPillDot": "#3B82F6" | "#22C55E" | "#EF4444",
      "topPillTag": "<optional short green badge>",
      "hero": "<UNIQUE 1-3 word thematic headline (editorial English/clean Hinglish)>",
      "lead": "<3-6 word clean descriptive subtitle>",
      "secondaryColor": "green" | "red" | "blue" | "dark",
      "condensedHero": false,
      "stepNumber": "1",
      "stepSide": "right",
      "cardBadgeText": "<only for browser-showcase>",
      "cardBadgeTone": "blue" | "green" | "red",
      "microCards": [{{"title": "<short point>", "subtitle": "<3-5 word note>", "icon": "!" | "?" | "✕" | "✓" | "→" | "★", "tone": "red" | "green" | "blue", "rotateDeg": -3, "delayFrames": 16, "position": "above" | "below"}}],
      "togglePill": {{"offLabel": "<before state>", "onLabel": "<after state>", "switchDelaySec": 1.6}},
      "speakerSettle": true,
      "altHero": "<optional mid-beat flip headline>",
      "altLead": "<optional mid-beat flip subtitle>",
      "altHeroDelaySec": 1.9,
      "checklistItems": ["<short point 1>", "<short point 2>", "<short point 3>"],
      "targetReticle": {{"xPercent": 62, "yPercent": 46, "label": "<click label>"}},
      "saveSticker": true,
      "zoomFrom": 1.0,
      "zoomTo": 1.08,
      "sfx": "whoosh" | "pop" | "chime" | "impact" | "switch" | "mouse-click" | "ding" | "click-soft"
    }}
  ]
}}

CRITICAL PACING & DESIGN RULES:
1. FULL-REEL COVERAGE (NEVER EXCEED 14s PER BEAT): Create {target_beats} contiguous beats covering ALL `0.00s` to `{total_dur:.2f}s` evenly! Keep every beat ~5s to 13s long — split long sections cleanly into focused sub-beats, each with its OWN unique `hero` & `lead`.
2. STRICTLY GROUNDED IN TRANSCRIPT: NEVER invent cliché dramas ("Work, fatigue, always tomorrow", "Generational Echo", "Buried Feelings"). Pull EVERY headline, comparison card, and concrete example directly from what the speaker ACTUALLY said in that exact time window!
3. SENTENCE-ALIGNED BOUNDARIES: Every beat's `startSec` and `endSec` MUST snap to the exact end of a spoken sentence or complete thought (`endSec` from transcript above). NEVER break a sentence across a beat cut.
4. REAL EDITORIAL VISUAL ELEMENTS:
   - When `contentType == "screen"`, set `stageKind: "browser-showcase"` with smooth zoom + `cardBadgeText`.
   - When `contentType == "speaker"`: use `"{'studio-blend' if archetype == 'layercut-halftone' else 'speaker-card'}"`, AND turn 1 or 2 genuine contrast/takeaway beats (3s-7s each, only if the reel >= 12s) into `stageKind: "full-stage"` with 2 concrete contrasting `microCards` (ALWAYS use topic-specific `hero` & `lead` from the spoken words — NEVER generic meta-labels like "Tilted Contrast", "Real Comparison", or "Before/After"!) or a recap card!
   - Also put 1-2 concrete `microCards` on key `speaker` beats (`position: "above"`) so the top visual zone shows clear structured elements, NEVER empty decorative noise!
   - `togglePill` MAY appear on AT MOST ONE `studio-toggle` beat. `saveSticker: true` ONLY on the final `studio-cta` beat.
   - ZERO topic leakage: NEVER mention VPN, OTP, Waitlist, etc. unless actually in THIS transcript!
"""

    for attempt in range(2):
        try:
            plan = _call_anthropic_json(prompt, max_tokens=4096)
            if isinstance(plan, dict) and plan.get("beats"):
                beats = _sanitize_beats(
                    plan["beats"], total_dur, timeline_visuals, archetype, clean_captions
                )
                if beats:
                    return beats
        except Exception as err:
            if attempt == 1:
                print(f"[ai_director] beat direction err: {type(err).__name__}", file=sys.stderr)
    return None


def generate_ai_edit_plan(
    title: str,
    total_dur: float,
    base_captions: list[dict[str, Any]],
    timeline_visuals: list[dict[str, Any]],
    style_profile: dict[str, Any],
) -> tuple[list[dict[str, Any]] | None, list[dict[str, Any]]]:
    """Run 2-stage AI Director: full Hinglish/English caption polish + sentence-locked story beats."""
    clean_captions = _proofread_all_captions(base_captions, title)
    beats = _direct_story_beats(
        title, total_dur, clean_captions, timeline_visuals, style_profile
    )
    return beats, clean_captions
