import type { CaptionCue } from "../types/reel";

function parseJsonLenient(raw: string): any {
  const cleaned = String(raw || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

function encodeWav16kMono(samples: Float32Array, sampleRate = 16000): Uint8Array {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Uint8Array(buffer);
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function extractMono16kPcm(
  mediaUrl: string,
  maxSec: number
): Promise<{ pcm: Float32Array; dur: number } | null> {
  try {
    const resp = await fetch(mediaUrl);
    const rawBuf = await resp.arrayBuffer();
    const decodeCtx = new AudioContext();
    let decoded: AudioBuffer;
    try {
      decoded = await decodeCtx.decodeAudioData(rawBuf);
    } finally {
      await decodeCtx.close().catch(() => {});
    }
    const dur = Math.min(decoded.duration, maxSec);
    if (!(dur > 0.4)) return null;

    const targetRate = 16000;
    const lengthSamples = Math.max(1, Math.floor(dur * targetRate));
    const offline = new OfflineAudioContext(1, lengthSamples, targetRate);
    const src = offline.createBufferSource();
    src.buffer = decoded;
    src.connect(offline.destination);
    src.start(0, 0, dur);
    const rendered = await offline.startRendering();
    return { pcm: rendered.getChannelData(0), dur };
  } catch (e) {
    console.warn("[audio] extractMono16kPcm failed:", e);
    return null;
  }
}

export async function transcribeMediaWithGemini(params: {
  mediaUrl: string;
  apiKey: string;
  maxSec?: number;
  fps?: number;
}): Promise<{ transcript: string; captions: CaptionCue[]; source: "gemini-audio" } | null> {
  const { mediaUrl, apiKey, maxSec = 27, fps = 30 } = params;
  if (!apiKey || apiKey.trim().length < 20) return null;

  try {
    const audio = await extractMono16kPcm(mediaUrl, maxSec);
    if (!audio) return null;

    const wavBytes = encodeWav16kMono(audio.pcm, 16000);
    const wavBase64 = uint8ToBase64(wavBytes);

    const prompt = [
      "Transcribe the exact spoken words from this audio clip.",
      "Return STRICT JSON only:",
      '{ "transcript": "full verbatim spoken text", "words": [ { "word": "Hello", "startSec": 0.1, "endSec": 0.45 } ] }',
      `Audio duration is ${audio.dur.toFixed(2)} seconds. Keep every word timestamp inside [0, ${audio.dur.toFixed(2)}].`,
    ].join("\n");

    for (const model of ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"]) {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 30000);
      try {
        const gResp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
            apiKey.trim()
          )}`,
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            signal: ctrl.signal,
            body: JSON.stringify({
              generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
              contents: [
                {
                  role: "user",
                  parts: [
                    { text: prompt },
                    { inlineData: { mimeType: "audio/wav", data: wavBase64 } },
                  ],
                },
              ],
            }),
          }
        );
        if (!gResp.ok) continue;
        const json = await gResp.json();
        const rawText = (json.candidates?.[0]?.content?.parts || [])
          .map((p: any) => p.text || "")
          .join("");
        if (!rawText.trim()) continue;
        const parsed = parseJsonLenient(rawText);
        if (!parsed || typeof parsed.transcript !== "string" || !parsed.transcript.trim()) continue;

        const maxFrames = Math.round(audio.dur * fps);
        let captions: CaptionCue[] = [];
        if (Array.isArray(parsed.words) && parsed.words.length > 0) {
          captions = parsed.words
            .filter((w: any) => w && typeof w.word === "string" && w.word.trim())
            .map((w: any, i: number) => {
              const startFrame = Math.max(
                0,
                Math.min(maxFrames - 1, Math.round(Number(w.startSec || 0) * fps))
              );
              const endFrame = Math.max(
                startFrame + 2,
                Math.min(maxFrames, Math.round(Number(w.endSec || (w.startSec || 0) + 0.35) * fps))
              );
              return {
                word: String(w.word).trim(),
                startFrame,
                endFrame,
                emphasis: i % 4 === 3,
              };
            });
        }

        return { transcript: parsed.transcript.trim(), captions, source: "gemini-audio" };
      } catch (e) {
        console.warn(`[gemini-audio] ${model} failed:`, e);
        continue;
      } finally {
        window.clearTimeout(timer);
      }
    }
    return null;
  } catch {
    return null;
  }
}

let whisperPipelinePromise: Promise<any> | null = null;
let whisperIsMultilingual = false;

async function getWhisperPipeline() {
  if (!whisperPipelinePromise) {
    whisperPipelinePromise = (async () => {
      const { pipeline, env } = await import("@huggingface/transformers");
      env.allowLocalModels = false;
      try {
        const pipe = await pipeline("automatic-speech-recognition", "onnx-community/whisper-base", {
          dtype: "q8",
        });
        whisperIsMultilingual = true;
        return pipe;
      } catch (baseErr) {
        console.warn("[whisper] whisper-base load failed, falling back to whisper-tiny.en:", baseErr);
        whisperIsMultilingual = false;
        return await pipeline("automatic-speech-recognition", "onnx-community/whisper-tiny.en", {
          dtype: "q8",
        });
      }
    })().catch((err) => {
      console.warn("[whisper] pipeline load failed:", err);
      whisperPipelinePromise = null;
      throw err;
    });
  }
  return whisperPipelinePromise;
}

export function warmUpWhisper(): void {
  void getWhisperPipeline().catch(() => {});
}

export async function transcribeLocallyWithWhisper(params: {
  mediaUrl: string;
  maxSec?: number;
  fps?: number;
  onStatus?: (msg: string) => void;
}): Promise<{ transcript: string; captions: CaptionCue[]; source: "whisper-local" } | null> {
  const { mediaUrl, maxSec = 27, fps = 30, onStatus } = params;
  try {
    onStatus?.("Extracting audio from footage…");
    const audio = await extractMono16kPcm(mediaUrl, maxSec);
    if (!audio) return null;

    onStatus?.("Transcribing speech in browser (Whisper)…");
    const run = async () => {
      const transcriber = await getWhisperPipeline();
      const opts = whisperIsMultilingual
        ? { language: "english", task: "transcribe", chunk_length_s: 30, stride_length_s: 5 }
        : { chunk_length_s: 30, stride_length_s: 5 };
      try {
        return await transcriber(audio.pcm, {
          ...opts,
          return_timestamps: "word",
        });
      } catch (wordErr) {
        console.warn("[whisper] word timestamps unavailable, falling back to segment timestamps:", wordErr);
        return await transcriber(audio.pcm, {
          ...opts,
          return_timestamps: true,
        });
      }
    };

    const timeout = new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 90000));
    const result: any = await Promise.race([run(), timeout]);
    if (!result) return null;

    const transcript = String(result.text || "").trim();
    if (!transcript) return null;

    const maxFrames = Math.round(audio.dur * fps);
    const chunks: any[] = Array.isArray(result.chunks) ? result.chunks : [];
    const captions: CaptionCue[] = [];

    for (let i = 0; i < chunks.length; i++) {
      const ch = chunks[i];
      const chunkText = String(ch?.text || "").trim();
      if (!chunkText) continue;
      const [tsStart, tsEnd] = Array.isArray(ch.timestamp) ? ch.timestamp : [0, audio.dur];
      const s = Number.isFinite(tsStart) ? Number(tsStart) : 0;
      const e = Number.isFinite(tsEnd) && Number(tsEnd) > s ? Number(tsEnd) : Math.min(audio.dur, s + 2.0);
      const words = chunkText.split(/\s+/).filter(Boolean);
      const perWordSec = (e - s) / Math.max(1, words.length);
      words.forEach((word, wi) => {
        const ws = s + wi * perWordSec;
        const we = s + (wi + 1) * perWordSec;
        const startFrame = Math.max(0, Math.min(maxFrames - 1, Math.round(ws * fps)));
        const endFrame = Math.max(startFrame + 2, Math.min(maxFrames, Math.round(we * fps)));
        captions.push({
          word,
          startFrame,
          endFrame,
          emphasis: captions.length % 4 === 3,
        });
      });
    }

    if (captions.length === 0) {
      const words = transcript.split(/\s+/).filter(Boolean);
      const per = maxFrames / Math.max(1, words.length);
      words.forEach((w, i) => {
        const startFrame = Math.floor(i * per);
        const endFrame = Math.max(startFrame + 2, Math.floor((i + 1) * per));
        captions.push({ word: w, startFrame, endFrame, emphasis: i % 4 === 3 });
      });
    }

    return { transcript, captions, source: "whisper-local" };
  } catch (err) {
    console.warn("[whisper] transcription failed:", err);
    return null;
  }
}
