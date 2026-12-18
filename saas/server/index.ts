import { execFile } from "child_process";
import crypto from "crypto";
import fs from "fs";
import { createRequire } from "module";
import path from "path";
import cors from "cors";
import express from "express";
import multer from "multer";

const ROOT_DIR = path.resolve(import.meta.dirname, "../..");
const REMOTION_DIR = path.join(ROOT_DIR, "remotion");
const SAAS_DIR = path.join(ROOT_DIR, "saas");
const PIPELINE_DIR = path.join(SAAS_DIR, "pipeline");
const JOBS_DIR = path.join(SAAS_DIR, "data/jobs");
const STYLES_DIR = path.join(SAAS_DIR, "data/styles");
const EXPORT_DIR = path.join(ROOT_DIR, "Export");

fs.mkdirSync(JOBS_DIR, { recursive: true });
fs.mkdirSync(STYLES_DIR, { recursive: true });
fs.mkdirSync(EXPORT_DIR, { recursive: true });

const requireFromRemotion = createRequire(
  path.join(REMOTION_DIR, "package.json")
);
const { bundle } = requireFromRemotion("@remotion/bundler");
const { renderMedia, selectComposition } = requireFromRemotion(
  "@remotion/renderer"
);

interface JobRecord {
  id: string;
  title: string;
  status: "processing" | "ready" | "rendering" | "exported" | "error";
  stage: string;
  renderProgress: number;
  error?: string;
  rawPath: string;
  videoUrl: string;
  project?: Record<string, unknown>;
  exportFile?: string;
  exportUrl?: string;
}

const jobs = new Map<string, JobRecord>();

function saveJobToDisk(job: JobRecord) {
  try {
    const dir = path.join(JOBS_DIR, job.id);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, "job.json"),
      JSON.stringify(job, null, 2),
      "utf-8"
    );
  } catch {
    // ignore disk cache write errors
  }
}

// Hydrate previously created jobs on server boot so browser refreshes keep real edits alive
for (const entry of fs.readdirSync(JOBS_DIR)) {
  const jobFile = path.join(JOBS_DIR, entry, "job.json");
  if (fs.existsSync(jobFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(jobFile, "utf-8")) as JobRecord;
      if (parsed.status === "processing" || parsed.status === "rendering") {
        parsed.status = parsed.project ? "ready" : "error";
        parsed.stage = parsed.project ? "Ready" : "Interrupted by server restart";
      }
      jobs.set(parsed.id, parsed);
    } catch {
      // skip corrupt record
    }
  }
}

let cachedServeUrl: string | null = null;
let bundlePromise: Promise<string> | null = null;

async function ensureRemotionBundle(): Promise<string> {
  if (cachedServeUrl) return cachedServeUrl;
  if (!bundlePromise) {
    bundlePromise = bundle({
      entryPoint: path.join(REMOTION_DIR, "src/index.ts"),
      publicDir: path.join(REMOTION_DIR, "public"),
    }).then((url: string) => {
      cachedServeUrl = url;
      return url;
    });
  }
  return bundlePromise;
}

const ENV_FILE = path.join(SAAS_DIR, ".env");
const ROOT_ENV_FILE = path.join(ROOT_DIR, ".env");

function readDotEnv(filePath: string): Record<string, string> {
  if (!fs.existsSync(filePath)) return {};
  const out: Record<string, string> = {};
  for (const rawLine of fs.readFileSync(filePath, "utf-8").split(/\r?\n/)) {
    let line = rawLine.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    if (line.startsWith("export ")) line = line.slice(7).trim();
    const eq = line.indexOf("=");
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (k && v) out[k] = v;
  }
  return out;
}

function getMergedEnv(): NodeJS.ProcessEnv {
  return {
    ...readDotEnv(ROOT_ENV_FILE),
    ...readDotEnv(ENV_FILE),
    ...process.env,
  };
}

function hasGeminiKey(env: NodeJS.ProcessEnv): boolean {
  return Boolean(
    env.GEMINI_API_KEY?.trim() ||
      env.GOOGLE_API_KEY?.trim() ||
      env.GOOGLE_GEMINI_API_KEY?.trim()
  );
}

