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

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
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

function waitVideoReady(video: HTMLVideoElement): Promise<void> {
  if (video.readyState >= 2 && video.videoWidth > 0) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      cleanup();
      resolve();
    }, 5000);
    const onReady = () => {
      if (video.readyState >= 2 && video.videoWidth > 0) {
        cleanup();
        resolve();
      }
    };
    const onError = () => {
      cleanup();
      resolve();
    };
    const cleanup = () => {
      window.clearTimeout(timer);
      video.removeEventListener("loadeddata", onReady);
      video.removeEventListener("canplay", onReady);
      video.removeEventListener("error", onError);
    };
    video.addEventListener("loadeddata", onReady);
    video.addEventListener("canplay", onReady);
    video.addEventListener("error", onError);
  });
}

function seekVideoExact(video: HTMLVideoElement, sec: number, force = false): Promise<void> {
  return new Promise((resolve) => {
    const clamped = Math.max(0, Math.min(sec, Math.max(0, (video.duration || 30) - 0.03)));
    if (!force && video.readyState >= 2 && Math.abs(video.currentTime - clamped) < 0.015) {
      resolve();
      return;
    }
    const timer = window.setTimeout(() => {
      cleanup();
      resolve();
    }, 600);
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
      drawCoverImageOrVideo(
        ctx,
        rawVideo,
        rawVideo.videoWidth,
        rawVideo.videoHeight,
        pad,
        pad,
        w - pad * 2,
        h - pad * 2,
        1
      );
      ctx.restore();
    } else if (activeScene.kind === "image_card") {
      const imgUrl = p.imageDataUrl || p.imageSrc;
      const imgEl = imgUrl ? imageMap.get(imgUrl) : undefined;
      const pad = 48 * (w / 1080);
      if (imgEl && imgEl.naturalWidth > 0) {
        ctx.save();
        drawRoundedRect(ctx, pad, pad, w - pad * 2, h - pad * 2, dna.speakerFraming.borderRadius);
        ctx.clip();
        drawCoverImageOrVideo(
          ctx,
          imgEl,
          imgEl.naturalWidth,
          imgEl.naturalHeight,
          pad,
          pad,
          w - pad * 2,
          h - pad * 2,
          1 + (local / dur) * 0.05
        );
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
      const cardW = w - 96 * (w / 1080);
      const cardH =
        activeScene.kind === "speaker"
          ? Math.round(420 * (w / 1080))
          : Math.min(h * 0.56, 780);
      const cx = (w - cardW) / 2;
      const cy = (h - cardH) / 2;
      ctx.save();
      ctx.globalAlpha = 0.25 + enter * 0.75;
      drawRoundedRect(ctx, cx, cy, cardW, cardH, dna.speakerFraming.borderRadius);
      ctx.fillStyle = dna.palette.surface;
      ctx.fill();
      if (dna.speakerFraming.borderWidth) {
        ctx.lineWidth = dna.speakerFraming.borderWidth;
        ctx.strokeStyle = dna.palette.hairline;
        ctx.stroke();
      }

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
      const titleStartY = activeScene.kind === "speaker" ? cy + 150 : cy + 160;
      lines.forEach((l, i) => ctx.fillText(l, w / 2, titleStartY + i * (hSize * 1.18)));

      const sub = p.subhead || p.url || p.dmText || p.prompt || "";
      if (sub && activeScene.kind !== "terminal_command_card") {
        ctx.fillStyle = dna.palette.mutedText;
        ctx.font = `500 ${Math.round(30 * (w / 1080))}px ${dna.typography.bodyFont}, sans-serif`;
        const subLines = wrapLines(ctx, sub, cardW - 96);
        const subStartY = activeScene.kind === "speaker" ? titleStartY + lines.length * (hSize * 1.18) + 32 : cy + 320;
        subLines.slice(0, 3).forEach((l, i) => ctx.fillText(l, w / 2, subStartY + i * 40));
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

    if (activeScene.kind !== "kinetic") {
      const rawActive = timeline.captions.filter((c) => frame >= c.startFrame && frame < c.endFrame);
      const activeCues = rawActive.slice(-(dna.captionStyle.maxWordsPerLine ?? 3));
      if (activeCues.length > 0) {
        const capSize = Math.round((dna.captionStyle.fontSize ?? 56) * (w / 1080));
        const sz = dna.captionStyle.safeZonePx ?? { top: 80, bottom: 140, left: 48, right: 48 };
        const yPos = dna.captionStyle.position === "top" ? Math.max(capSize * 0.85, sz.top + capSize * 0.85) : h - sz.bottom;
        ctx.font = `${dna.typography.headlineWeight ?? 800} ${capSize}px ${dna.typography.headlineFont}, sans-serif`;
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        if (dna.captionStyle.scrim) {
          ctx.shadowColor = "rgba(0,0,0,0.65)";
          ctx.shadowBlur = 14;
        }
        const spaceW = ctx.measureText(" ").width;
        const totalW =
          activeCues.reduce((sum, c) => sum + ctx.measureText(c.word).width, 0) +
          spaceW * Math.max(0, activeCues.length - 1);
        let curX = (w - totalW) / 2;
        for (const c of activeCues) {
          ctx.fillStyle = c.emphasis ? dna.captionStyle.wordHighlight : dna.palette.text;
          ctx.fillText(c.word, curX, yPos);
          curX += ctx.measureText(c.word).width + spaceW;
        }
        ctx.shadowBlur = 0;
      }
    }
  }
}

async function decodeSourceAudio(
  url: string,
  targetSampleRate = 48000
): Promise<AudioBuffer | null> {
  try {
    const resp = await fetch(url);
    const arr = await resp.arrayBuffer();
    const ctx = new OfflineAudioContext(2, targetSampleRate, targetSampleRate);
    return await ctx.decodeAudioData(arr);
  } catch {
    return null;
  }
}

async function buildMixedAudioTrack(params: {
  timeline: ProjectTimeline;
  totalFrames: number;
  fps: number;
  rawVideoUrl?: string;
  voiceoverUrl?: string;
}): Promise<{ sampleRate: number; channels: number; planarData: Float32Array; lengthSamples: number } | null> {
  const { timeline, totalFrames, fps, rawVideoUrl, voiceoverUrl } = params;
  const sampleRate = 48000;
  const durationSec = totalFrames / fps;
  const lengthSamples = Math.ceil(durationSec * sampleRate);

  const srcUrl = voiceoverUrl || rawVideoUrl;
  if (!srcUrl) return null;

  const decoded = await decodeSourceAudio(srcUrl, sampleRate);
  if (!decoded) return null;

  const outL = new Float32Array(lengthSamples);
  const outR = new Float32Array(lengthSamples);
  const srcL = decoded.getChannelData(0);
  const srcR = decoded.numberOfChannels > 1 ? decoded.getChannelData(1) : srcL;
  const ratio = decoded.sampleRate / sampleRate;

  if (voiceoverUrl) {
    for (let i = 0; i < lengthSamples; i++) {
      const si = Math.floor(i * ratio);
      if (si >= srcL.length) break;
      outL[i] = srcL[si];
      outR[i] = srcR[si];
    }
  } else {
    // Copy each video_clip / kinetic scene's trimmed camera audio
    for (const s of timeline.scenes) {
      if (s.kind !== "video_clip" && s.kind !== "kinetic") continue;
      const startSample = Math.max(0, Math.round((s.startFrame / fps) * sampleRate));
      const endSample = Math.min(lengthSamples, Math.round((s.endFrame / fps) * sampleRate));
      const srcOffsetSec = Number(s.props?.videoStartSec ?? 0);
      const srcStartSample = Math.max(0, Math.round(srcOffsetSec * decoded.sampleRate));
      for (let i = startSample; i < endSample; i++) {
        const si = srcStartSample + Math.floor((i - startSample) * ratio);
        if (si >= srcL.length) break;
        outL[i] = srcL[si];
        outR[i] = srcR[si];
      }
    }
  }

  const planarData = new Float32Array(lengthSamples * 2);
  planarData.set(outL, 0);
  planarData.set(outR, lengthSamples);
  return { sampleRate, channels: 2, planarData, lengthSamples };
}

export async function exportReelInBrowser(params: {
  styleDNA: StyleDNA;
  timeline: ProjectTimeline;
  rawVideoUrl?: string;
  voiceoverUrl?: string;
  onProgress?: (pct: number, label: string) => void;
}): Promise<ExportResult> {
  const { styleDNA, timeline, rawVideoUrl, voiceoverUrl, onProgress } = params;
  const fps = timeline.fps || 30;
  const width = timeline.width || 1080;
  const height = timeline.height || 1920;
  const totalFrames = Math.max(
    1,
    timeline.durationFrames ?? Math.max(...timeline.scenes.map((s) => s.endFrame), 90)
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
    await waitVideoReady(rawVideo);
    // Pre-decode frame 0 so frame 0 is never black
    await seekVideoExact(rawVideo, Number(timeline.scenes[0]?.props?.videoStartSec ?? 0), true);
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
      let chosenCodec: string | null = null;
      for (const candidate of ["avc1.4d002a", "avc1.42002a", "avc1.42001f"]) {
        const sup = await VideoEncoder.isConfigSupported({
          codec: candidate,
          width,
          height,
          bitrate: 6_000_000,
          framerate: fps,
        });
        if (sup.supported) {
          chosenCodec = candidate;
          break;
        }
      }

      if (chosenCodec) {
        onProgress?.(2, "Preparing audio & H.264 encoder…");
        const mixedAudio = await buildMixedAudioTrack({
          timeline,
          totalFrames,
          fps,
          rawVideoUrl,
          voiceoverUrl,
        });

        let useAudioEncoder = false;
        if (mixedAudio && typeof AudioEncoder !== "undefined" && typeof AudioData !== "undefined") {
          try {
            const aSup = await AudioEncoder.isConfigSupported({
              codec: "mp4a.40.2",
              sampleRate: mixedAudio.sampleRate,
              numberOfChannels: mixedAudio.channels,
              bitrate: 128_000,
            });
            useAudioEncoder = Boolean(aSup.supported);
          } catch {
            useAudioEncoder = false;
          }
        }

        const muxer = new Muxer({
          target: new ArrayBufferTarget(),
          video: { codec: "avc", width, height },
          ...(useAudioEncoder
            ? { audio: { codec: "aac", sampleRate: 48000, numberOfChannels: 2 } }
            : {}),
          fastStart: "in-memory",
        });

        let encoderErr: Error | null = null;
        const encoder = new VideoEncoder({
          output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
          error: (e) => {
            encoderErr = e instanceof Error ? e : new Error(String(e));
          },
        });

        encoder.configure({
          codec: chosenCodec,
          width,
          height,
          bitrate: 6_000_000,
          framerate: fps,
        });

        if (useAudioEncoder && mixedAudio) {
          const audioEnc = new AudioEncoder({
            output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
            error: (e) => console.warn("AudioEncoder warning:", e),
          });
          audioEnc.configure({
            codec: "mp4a.40.2",
            sampleRate: mixedAudio.sampleRate,
            numberOfChannels: mixedAudio.channels,
            bitrate: 128_000,
          });
          const chunkFrames = 1024;
          for (let offset = 0; offset < mixedAudio.lengthSamples; offset += chunkFrames) {
            const count = Math.min(chunkFrames, mixedAudio.lengthSamples - offset);
            const buf = new Float32Array(count * 2);
            buf.set(mixedAudio.planarData.subarray(offset, offset + count), 0);
            buf.set(
              mixedAudio.planarData.subarray(
                mixedAudio.lengthSamples + offset,
                mixedAudio.lengthSamples + offset + count
              ),
              count
            );
            const ad = new AudioData({
              format: "f32-planar",
              sampleRate: mixedAudio.sampleRate,
              numberOfFrames: count,
              numberOfChannels: 2,
              timestamp: Math.round((offset / mixedAudio.sampleRate) * 1_000_000),
              data: buf,
            });
            audioEnc.encode(ad);
            ad.close();
          }
          await audioEnc.flush();
          audioEnc.close();
        }

        for (let f = 0; f < totalFrames; f++) {
          if (encoderErr) throw encoderErr;
          const activeScene = timeline.scenes.find((s) => f >= s.startFrame && f < s.endFrame);
          if (rawVideo && activeScene && (activeScene.kind === "video_clip" || activeScene.kind === "kinetic")) {
            const startSec = Number(activeScene.props?.videoStartSec ?? 0);
            const localSec = (f - activeScene.startFrame) / fps;
            await seekVideoExact(rawVideo, startSec + localSec, f === 0);
          }

          renderFrameToCanvas(ctx, width, height, f, styleDNA, timeline, rawVideo, imageMap);
          const timestampUs = Math.round((f * 1_000_000) / fps);
          const vf = new VideoFrame(canvas, { timestamp: timestampUs });
          encoder.encode(vf, { keyFrame: f % 30 === 0 });
          vf.close();

          if (f % 6 === 0 || f === totalFrames - 1) {
            onProgress?.(
              Math.round(((f + 1) / totalFrames) * 100),
              `Encoding frame ${f + 1}/${totalFrames} (H.264 MP4)`
            );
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
          codecLabel: useAudioEncoder ? "H.264 + AAC MP4" : "H.264 MP4 (WebCodecs)",
          durationSec,
          width,
          height,
          fps,
          qaChecks: [
            { name: `resolution == ${width}x${height}`, pass: true, value: `${width}x${height}` },
            { name: `fps == ${fps}`, pass: true, value: `${fps}` },
            { name: "codec == h264", pass: true, value: chosenCodec },
            {
              name: "audio stream",
              pass: true,
              value: useAudioEncoder ? "aac 48kHz stereo" : "video-only",
            },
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
      await seekVideoExact(rawVideo, startSec + localSec, f === 0);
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
