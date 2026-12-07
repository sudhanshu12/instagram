#!/usr/bin/env node
// phase0/scripts/qa.mjs
// QA gate for a rendered MP4. Checks the Phase 0 delivery contract:
//   1080x1920, 30fps, H.264, yuv420p, has an audio stream,
//   duration within 1s of the timeline (if --timeline given).
// Usage:
//   node scripts/qa.mjs out/github-listings-reel.mp4 --timeline examples/github-listings-reel.timeline.json
//   node scripts/qa.mjs out/x.mp4 --expected-duration 27
// Prints PASS/FAIL per check. Exit 0 = all pass, 1 = any fail.
// NOTE: this is the ffprobe gate only. It does NOT check text overflow,
// cursor alignment, banding, or safe zones — those need a visual still
// check (Phase 1 QA).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

function arg(name) {
  const i = process.argv.indexOf(name);
  return i === -1 ? null : process.argv[i + 1];
}
function parseFps(rate) {
  const [n, d] = String(rate || "0/1").split("/").map(Number);
  return d ? n / d : 0;
}

function main() {
  const file = process.argv[2];
  if (!file || !existsSync(file)) { console.error("Usage: node scripts/qa.mjs <mp4> [--timeline <timeline.json> | --expected-duration <sec>]"); process.exit(2); }
  const timelinePath = arg("--timeline");
  const expectedArg = arg("--expected-duration");
  let expectedSec = expectedArg ? parseFloat(expectedArg) : null;
  if (timelinePath) {
    const tl = JSON.parse(readFileSync(timelinePath, "utf8"));
    expectedSec = (tl.durationFrames ?? 0) / (tl.fps || 30);
  }

  const probe = JSON.parse(execFileSync("ffprobe", ["-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", file], { encoding: "utf8" }));
  const v = probe.streams.find((s) => s.codec_type === "video") || {};
  const a = probe.streams.find((s) => s.codec_type === "audio");
  const duration = parseFloat(probe.format.duration || 0);
  const fps = parseFps(v.avg_frame_rate || v.r_frame_rate);

  const checks = [
    { name: "width == 1080", pass: v.width === 1080, got: String(v.width) },
    { name: "height == 1920", pass: v.height === 1920, got: String(v.height) },
    { name: "fps == 30 (±0.5)", pass: Math.abs(fps - 30) <= 0.5, got: fps.toFixed(2) },
    { name: "codec == h264", pass: v.codec_name === "h264", got: String(v.codec_name) },
    { name: "pix_fmt == yuv420p", pass: v.pix_fmt === "yuv420p", got: String(v.pix_fmt) },
    { name: "has audio stream", pass: Boolean(a), got: a ? `${a.codec_name} ${a.sample_rate}Hz` : "none" },
    expectedSec != null
      ? { name: `duration within 1s of ${expectedSec.toFixed(2)}s`, pass: Math.abs(duration - expectedSec) <= 1, got: `${duration.toFixed(2)}s` }
      : { name: "duration present", pass: duration > 0, got: `${duration.toFixed(2)}s` },
  ];
  let failed = 0;
  for (const c of checks) {
    console.log(`${c.pass ? "PASS" : "FAIL"}  ${c.name}  (got: ${c.got})`);
    if (!c.pass) failed++;
  }
  console.log(failed === 0 ? `QA PASS — ${file}` : `QA FAIL — ${failed} check(s) failed — ${file}`);
  process.exit(failed === 0 ? 0 : 1);
}
main();