function writeEnvVar(key: string, value: string): void {
  const existing = fs.existsSync(ENV_FILE)
    ? fs.readFileSync(ENV_FILE, "utf-8").split(/\r?\n/)
    : [];
  const nextLines: string[] = [];
  let replaced = false;
  for (const line of existing) {
    if (line.trim().startsWith(`${key}=`) || line.trim().startsWith(`export ${key}=`)) {
      if (!replaced && value) {
        nextLines.push(`${key}=${value}`);
        replaced = true;
      }
    } else if (line.trim() !== "") {
      nextLines.push(line);
    }
  }
  if (!replaced && value) {
    nextLines.push(`${key}=${value}`);
  }
  fs.writeFileSync(ENV_FILE, nextLines.join("\n") + (nextLines.length ? "\n" : ""), {
    encoding: "utf-8",
    mode: 0o600,
  });
}

function runPython(
  scriptName: string,
  args: string[]
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    execFile(
      "python3",
      [path.join(PIPELINE_DIR, scriptName), ...args],
      { maxBuffer: 1024 * 1024 * 10, env: getMergedEnv() },
      (err, stdout, stderr) => {
        if (err) {
          reject(new Error(stderr || err.message));
          return;
        }
        resolve({ stdout, stderr });
      }
    );
  });
}

const app = express();
app.use(cors());
app.use(express.json({ limit: "25mb" }));

// Serve uploaded job media, existing public sample clips, and exports cleanly (with HTTP Range)
app.use("/media/jobs", express.static(JOBS_DIR));
app.use("/media/public", express.static(path.join(REMOTION_DIR, "public")));
app.use("/exports", express.static(EXPORT_DIR));

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, _file, cb) => {
      const id =
        (req as express.Request & { jobId?: string }).jobId ||
        crypto.randomUUID().slice(0, 8);
      (req as express.Request & { jobId?: string }).jobId = id;
      const dir = path.join(JOBS_DIR, id, "raw");
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (_req, file, cb) => {
      const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
      cb(null, `${Date.now()}_${safe}`);
    },
  }),
  limits: { fileSize: 500 * 1024 * 1024 },
});

const REF_UPLOADS_DIR = path.join(STYLES_DIR, "uploads");
fs.mkdirSync(REF_UPLOADS_DIR, { recursive: true });

const uploadRef = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, REF_UPLOADS_DIR);
    },
    filename: (_req, file, cb) => {
      const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
      cb(null, `${Date.now()}_${safe}`);
    },
  }),
  limits: { fileSize: 500 * 1024 * 1024 },
});

app.get("/api/settings", (_req, res) => {
  const env = getMergedEnv();
  const geminiConfigured = hasGeminiKey(env);
  res.json({
    geminiConfigured,
    geminiModel: env.GEMINI_DIRECTOR_MODEL || "gemini-3.5-flash-lite",
  });
});

app.post("/api/settings", async (req, res) => {
  try {
    const key = String(req.body?.geminiApiKey || "").trim();
    if (!key) {
      res.status(400).json({ error: "Please paste a valid Gemini API key." });
      return;
    }
    const model = String(req.body?.geminiModel || "gemini-3.5-flash-lite").trim();
    const verifyRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: "Reply OK" }] }],
          generationConfig: { maxOutputTokens: 16 },
        }),
      }
    );
    if (!verifyRes.ok) {
      const errText = await verifyRes.text().catch(() => "");
      res.status(400).json({
        error: `Gemini rejected this key (HTTP ${verifyRes.status})${
          errText ? ": check key permissions or billing." : "."
        }`,
      });
      return;
    }
    writeEnvVar("GEMINI_API_KEY", key);
    if (model && model !== "gemini-3.5-flash-lite") {
      writeEnvVar("GEMINI_DIRECTOR_MODEL", model);
    }
    process.env.GEMINI_API_KEY = key;
    res.json({ ok: true, geminiConfigured: true, geminiModel: model });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : "Failed to verify Gemini API key",
    });
  }
});

