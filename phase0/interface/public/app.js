// Reel Studio — simple UI. Vanilla JS, no build step.
// Flow: upload files → style reference → prompt → Generate
// (POST /api/build, then POST /api/render, poll /api/render/:jobId)
// → play + download. Edit the prompt and Generate again for a new video.
const $ = (id) => document.getElementById(id);
const state = {
  assets: [], // File objects, in the order added
  referenceFile: null,
  style: "obsidian", // fixed default — no preset picker on the page
  timelineId: null,
  jobId: null,
  pollTimer: null,
  history: [], // { title, mp4Url } — session only
};

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function fmtSize(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}
function kindOf(file) {
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("audio/")) return "audio";
  if (file.type.startsWith("image/")) return "image";
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  if (["mp4", "m4v", "mov", "webm", "mkv"].includes(ext)) return "video";
  if (["mp3", "wav", "m4a", "ogg"].includes(ext)) return "audio";
  if (["jpg", "jpeg", "png", "webp"].includes(ext)) return "image";
  return "file";
}

// --- Box 1: attachments ----------------------------------------------------
function renderAssets() {
  const list = $("assetList");
  list.innerHTML = "";
  state.assets.forEach((file, i) => {
    const kind = kindOf(file);
    const card = el("div", "attachment");
    const url = URL.createObjectURL(file);
    let preview;
    if (kind === "video") { preview = el("video"); preview.src = url; preview.controls = true; preview.muted = true; preview.playsInline = true; }
    else if (kind === "audio") { preview = el("audio"); preview.src = url; preview.controls = true; }
    else if (kind === "image") { preview = el("img"); preview.src = url; preview.alt = file.name; }
    else { preview = el("div", "file-icon", "📄"); }
    const info = el("div", "att-info");
    info.innerHTML = `<div class="att-name">${esc(file.name)}</div><div class="muted">${esc(kind)} · ${esc(fmtSize(file.size))}</div>`;
    const remove = el("button", "danger", "Remove");
    remove.type = "button";
    remove.onclick = () => { URL.revokeObjectURL(url); state.assets.splice(i, 1); renderAssets(); updateGenerate(); };
    card.append(preview, info, remove);
    list.appendChild(card);
  });
  updateGenerate();
}
function addAssets(files) {
  for (const f of files || []) state.assets.push(f);
  renderAssets();
}
function hasGeneratable() {
  return state.assets.some((f) => kindOf(f) === "video" || kindOf(f) === "image");
}
function updateGenerate() {
  const ok = hasGeneratable();
  $("generateBtn").disabled = !ok;
  $("generateHint").textContent = ok ? "" : "Add a video or an image to generate.";
}
const drop = $("drop");
drop.onclick = () => $("assetInput").click();
$("assetInput").onchange = (e) => { addAssets(e.target.files); e.target.value = ""; };
["dragover", "dragenter"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
drop.addEventListener("drop", (e) => addAssets(e.dataTransfer.files));

// --- Box 2: style reference ---------------------------------------------------
function setReference(file) {
  if (!file) return;
  state.referenceFile = file;
  $("refUrl").value = "";
  const url = URL.createObjectURL(file);
  const vid = $("refPreview");
  vid.src = url; vid.style.display = "block";
  vid.onloadedmetadata = () => {
    $("refMeta").textContent = `${file.name} — ${fmtSize(file.size)} — ${vid.duration.toFixed(1)}s — ${vid.videoWidth}×${vid.videoHeight}`;
  };
}
const refDrop = $("refDrop");
refDrop.onclick = () => $("refInput").click();
$("refInput").onchange = (e) => { setReference(e.target.files[0]); e.target.value = ""; };
["dragover", "dragenter"].forEach((ev) => refDrop.addEventListener(ev, (e) => { e.preventDefault(); refDrop.classList.add("over"); }));
["dragleave", "drop"].forEach((ev) => refDrop.addEventListener(ev, (e) => { e.preventDefault(); refDrop.classList.remove("over"); }));
refDrop.addEventListener("drop", (e) => setReference(e.dataTransfer.files[0]));
$("refUrl").addEventListener("input", () => {
  if ($("refUrl").value.trim()) {
    state.referenceFile = null;
    $("refPreview").style.display = "none"; $("refPreview").removeAttribute("src");
    $("refMeta").textContent = "";
  }
});

// --- Your Gemini API key (BYOK) -------------------------------------------
// Saved in this browser only (localStorage). Sent with each Generate as
// the geminiKey form field; the server uses it for that build only and
// never stores it. A key must look like a Gemini key (starts with AIza).
const KEY_STORAGE = "reelStudioGeminiKey";
function maskKey(k) { return "••••" + String(k || "").slice(-4); }
function renderKeyCard() {
  const saved = localStorage.getItem(KEY_STORAGE) || "";
  $("keySaved").hidden = !saved;
  $("keyEntry").hidden = !!saved;
  if (saved) $("keyMasked").textContent = maskKey(saved);
  $("keyError").hidden = true;
}
$("saveKeyBtn").onclick = () => {
  const v = $("keyInput").value.trim();
  if (!/^\S{20,200}$/.test(v)) {
    const err = $("keyError");
    err.textContent = "That doesn't look like an API key — paste the whole key from Google AI Studio, with no spaces.";
    err.hidden = false;
    $("keyInput").focus();
    return;
  }
  localStorage.setItem(KEY_STORAGE, v);
  $("keyInput").value = "";
  renderKeyCard();
};
$("clearKeyBtn").onclick = () => {
  localStorage.removeItem(KEY_STORAGE);
  $("keyInput").value = "";
  renderKeyCard();
  $("keyInput").focus();
};
$("keyInput").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("saveKeyBtn").click(); } });

