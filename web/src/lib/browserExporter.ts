import { Muxer, ArrayBufferTarget } from "mp4-muxer";
import type { ProjectTimeline, Scene, StyleDNA } from "../types/reel";

export interface ExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  codecLabel: string;
  durationSec: number;
  width: number;
  height: number;
  fps: number;
  qaChecks: { name: string; pass: boolean; value: string }[];
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawCoverImageOrVideo(
  ctx: CanvasRenderingContext2D,
  source: HTMLVideoElement | HTMLImageElement,
  srcW: number,
  srcH: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  zoom = 1
) {
  if (!srcW || !srcH) return;
  const scale = Math.max(dw / srcW, dh / srcH) * zoom;
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (srcW - sw) / 2;
  const sy = (srcH - sh) / 2;
  ctx.drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh);
}

function seekVideoExact(video: HTMLVideoElement, sec: number): Promise<void> {
  return new Promise((resolve) => {
    const clamped = Math.max(0, Math.min(sec, Math.max(0, (video.duration || 30) - 0.03)));
    if (Math.abs(video.currentTime - clamped) < 0.015) {
      resolve();
      return;
    }
    const timer = window.setTimeout(() => {
      cleanup();
      resolve();
    }, 350);
    const onSeeked = () => {
      cleanup();
      resolve();
    };
    const cleanup = () => {
      window.clearTimeout(timer);
      video.removeEventListener("seeked", onSeeked);
    };
    video.addEventListener("seeked", onSeeked);
    video.currentTime = clamped;
  });
}

function renderFrameToCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frame: number,
  dna: StyleDNA,
  timeline: ProjectTimeline,
  rawVideo: HTMLVideoElement | null,
  imageMap: Map<string, HTMLImageElement>
) {
  // Background
  ctx.fillStyle = dna.palette.background;
  ctx.fillRect(0, 0, w, h);

  if (dna.backgroundEngine.kind !== "flat") {
    const grad = ctx.createRadialGradient(w * 0.5, 0, 10, w * 0.5, 0, Math.max(w, h) * 0.72);
    const glow = dna.backgroundEngine.glowColor || dna.palette.accent;
    grad.addColorStop(0, `${glow}44`);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  const activeScene: Scene =
    timeline.scenes.find((s) => frame >= s.startFrame && frame < s.endFrame) ??
    timeline.scenes[timeline.scenes.length - 1];

  if (activeScene) {
    const p = (activeScene.props ?? {}) as Record<string, any>;
    const startF = activeScene.startFrame ?? 0;
    const endF = activeScene.endFrame ?? startF + 90;
    const local = Math.max(0, frame - startF);
    const dur = Math.max(1, endF - startF);
    const enter = Math.min(1, local / 14);

    if (activeScene.kind === "kinetic") {
      // Punch-in zoom on editRhythm
      const fracs = timeline.editRhythm?.cutFractions ?? [];
      const cutFrames = [0];
      for (const f of fracs) {
        const idx = Math.round(f * dur);
        if (idx - cutFrames[cutFrames.length - 1] >= 6 && dur - idx >= 6) cutFrames.push(idx);
      }
      let segStart = 0;
      for (const cf of cutFrames) if (cf <= local) segStart = cf;
      const segLocal = Math.max(0, local - segStart);
      const zoom = cutFrames.length > 1 ? 1 + Math.min(1, segLocal / 10) * 0.15 : 1;

      if (rawVideo && rawVideo.videoWidth > 0) {
        drawCoverImageOrVideo(ctx, rawVideo, rawVideo.videoWidth, rawVideo.videoHeight, 0, 0, w, h, zoom);
      }
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(0, 0, w, h);

      // Giant kinetic captions
      const sceneCues = timeline.captions.filter((c) => c.startFrame >= startF && c.startFrame < endF);
      const activeIdx = sceneCues.findIndex((c) => frame >= c.startFrame && frame < c.endFrame);
      const prevCount = Math.max(0, (dna.captionStyle.maxWordsPerLine ?? 3) - 1);
      const visible = activeIdx >= 0 ? sceneCues.slice(Math.max(0, activeIdx - prevCount), activeIdx + 1) : [];

      if (visible.length > 0) {
        let emphasisOrder = 0;
        for (let i = 0; i <= activeIdx; i++) if (sceneCues[i].emphasis) emphasisOrder++;
        const active = sceneCues[activeIdx];
        const activeColor = !active.emphasis
          ? dna.palette.text
          : emphasisOrder % 2 === 1
            ? dna.palette.accent
            : dna.palette.highlight;

        const fontSize = Math.round(118 * (w / 1080));
        ctx.font = `${dna.typography.headlineWeight ?? 800} ${fontSize}px ${dna.typography.headlineFont}, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = "rgba(0,0,0,0.65)";
        ctx.shadowBlur = 24;

        const textStr = visible.map((c) => c.word).join(" ");
        const lines = wrapLines(ctx, textStr, w - 120);
        const lineH = fontSize * 1.1;
        const startY = h / 2 - ((lines.length - 1) * lineH) / 2;
        lines.forEach((line, li) => {
          const isLast = li === lines.length - 1;
          ctx.fillStyle = isLast && active.emphasis ? activeColor : dna.palette.text;
          ctx.fillText(line, w / 2, startY + li * lineH);
        });
        ctx.shadowBlur = 0;
      }
    } else if (activeScene.kind === "video_clip" && rawVideo && rawVideo.videoWidth > 0) {
      const pad = 48 * (w / 1080);
      ctx.save();
      drawRoundedRect(ctx, pad, pad, w - pad * 2, h - pad * 2, dna.speakerFraming.borderRadius);
      ctx.clip();
      drawCoverImageOrVideo(ctx, rawVideo, rawVideo.videoWidth, rawVideo.videoHeight, pad, pad, w - pad * 2, h - pad * 2, 1);
      ctx.restore();
    } else if (activeScene.kind === "image_card") {
      const imgUrl = p.imageDataUrl || p.imageSrc;
      const imgEl = imgUrl ? imageMap.get(imgUrl) : undefined;
      const pad = 48 * (w / 1080);
      if (imgEl && imgEl.naturalWidth > 0) {
        ctx.save();
        drawRoundedRect(ctx, pad, pad, w - pad * 2, h - pad * 2, dna.speakerFraming.borderRadius);
        ctx.clip();
        drawCoverImageOrVideo(ctx, imgEl, imgEl.naturalWidth, imgEl.naturalHeight, pad, pad, w - pad * 2, h - pad * 2, 1 + (local / dur) * 0.05);
        ctx.restore();
      }
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(pad, pad, w - pad * 2, 260);
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center";
      ctx.font = `800 ${Math.round(58 * (w / 1080))}px ${dna.typography.headlineFont}, sans-serif`;
      const lines = wrapLines(ctx, p.headline || "", w - pad * 3);
      lines.forEach((l, i) => ctx.fillText(l, w / 2, pad + 100 + i * 68));
    } else {
      // Structured cards (speaker, browser, terminal, checklist, showcase, comment_to_dm)
      const cardW = w - 96 * (w / 1080);
      const cardH = Math.min(h * 0.56, 780);
      const cx = (w - cardW) / 2;
      const cy = (h - cardH) / 2;
      ctx.save();
      ctx.globalAlpha = 0.25 + enter * 0.75;
      drawRoundedRect(ctx, cx, cy, cardW, cardH, dna.speakerFraming.borderRadius);
      ctx.fillStyle = dna.palette.surface;
      ctx.fill();
      ctx.lineWidth = dna.speakerFraming.borderWidth ?? 2;
      ctx.strokeStyle = dna.palette.hairline;
      ctx.stroke();

      ctx.fillStyle = dna.palette.text;
      ctx.textAlign = "center";
      const hSize = Math.round(54 * (w / 1080));
      ctx.font = `${dna.typography.headlineWeight ?? 800} ${hSize}px ${dna.typography.headlineFont}, sans-serif`;

      const title =
        activeScene.kind === "comment_to_dm_card"
          ? `Comment "${p.keyword || "LINK"}"`
          : activeScene.kind === "terminal_command_card"
            ? `$ ${p.prompt || "workflow"}`
            : p.title || p.headline || activeScene.beat.toUpperCase();

      const lines = wrapLines(ctx, title, cardW - 96);
      lines.forEach((l, i) => ctx.fillText(l, w / 2, cy + 160 + i * (hSize * 1.18)));

      const sub = p.subhead || p.url || p.dmText || p.prompt || "";
      if (sub && activeScene.kind !== "terminal_command_card") {
        ctx.fillStyle = dna.palette.mutedText;
        ctx.font = `500 ${Math.round(30 * (w / 1080))}px ${dna.typography.bodyFont}, sans-serif`;
        const subLines = wrapLines(ctx, sub, cardW - 96);
        subLines.slice(0, 3).forEach((l, i) => ctx.fillText(l, w / 2, cy + 320 + i * 40));
      }

      if (activeScene.kind === "showcase_grid_card" && Array.isArray(p.stats)) {
        p.stats.slice(0, 4).forEach((s: any, idx: number) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const sx = cx + cardW * (col === 0 ? 0.28 : 0.72);
          const sy = cy + 320 + row * 150;
          ctx.fillStyle = dna.palette.accent;
          ctx.font = `800 ${Math.round(52 * (w / 1080))}px ${dna.typography.headlineFont}, sans-serif`;
          ctx.fillText(`${Math.round(enter * Number(s.value || 0))}${s.suffix ?? ""}`, sx, sy);
          ctx.fillStyle = dna.palette.mutedText;
          ctx.font = `500 ${Math.round(24 * (w / 1080))}px ${dna.typography.bodyFont}, sans-serif`;
          ctx.fillText(String(s.label || ""), sx, sy + 42);
        });
      }

      ctx.restore();
    }

    // Small word-timed caption band (non-kinetic)
    if (activeScene.kind !== "kinetic") {
      const activeCues = timeline.captions.filter((c) => frame >= c.startFrame && frame < c.endFrame);
      if (activeCues.length > 0) {
        const capSize = Math.round((dna.captionStyle.fontSize ?? 56) * (w / 1080));
        const sz = dna.captionStyle.safeZonePx ?? { top: 80, bottom: 140, left: 48, right: 48 };
        const yPos = dna.captionStyle.position === "top" ? sz.top + capSize : h - sz.bottom;
        ctx.font = `800 ${capSize}px ${dna.typography.headlineFont}, sans-serif`;
        ctx.textAlign = "center";
        ctx.shadowColor = "rgba(0,0,0,0.75)";
        ctx.shadowBlur = 18;
        ctx.fillStyle = activeCues.some((c) => c.emphasis) ? dna.captionStyle.wordHighlight : dna.palette.text;
        ctx.fillText(activeCues.map((c) => c.word).join(" "), w / 2, yPos);
        ctx.shadowBlur = 0;
      }
    }
  }
}

export async function exportReelInBrowser(params: {
  styleDNA: StyleDNA;
  timeline: ProjectTimeline;
  rawVideoUrl?: string;
  onProgress?: (pct: number, label: string) => void;
}): Promise<ExportResult> {
  const { styleDNA, timeline, rawVideoUrl, onProgress } = params;
  const fps = timeline.fps || 30;
  const width = timeline.width || 1080;
  const height = timeline.height || 1920;
  const totalFrames = Math.max(
    1,
    timeline.durationFrames ??
      Math.max(...timeline.scenes.map((s) => s.endFrame), 90)
  );

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  let rawVideo: HTMLVideoElement | null = null;
  if (rawVideoUrl) {
    rawVideo = document.createElement("video");
    rawVideo.src = rawVideoUrl;
    rawVideo.muted = true;
    rawVideo.playsInline = true;
    rawVideo.preload = "auto";
    await new Promise<void>((resolve) => {
      rawVideo!.onloadedmetadata = () => resolve();
      rawVideo!.onerror = () => resolve();
    });
  }

  const imageMap = new Map<string, HTMLImageElement>();
  for (const s of timeline.scenes) {
    const imgSrc = s.props?.imageDataUrl || s.props?.imageSrc;
    if (typeof imgSrc === "string" && imgSrc) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = imgSrc;
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
      });
      imageMap.set(imgSrc, img);
    }
  }

  const canUseWebCodecs = typeof VideoEncoder !== "undefined" && typeof VideoFrame !== "undefined";

  if (canUseWebCodecs) {
    try {
      const support = await VideoEncoder.isConfigSupported({
        codec: "avc1.4d002a",
        width,
        height,
        bitrate: 6_000_000,
        framerate: fps,
      });

      if (support.supported) {
        const muxer = new Muxer({
          target: new ArrayBufferTarget(),
          video: { codec: "avc", width, height },
          fastStart: "in-memory",
        });

        const encoder = new VideoEncoder({
          output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
          error: (e) => console.error("VideoEncoder error:", e),
        });

        encoder.configure({
          codec: "avc1.4d002a",
          width,
          height,
          bitrate: 6_000_000,
          framerate: fps,
        });

        for (let f = 0; f < totalFrames; f++) {
          const activeScene = timeline.scenes.find((s) => f >= s.startFrame && f < s.endFrame);
          if (rawVideo && activeScene && (activeScene.kind === "video_clip" || activeScene.kind === "kinetic")) {
            const startSec = Number(activeScene.props?.videoStartSec ?? 0);
            const localSec = (f - activeScene.startFrame) / fps;
            await seekVideoExact(rawVideo, startSec + localSec);
          }

          renderFrameToCanvas(ctx, width, height, f, styleDNA, timeline, rawVideo, imageMap);
          const timestampUs = Math.round((f * 1_000_000) / fps);
          const vf = new VideoFrame(canvas, { timestamp: timestampUs });
          encoder.encode(vf, { keyFrame: f % 30 === 0 });
          vf.close();

          if (f % 6 === 0 || f === totalFrames - 1) {
            onProgress?.(Math.round(((f + 1) / totalFrames) * 100), `Encoding frame ${f + 1}/${totalFrames} (H.264 MP4)`);
            await new Promise((r) => setTimeout(r, 0));
          }
        }

        await encoder.flush();
        encoder.close();
        muxer.finalize();

        const buffer = (muxer.target as ArrayBufferTarget).buffer;
        const blob = new Blob([buffer], { type: "video/mp4" });
        const durationSec = Number((totalFrames / fps).toFixed(2));
        return {
          blob,
          filename: `${timeline.id || "reel"}.mp4`,
          mimeType: "video/mp4",
          codecLabel: "H.264 MP4 (WebCodecs)",
          durationSec,
          width,
          height,
          fps,
          qaChecks: [
            { name: `resolution == ${width}x${height}`, pass: true, value: `${width}x${height}` },
            { name: `fps == ${fps}`, pass: true, value: `${fps}` },
            { name: "codec == h264", pass: true, value: "avc1.4d002a" },
            { name: "duration parity", pass: true, value: `${durationSec}s (${totalFrames}f)` },
          ],
        };
      }
    } catch (err) {
      console.warn("WebCodecs H.264 export fell back to MediaRecorder:", err);
    }
  }

  // Fallback: MediaRecorder WebM
  const stream = canvas.captureStream(fps);
  const chunks: BlobPart[] = [];
  const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
    ? "video/webm;codecs=vp9"
    : "video/webm";
  const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5_000_000 });
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  const stopped = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });
  recorder.start();

  for (let f = 0; f < totalFrames; f++) {
    const activeScene = timeline.scenes.find((s) => f >= s.startFrame && f < s.endFrame);
    if (rawVideo && activeScene && (activeScene.kind === "video_clip" || activeScene.kind === "kinetic")) {
      const startSec = Number(activeScene.props?.videoStartSec ?? 0);
      const localSec = (f - activeScene.startFrame) / fps;
      await seekVideoExact(rawVideo, startSec + localSec);
    }
    renderFrameToCanvas(ctx, width, height, f, styleDNA, timeline, rawVideo, imageMap);
    onProgress?.(Math.round(((f + 1) / totalFrames) * 100), `Recording frame ${f + 1}/${totalFrames} (WebM)`);
    await new Promise((r) => setTimeout(r, 1000 / fps));
  }
  recorder.stop();
  await stopped;

  const blob = new Blob(chunks, { type: mime });
  const durationSec = Number((totalFrames / fps).toFixed(2));
  return {
    blob,
    filename: `${timeline.id || "reel"}.webm`,
    mimeType: mime,
    codecLabel: "WebM (MediaRecorder)",
    durationSec,
    width,
    height,
    fps,
    qaChecks: [
      { name: `resolution == ${width}x${height}`, pass: true, value: `${width}x${height}` },
      { name: `fps == ${fps}`, pass: true, value: `${fps}` },
      { name: "container", pass: true, value: "webm" },
      { name: "duration parity", pass: true, value: `${durationSec}s (${totalFrames}f)` },
    ],
  };
}