app.get("/api/library", (_req, res) => {
  const refDir = path.join(ROOT_DIR, "style reference");
  const refs = fs.existsSync(refDir)
    ? fs
        .readdirSync(refDir)
        .filter((f) => /\.(mp4|m4v|mov)$/i.test(f))
        .map((f) => ({
          name: f,
          path: path.join(refDir, f),
        }))
    : [];

  const samples = [
    {
      name: "Muse AI Account Guide (62s full demo)",
      videoPath: path.join(REMOTION_DIR, "public/muse-account-reel/musevideo.mp4"),
      videoUrl: "/media/public/muse-account-reel/musevideo.mp4",
    },
    {
      name: "GSC Indexing Short (10s quick test)",
      videoPath: path.join(REMOTION_DIR, "public/gsc-reel/1.m4v"),
      videoUrl: "/media/public/gsc-reel/1.m4v",
    },
    {
      name: "Present Father Reel (97s full clip)",
      videoPath: path.join(REMOTION_DIR, "public/parenting-father/father.m4v"),
      videoUrl: "/media/public/parenting-father/father.m4v",
    },
  ].filter((s) => fs.existsSync(s.videoPath));

  const overlaySamples = [
    {
      name: "Parenting: Notice Little Things",
      url: "/media/public/parenting-father/img-notice.jpg",
    },
    {
      name: "Parenting: Ordinary Days",
      url: "/media/public/parenting-father/img-ordinary.jpg",
    },
    {
      name: "Parenting: Empathy Hug",
      url: "/media/public/parenting-father/img-hug.jpg",
    },
  ];

  res.json({ samples, refs, overlaySamples });
});

app.post(
  "/api/clone-style",
  uploadRef.single("referenceVideo"),
  async (req, res) => {
    try {
      const source = req.file?.path || String(req.body?.source || "").trim();
      if (!source) {
        res
          .status(400)
          .json({ error: "Upload a reference video or paste a link" });
        return;
      }
      const styleId = crypto.randomUUID().slice(0, 8);
      const outPath = path.join(STYLES_DIR, `${styleId}.json`);
      await runPython("clone_style.py", ["--source", source, "--out", outPath]);
      const styleProfile = JSON.parse(fs.readFileSync(outPath, "utf-8"));
      res.json({ styleId, stylePath: outPath, styleProfile });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : "Failed to clone reference style",
      });
    }
  }
);

app.post(
  "/api/jobs",
  upload.fields([
    { name: "video", maxCount: 6 },
    { name: "overlays", maxCount: 8 },
  ]),
  async (req, res) => {
    try {
      const filesMap = (req.files || {}) as Record<
        string,
        Express.Multer.File[]
      >;
      const jobId =
        (req as express.Request & { jobId?: string }).jobId ||
        crypto.randomUUID().slice(0, 8);
      const jobDir = path.join(JOBS_DIR, jobId);
      fs.mkdirSync(jobDir, { recursive: true });

      let rawPath = "";
      let videoUrl = "";
      let extraInputs: string[] = [];
      const uploadedVideos = filesMap.video || [];
      if (uploadedVideos.length > 0) {
        rawPath = uploadedVideos[0].path;
        videoUrl = `/media/jobs/${jobId}/raw/${path.basename(uploadedVideos[0].path)}`;
        extraInputs = uploadedVideos.slice(1).map((f) => f.path);
      } else if (req.body.sampleVideoPath && req.body.sampleVideoUrl) {
        rawPath = String(req.body.sampleVideoPath);
        videoUrl = String(req.body.sampleVideoUrl);
      }

      if (!rawPath || !fs.existsSync(rawPath)) {
        res.status(400).json({ error: "No raw video uploaded or selected" });
        return;
      }

      const overlayUrls: string[] = [];
      if (req.body.selectedOverlays) {
        try {
          const parsed = JSON.parse(String(req.body.selectedOverlays));
          if (Array.isArray(parsed)) overlayUrls.push(...parsed);
        } catch {
          // ignore malformed array
        }
      }
      for (const f of filesMap.overlays || []) {
        overlayUrls.push(`/media/jobs/${jobId}/raw/${path.basename(f.path)}`);
      }

      const title = String(req.body.title || "Auto Edited Reel");
      const cutSilences = String(req.body.cutSilences ?? "1");
      const showCaptions = String(req.body.showCaptions ?? "1");
      const framingMode = String(req.body.framingMode || "auto");
      const presetId = String(req.body.presetId || "studio-director");

      let styleJsonPath = "";
      if (req.body.styleProfileJson) {
        styleJsonPath = path.join(jobDir, "cloned_style.json");
        fs.writeFileSync(
          styleJsonPath,
          String(req.body.styleProfileJson),
          "utf-8"
        );
      }

      const job: JobRecord = {
        id: jobId,
        title,
        status: "processing",
        stage: "Analyzing scenes, transcribing audio & directing Remotion beats with AI...",
        renderProgress: 0,
        rawPath,
        videoUrl,
      };
      jobs.set(jobId, job);
      saveJobToDisk(job);

      // Process async so browser gets instant job ID to poll
      const projectOut = path.join(jobDir, "project.json");
      const absoluteOrigin = `http://127.0.0.1:${PORT}`;
      const absVideoUrl = videoUrl.startsWith("http")
        ? videoUrl
        : `${absoluteOrigin}${videoUrl}`;
      const absOverlays = overlayUrls.map((u) =>
        u.startsWith("http") ? u : `${absoluteOrigin}${u}`
      );

      runPython("process_video.py", [
        "--input",
        rawPath,
        "--extra-inputs",
        JSON.stringify(extraInputs),
        "--video-url",
        absVideoUrl,
        "--merged-out",
        path.join(jobDir, "raw", "merged_input.mp4"),
        "--out",
        projectOut,
        "--title",
        title,
        "--cut-silences",
        cutSilences,
        "--show-captions",
        showCaptions,
        "--framing-mode",
        framingMode,
        "--preset-id",
        presetId,
        "--style-json",
        styleJsonPath,
        "--overlay-images",
        JSON.stringify(absOverlays),
      ])
        .then(() => {
          const project = JSON.parse(fs.readFileSync(projectOut, "utf-8"));
          job.project = project;
          job.status = "ready";
          job.stage = "Ready for live Remotion preview & MP4 export";
          saveJobToDisk(job);
        })
        .catch((err) => {
          job.status = "error";
          job.error = err instanceof Error ? err.message : String(err);
          job.stage = "Processing failed";
          saveJobToDisk(job);
        });

      res.json(job);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Failed to create job",
      });
    }
  }
);