// --- Generate: build → render → poll ---------------------------------------
function setStatus(html) { $("generateStatus").innerHTML = html; }
function setLog(lines) {
  const logEl = $("generateLog");
  logEl.hidden = false;
  logEl.textContent = (lines || []).join("\n");
}
function qaOneLiner(job) {
  if (!job.qa) return job.status === "done" ? "Quality check: done." : "";
  const lines = job.qa.lines || [];
  const passes = lines.filter((l) => l.startsWith("PASS")).length;
  const fails = lines.filter((l) => l.startsWith("FAIL")).length;
  const total = passes + fails;
  if (job.qa.pass) return `Quality check: ${passes}/${total} passed`;
  const firstFail = lines.find((l) => l.startsWith("FAIL")) || "failed";
  return `Quality check: FAILED — ${firstFail}`;
}

$("generateBtn").onclick = async () => {
  const btn = $("generateBtn");
  const prompt = $("promptText").value.trim();
  if (!prompt) { setStatus(`<p class="fail">Write a prompt first — the video's words come from it.</p>`); $("promptText").focus(); return; }
  if (!hasGeneratable()) { setStatus(`<p class="fail">Add a video or an image to generate.</p>`); return; }
  btn.disabled = true; btn.textContent = "Building timeline…";
  setStatus(`<p class="muted">Building timeline…</p>`);
  setLog([]);
  try {
    const fd = new FormData();
    state.assets.forEach((f) => fd.append("assets", f));
    if (state.referenceFile) fd.append("reference", state.referenceFile);
    const refUrl = $("refUrl").value.trim();
    if (refUrl) fd.append("referenceUrl", refUrl);
    const savedKey = localStorage.getItem(KEY_STORAGE);
    if (savedKey) fd.append("geminiKey", savedKey);
    fd.append("prompt", prompt);
    fd.append("style", state.style);
    const r = await fetch("/api/build", { method: "POST", body: fd });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "Build failed");
    state.timelineId = data.id;
    const extra = (data.assets || []).filter((a) => !a.used);
    const extraLine = extra.length
      ? `<p class="muted">${extra.length} extra file${extra.length > 1 ? "s" : ""} saved but not used in this render: ${extra.map((a) => esc(a.name)).join(", ")}.</p>` : "";
    const plannerLine = data.planner === "gemini"
      ? `<p class="muted">Planned by AI${data.aiKey === "request" ? " with your key" : data.aiKey === "server" ? " with the server key" : ""}.</p>`
      : `<p class="muted">AI unavailable — used the simple plan.${localStorage.getItem(KEY_STORAGE) ? " Your saved key did not work — check it and try again." : " Add your Gemini key below the prompt to turn AI planning on."}</p>`;
    const styleLine = data.style === "reference"
      ? `<p class="muted">Style matched from your reference.${data.styleSummary ? ` ${esc(data.styleSummary)}` : ""}</p>`
      : `<p class="muted">Default style.${data.styleNote ? ` ${esc(data.styleNote)}` : ""}</p>`;
    const photoCount = (data.images || []).filter((i) => i.status === "ok").length;
    const imageLine = photoCount
      ? `<p class="muted">${photoCount} scene${photoCount > 1 ? "s" : ""} got a photo.</p>` : "";
    setStatus(`<p><span class="ok">Timeline built.</span> ${data.timeline.durationFrames} frames · ${data.timeline.captions.length} caption cues.</p>${plannerLine}${styleLine}${imageLine}${extraLine}`);
    if (data.log) setLog(data.log.split("\n").slice(-20));
    // Render
    btn.textContent = "Rendering… (this takes 1–2 minutes)";
    setStatus(`<p class="muted">Rendering… (this takes 1–2 minutes)</p>`);
    const rr = await fetch("/api/render", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ timelineId: data.id, style: state.style }) });
    const rdata = await rr.json();
    if (!rr.ok) throw new Error(rdata.error || "Render start failed");
    state.jobId = rdata.jobId;
    clearInterval(state.pollTimer);
    state.pollTimer = setInterval(pollRender, 2000);
    pollRender();
  } catch (e) {
    setStatus(`<p class="fail">Could not generate: ${esc(e.message)}</p>`);
    btn.disabled = false; btn.textContent = "Generate video";
  }
};

