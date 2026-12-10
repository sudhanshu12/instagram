import type { CaptionCue } from "../types/reel";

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
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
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

/**
 * Extracts up to `maxSec` seconds of 16kHz mono PCM WAV from a video/audio blob URL
 * and asks Gemini multimodal to transcribe the spoken words with timestamps.
 */
export async function transcribeMediaWithGemini(params: {
  mediaUrl: string;
  apiKey: string;
  maxSec?: number;
  fps?: number;
}): Promise<{ transcript: string; captions: CaptionCue[] } | null> {
  const { mediaUrl, apiKey, maxSec = 27, fps = 30 } = params;
  if (!apiKey || apiKey.trim().length < 20) return null;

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
    const pcm = rendered.getChannelData(0);

    const wavBytes = encodeWav16kMono(pcm, targetRate);
    const wavBase64 = uint8ToBase64(wavBytes);

    const prompt = [
      "Transcribe the exact spoken words from this audio clip.",
      "Return STRICT JSON only:",
      '{ "transcript": "full verbatim spoken text", "words": [ { "word": "Hello", "startSec": 0.1, "endSec": 0.45 } ] }',
      `Audio duration is ${dur.toFixed(2)} seconds. Keep every word timestamp inside [0, ${dur.toFixed(2)}].`,
    ].join("\n");

    for (const model of ["gemini-2.5-flash", "gemini-3.5-flash-lite"]) {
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
        const parsed = JSON.parse(rawText);
        if (!parsed || typeof parsed.transcript !== "string" || !parsed.transcript.trim()) continue;

        const maxFrames = Math.round(dur * fps);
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
                emphasis: i % 5 === 4,
              };
            });
        }

        return { transcript: parsed.transcript.trim(), captions };
      } catch {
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
