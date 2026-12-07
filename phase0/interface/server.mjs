// phase0/interface/server.mjs
// Local-only web UI for Reel SaaS Phase 0. Node built-ins only — no express,
// no new npm dependencies. Serves interface/public/ and proxies the Phase 0
// CLI (build-timeline.mjs / remotion render / qa.mjs) behind HTTP APIs.
//   node interface/server.mjs   →  http://localhost:3001
// Local only: binds 127.0.0.1, no auth, no billing, no cloud. Do not expose.
import http from "node:http";
import { spawn, execFile } from "node:child_process";
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PHASE0 = resolve(HERE, "..");
const PUBLIC = join(HERE, "public");
const PRESETS_DIR = join(PHASE0, "presets");
const OUT_DIR = join(PHASE0, "out");
const UPLOADS_DIR = join(PHASE0, "uploads");
const PORT = 3001;
const HOST = "127.0.0.1";
const MAX_BODY = 2 * 1024 * 1024 * 1024; // 2 GB — raw video uploads

for (const d of [OUT_DIR, UPLOADS_DIR]) mkdirSync(d, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp4": "video/mp4",
  ".mp3": "audio/mpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".log": "text/plain; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(body);
}
function sendText(res, status, text, type = "text/plain; charset=utf-8") {
  res.writeHead(status, { "content-type": type });
  res.end(text);
}
// Resolve `file` under `base` or return null (blocks path traversal).
function safeUnder(base, file) {
  const resolved = resolve(base, file);
  return resolved === base || resolved.startsWith(base + sep) ? resolved : null;
}
function safeName(name) {
  return String(name || "upload").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^\.+/, "").slice(0, 120) || "upload";
}
function timelineIdFrom(input) {
  let id = String(input || "").trim();
  id = id.replace(/\.timeline\.json$/, "").replace(/\.json$/, "").replace(/\.mp4$/, "");
  // Only allow a single safe filename stem — no slashes, no "..".
  if (!/^[A-Za-z0-9._-]+$/.test(id) || id === "." || id === "..") return null;
  return id;
}

function loadPresets() {
  return readdirSync(PRESETS_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => {
      const dna = JSON.parse(readFileSync(join(PRESETS_DIR, f), "utf8"));
      return {
        id: f.replace(/\.json$/, ""),
        name: dna.name,
        palette: dna.palette,
        typography: dna.typography,
        backgroundEngine: dna.backgroundEngine,
        captionStyle: dna.captionStyle,
        speakerFraming: dna.speakerFraming,
        motionProfile: dna.motionProfile,
        sfxVibe: dna.sfxVibe,
      };
    });
}

// --- Minimal multipart/form-data parser (binary-safe) -----------------------
// Parses a Buffer body using the boundary from the Content-Type header.
// Returns { fields: Map<name, string>, files: Map<name, { filename, contentType, data: Buffer }> }.
function parseMultipart(body, boundary) {
  const fields = new Map();
  const files = new Map();
  const delim = Buffer.from(`--${boundary}`);
  let pos = body.indexOf(delim);
  if (pos === -1) return { fields, files };
  while (true) {
    const next = body.indexOf(delim, pos + delim.length);
    if (next === -1) break;
    let part = body.subarray(pos + delim.length, next);
    // Part ends with \r\n before the next delimiter; the final delimiter
    // is followed by "--", which the trailing \r\n strip also handles.
    if (part.length >= 2 && part[part.length - 2] === 13 && part[part.length - 1] === 10) {
      part = part.subarray(0, part.length - 2);
    }
    if (part.length >= 2 && part[0] === 13 && part[1] === 10) part = part.subarray(2);
    const headerEnd = part.indexOf(Buffer.from("\r\n\r\n"));
    if (headerEnd !== -1) {
      const headers = part.subarray(0, headerEnd).toString("utf8");
      const data = part.subarray(headerEnd + 4);
      const nameMatch = headers.match(/name="([^"]*)"/);
      const fileMatch = headers.match(/filename="([^"]*)"/);
      const typeMatch = headers.match(/Content-Type:\s*([^\r\n]+)/i);
      if (nameMatch) {
        if (fileMatch && fileMatch[1]) {
          files.set(nameMatch[1], {
            filename: fileMatch[1],
            contentType: (typeMatch && typeMatch[1].trim()) || "application/octet-stream",
            data: Buffer.from(data),
          });
        } else {
          fields.set(nameMatch[1], data.toString("utf8"));
        }
      }
    }
    // Final delimiter is followed by "--"; stop after it.
    const after = body.subarray(next + delim.length, next + delim.length + 2).toString("utf8");
    pos = next;
    if (after === "--") break;
  }
  return { fields, files };
}