async function pollRender() {
  if (!state.jobId) return;
  try {
    const r = await fetch(`/api/render/${encodeURIComponent(state.jobId)}`);
    const job = await r.json();
    if (job.log) setLog(job.log.slice(-40));
    if (job.status === "done" || job.status === "failed") {
      clearInterval(state.pollTimer);
      const btn = $("generateBtn");
      btn.disabled = !hasGeneratable(); btn.textContent = "Generate video";
      showResult(job);
    }
  } catch (e) { /* keep polling on transient errors */ }
}

function showResult(job) {
  if (job.status === "failed") {
    setStatus(`<p class="fail">Render failed: ${esc(job.error || "unknown error")}</p>`);
    return;
  }
  const title = ($("promptText").value.trim().split("\n")[0] || "Untitled").slice(0, 80);
  // Newest render goes to the top of the session history.
  state.history.unshift({ title, mp4Url: job.mp4Url });
  renderHistory();
  const result = $("result");
  result.hidden = false;
  const vid = $("resultVideo");
  vid.src = job.mp4Url; vid.load();
  $("qaLine").textContent = qaOneLiner(job);
  const dl = $("downloadBtn");
  dl.href = job.mp4Url;
  dl.setAttribute("download", `${state.timelineId || "reel"}.mp4`);
  setStatus(`<p><span class="ok">Done.</span> Your video is ready below.</p>`);
  result.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderHistory() {
  const card = $("historyCard");
  if (!state.history.length) { card.hidden = true; return; }
  card.hidden = false;
  const list = $("historyList");
  list.innerHTML = "";
  state.history.forEach((h) => {
    const li = el("li");
    li.innerHTML = `<span>${esc(h.title)}</span> <a href="${esc(h.mp4Url)}" download>Download</a>`;
    list.appendChild(li);
  });
}

renderAssets();
renderKeyCard();