app.get("/api/jobs/:id", (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }
  res.json(job);
});

app.put("/api/jobs/:id/project", (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }
  const updated = req.body;
  job.project = updated;
  const projectOut = path.join(JOBS_DIR, job.id, "project.json");
  fs.writeFileSync(projectOut, JSON.stringify(updated, null, 2), "utf-8");
  saveJobToDisk(job);
  res.json(job);
});

app.post("/api/jobs/:id/render", async (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job || !job.project) {
    res.status(404).json({ error: "Ready project not found" });
    return;
  }
  if (job.status === "rendering") {
    res.json(job);
    return;
  }

  job.status = "rendering";
  job.renderProgress = 2;
  job.stage = "Bundling Remotion engine...";
  res.json(job);

  try {
    const serveUrl = await ensureRemotionBundle();
    job.stage = "Rendering MP4 frames with Remotion...";
    const inputProps = { ...job.project };
    const comp = await selectComposition({
      serveUrl,
      id: "DynamicLayercutReel",
      inputProps,
    });
    const safeName = job.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
    const outFile = `${safeName || "reel"}_${job.id}.mp4`;
    const outPath = path.join(EXPORT_DIR, outFile);

    await renderMedia({
      composition: comp,
      serveUrl,
      codec: "h264",
      outputLocation: outPath,
      inputProps,
      onProgress: ({ progress }: { progress: number }) => {
        job.renderProgress = Math.max(5, Math.round(progress * 100));
        job.stage = `Encoding MP4 (${job.renderProgress}%)`;
      },
    });

    job.status = "exported";
    job.renderProgress = 100;
    job.exportFile = outFile;
    job.exportUrl = `/exports/${outFile}`;
    job.stage = "Export complete";
    saveJobToDisk(job);
  } catch (err) {
    job.status = "error";
    job.error = err instanceof Error ? err.message : String(err);
    job.stage = "Render failed";
    saveJobToDisk(job);
  }
});

const PORT = 4100;
app.listen(PORT, "127.0.0.1", () => {
  console.log(`ReelCut SaaS API running on http://127.0.0.1:${PORT}`);
});