function readBody(req) {
  return new Promise((resolveBody, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (c) => {
      total += c.length;
      if (total > MAX_BODY) {
        reject(new Error("Body too large (max 2 GB)"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolveBody(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}
function readJsonBody(req) {
  return readBody(req).then((buf) => {
    if (!buf.length) return {};
    return JSON.parse(buf.toString("utf8"));
  });
}
function runNode(scriptArgs, cwd = PHASE0) {
  return new Promise((resolveRun) => {
    execFile("node", scriptArgs, { cwd, maxBuffer: 20 * 1024 * 1024, timeout: 15 * 60 * 1000 }, (err, stdout, stderr) => {
      resolveRun({ code: err ? (err.code ?? 1) : 0, stdout: String(stdout || ""), stderr: String(stderr || "") });
    });
  });
}

// --- Render jobs (in-memory; local single-user tool) ------------------------
const jobs = new Map();
let jobSeq = 0;

async function startRenderJob(timelineId, style) {
  const jobId = `job-${Date.now()}-${++jobSeq}`;
  const timelinePath = join(OUT_DIR, `${timelineId}.timeline.json`);
  const propsPath = join(OUT_DIR, `${timelineId}-props.json`);
  const mp4Path = join(OUT_DIR, `${timelineId}.mp4`);
  const logPath = join(OUT_DIR, `${timelineId}.log`);
  const job = { jobId, timelineId, style, status: "queued", log: [], mp4Url: null, qa: null, error: null, startedAt: new Date().toISOString() };
  jobs.set(jobId, job);
  const pushLog = (line) => {
    for (const l of String(line).split("\n")) {
      if (l.trim()) job.log.push(l);
    }
    if (job.log.length > 400) job.log = job.log.slice(-400);
    try { writeFileSync(logPath, job.log.join("\n") + "\n"); } catch { /* best effort */ }
  };
  // Build the --props file: { styleDNA, timeline } from the preset + timeline.
  try {
    const timeline = JSON.parse(readFileSync(timelinePath, "utf8"));
    const presetPath = join(PRESETS_DIR, `${style}.json`);
    if (!existsSync(presetPath)) throw new Error(`Unknown preset: ${style}`);
    const styleDNA = JSON.parse(readFileSync(presetPath, "utf8"));
    writeFileSync(propsPath, JSON.stringify({ styleDNA, timeline }));
  } catch (e) {
    job.status = "failed";
    job.error = e.message;
    pushLog(`ERROR: ${e.message}`);
    return job;
  }
  job.status = "running";
  pushLog(`[render] npx remotion render GithubListingsReel out/${timelineId}.mp4 --props=out/${timelineId}-props.json`);
  const child = spawn("npx", ["remotion", "render", "GithubListingsReel", `out/${timelineId}.mp4`, `--props=${propsPath}`], { cwd: PHASE0, env: process.env });
  child.stdout.on("data", (d) => pushLog(d.toString("utf8")));
  child.stderr.on("data", (d) => pushLog(d.toString("utf8")));
  child.on("error", (e) => {
    job.status = "failed";
    job.error = e.message;
    pushLog(`ERROR: ${e.message}`);
  });
  child.on("close", async (code) => {
    pushLog(`[render] exit code ${code}`);
    if (code !== 0) {
      job.status = "failed";
      job.error = `remotion render exited with code ${code}`;
      return;
    }
    job.mp4Url = `/out/${timelineId}.mp4`;
    // QA gate on the finished MP4.
    const qa = await runNode(["scripts/qa.mjs", mp4Path, "--timeline", timelinePath]);
    const lines = (qa.stdout + qa.stderr).split("\n").filter((l) => l.trim());
    for (const l of lines) pushLog(l);
    job.qa = { pass: qa.code === 0, lines };
    job.status = "done";
  });
  return job;
}

function serveStatic(req, res, urlPath) {
  const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\//, "");
  const file = safeUnder(PUBLIC, rel);
  if (!file || !existsSync(file) || !statSync(file).isFile()) {
    return sendText(res, 404, "Not found");
  }
  res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
}

function serveOut(req, res, fileName) {
  const file = safeUnder(OUT_DIR, fileName);
  if (!file || !existsSync(file) || !statSync(file).isFile()) {
    return sendText(res, 404, "Not found");
  }
  res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || "127.0.0.1:3001"}`);
    const path = url.pathname;

    if (req.method === "GET" && path === "/api/health") {
      return sendJson(res, 200, { ok: true });
    }
    if (req.method === "GET" && path === "/api/presets") {
      try {
        return sendJson(res, 200, { presets: loadPresets() });
      } catch (e) {
        return sendJson(res, 500, { error: `Could not load presets: ${e.message}` });
      }
    }
    if (req.method === "GET" && path.startsWith("/out/")) {
      return serveOut(req, res, decodeURIComponent(path.slice(5)));
    }
    if (req.method === "GET" && path.startsWith("/api/render/")) {
      const jobId = decodeURIComponent(path.slice("/api/render/".length));
      const job = jobs.get(jobId);
      if (!job) return sendJson(res, 404, { error: `Unknown job: ${jobId}` });
      return sendJson(res, 200, {
        jobId: job.jobId, status: job.status, timelineId: job.timelineId,
        log: job.log.slice(-80), mp4Url: job.mp4Url, qa: job.qa, error: job.error,
      });
    }
    if (req.method === "POST" && path === "/api/build") {
      const contentType = req.headers["content-type"] || "";
      const m = contentType.match(/multipart\/form-data;\s*boundary=(.+)/i);
      if (!m) return sendJson(res, 400, { error: "Expected multipart/form-data" });
      const body = await readBody(req);
      const { fields, files } = parseMultipart(body, m[1].trim());
      const video = files.get("video");
      if (!video || !video.data.length) return sendJson(res, 400, { error: "No video file uploaded (field 'video')" });
      const style = (fields.get("style") || "obsidian").trim();
      if (!/^[A-Za-z0-9-]+$/.test(style) || !existsSync(join(PRESETS_DIR, `${style}.json`))) {
        return sendJson(res, 400, { error: `Unknown preset: ${style}` });
      }
      // Accept `elements` / `script` as text fields (what the UI sends)
      // or as file parts (what curl -F "field=@file" sends).
      let elementsRaw = fields.get("elements");
      if (elementsRaw == null && files.get("elements")) elementsRaw = files.get("elements").data.toString("utf8");
      elementsRaw = elementsRaw ?? "{}";
      let script = fields.get("script");
      if (script == null && files.get("script")) script = files.get("script").data.toString("utf8");
      script = script ?? "";
      let elements = {};
      try { elements = JSON.parse(elementsRaw); } catch { return sendJson(res, 400, { error: "Field 'elements' is not valid JSON" }); }
      const id = `reel-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}-${Math.random().toString(36).slice(2, 6)}`;
      const videoPath = join(UPLOADS_DIR, `${id}-${safeName(video.filename)}`);
      const elementsPath = join(UPLOADS_DIR, `${id}-elements.json`);
      const scriptPath = join(UPLOADS_DIR, `${id}-script.txt`);
      const outPath = join(OUT_DIR, `${id}.timeline.json`);
      writeFileSync(videoPath, video.data);
      writeFileSync(elementsPath, JSON.stringify(elements, null, 2));
      writeFileSync(scriptPath, script);
      // Box 3 prompt: free text, saved with the timeline (notes for now;
      // the revision chat that acts on it is Phase 3).
      const prompt = String(fields.get("prompt") || "").trim().slice(0, 5000);
      // Box 2 style reference: an uploaded video file wins over a pasted URL.
      // A URL is only ever stored — never downloaded (ToS risk, see SAAS-SPEC).
      let reference = null;
      const refFile = files.get("reference");
      if (refFile && refFile.data.length) {
        const ext = extname(refFile.filename || "").toLowerCase();
        if (![".mp4", ".mov", ".webm", ".mkv"].includes(ext)) {
          return sendJson(res, 400, { error: `Reference must be a video file (.mp4/.mov/.webm/.mkv), got: ${refFile.filename}` });
        }
        const refPath = join(UPLOADS_DIR, `${id}-reference-${safeName(refFile.filename)}`);
        writeFileSync(refPath, refFile.data);
        reference = { type: "file", filename: refFile.filename, savedAs: basename(refPath) };
      } else {
        const refUrl = String(fields.get("referenceUrl") || "").trim();
        if (refUrl) {
          if (!/^https?:\/\/\S{1,2000}$/.test(refUrl)) {
            return sendJson(res, 400, { error: `Reference URL must start with http:// or https://` });
          }
          reference = { type: "url", url: refUrl };
        }
      }
      const result = await runNode([
        "scripts/build-timeline.mjs",
        "--video", videoPath,
        "--elements", elementsPath,
        "--style", style,
        "--script", scriptPath,
        "--out", outPath,
      ]);
      if (result.code !== 0 || !existsSync(outPath)) {
        return sendJson(res, 500, { error: "build-timeline failed", log: (result.stdout + result.stderr).slice(-4000) });
      }
      const timeline = JSON.parse(readFileSync(outPath, "utf8"));
      let meta = null;
      try { meta = JSON.parse(readFileSync(`${outPath}.meta.json`, "utf8")); } catch { /* meta is best effort */ }
      // Persist prompt + reference on the timeline itself, so the props file
      // built at render time carries them too.
      if (prompt) timeline.prompt = prompt;
      if (reference) timeline.reference = reference;
      if (prompt || reference) writeFileSync(outPath, JSON.stringify(timeline, null, 2));
      return sendJson(res, 200, {
        id, timeline, meta, prompt: prompt || null, reference,
        timelineUrl: `/out/${id}.timeline.json`,
        log: (result.stdout + result.stderr).slice(-2000),
      });
    }
    if (req.method === "POST" && path === "/api/render") {
      let body;
      try { body = await readJsonBody(req); } catch { return sendJson(res, 400, { error: "Invalid JSON body" }); }
      const timelineId = timelineIdFrom(body.timelineId);
      if (!timelineId) return sendJson(res, 400, { error: "Missing/invalid timelineId" });
      if (!existsSync(join(OUT_DIR, `${timelineId}.timeline.json`))) {
        return sendJson(res, 404, { error: `Timeline not found: ${timelineId}.timeline.json — build it first.` });
      }
      const style = String(body.style || "obsidian");
      const job = await startRenderJob(timelineId, style);
      return sendJson(res, 200, { jobId: job.jobId, status: job.status });
    }
    if (req.method === "GET") return serveStatic(req, res, path);
    return sendText(res, 405, "Method not allowed");
  } catch (e) {
    console.error(e);
    if (!res.headersSent) sendJson(res, 500, { error: e.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Phase 0 interface: http://localhost:${PORT} (local only, 127.0.0.1)`);
  console.log(`Remotion Studio (live preview) is separate: run "npm start" in phase0/ → http://localhost:3000`);
});
