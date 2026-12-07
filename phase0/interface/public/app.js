// phase0/interface/public/app.js — vanilla JS, no build step.
const $ = (id) => document.getElementById(id);
const state = { videoFile: null, referenceFile: null, presets: [], style: "obsidian", timelineId: null, timeline: null, jobId: null, pollTimer: null };

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

// --- Dynamic rows -----------------------------------------------------------
function pillRow(value = "", label = "") {
  const row = el("div", "row");
  row.innerHTML = `<div><label>Value</label><input type="text" class="pill-value" value="${esc(value)}"></div>
    <div><label>Label</label><input type="text" class="pill-label" value="${esc(label)}"></div>
    <div style="flex:0"><button type="button" class="danger">Remove</button></div>`;
  row.querySelector(".danger").onclick = () => row.remove();
  return row;
}
function checkRow(label = "", count = "") {
  const row = el("div", "row");
  row.innerHTML = `<div><label>Label</label><input type="text" class="check-label" value="${esc(label)}"></div>
    <div><label>Count</label><input type="number" class="check-count" value="${esc(count)}"></div>
    <div style="flex:0"><label>Done</label><input type="checkbox" class="check-done" checked></div>
    <div style="flex:0"><button type="button" class="danger">Remove</button></div>`;
  row.querySelector(".danger").onclick = () => row.remove();
  return row;
}
function showRow(label = "", value = "") {
  const row = el("div", "row");
  row.innerHTML = `<div><label>Label</label><input type="text" class="show-label" value="${esc(label)}"></div>
    <div><label>Value</label><input type="number" class="show-value" value="${esc(value)}"></div>
    <div style="flex:0"><button type="button" class="danger">Remove</button></div>`;
  row.querySelector(".danger").onclick = () => row.remove();
  return row;
}
function seedRows() {
  const pills = [["237", "free sites"], ["88", "directories"], ["10", "launch sites"]];
  pills.forEach(([v, l]) => $("statPills").appendChild(pillRow(v, l)));
  const checks = [["Directories", 88], ["Launch sites", 10], ["Marketplaces", 51], ["Citations", 65]];
  checks.forEach(([l, c]) => $("checklistRows").appendChild(checkRow(l, c)));
  const shows = [["Free sites", 237], ["Directories", 88], ["Marketplaces", 51], ["Citations", 65]];
  shows.forEach(([l, v]) => $("showcaseStats").appendChild(showRow(l, v)));
}
$("addPill").onclick = () => $("statPills").appendChild(pillRow());
$("addCheckRow").onclick = () => $("checklistRows").appendChild(checkRow());
$("addShowStat").onclick = () => $("showcaseStats").appendChild(showRow());

// --- Step 1: video ----------------------------------------------------------
function setVideo(file) {
  if (!file) return;
  state.videoFile = file;
  const url = URL.createObjectURL(file);
  const vid = $("videoPreview");
  vid.src = url; vid.style.display = "block";
  vid.onloadedmetadata = () => {
    $("videoMeta").textContent = `${file.name} — ${(file.size / 1024 / 1024).toFixed(2)} MB — ${vid.duration.toFixed(1)}s — ${vid.videoWidth}×${vid.videoHeight}`;
  };
}
const drop = $("drop");
drop.onclick = () => $("videoInput").click();
$("videoInput").onchange = (e) => setVideo(e.target.files[0]);
["dragover", "dragenter"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
drop.addEventListener("drop", (e) => setVideo(e.dataTransfer.files[0]));

// --- Box 2: reference video / URL (one or the other) -----------------------
function setReference(file) {
  if (!file) return;
  state.referenceFile = file;
  $("refUrl").value = "";
  const url = URL.createObjectURL(file);
  const vid = $("refPreview");
  vid.src = url; vid.style.display = "block";
  vid.onloadedmetadata = () => {
    $("refMeta").textContent = `${file.name} — ${(file.size / 1024 / 1024).toFixed(2)} MB — ${vid.duration.toFixed(1)}s — ${vid.videoWidth}×${vid.videoHeight}`;
  };
}
const refDrop = $("refDrop");
refDrop.onclick = () => $("refInput").click();
$("refInput").onchange = (e) => setReference(e.target.files[0]);
["dragover", "dragenter"].forEach((ev) => refDrop.addEventListener(ev, (e) => { e.preventDefault(); refDrop.classList.add("over"); }));
["dragleave", "drop"].forEach((ev) => refDrop.addEventListener(ev, (e) => { e.preventDefault(); refDrop.classList.remove("over"); }));
refDrop.addEventListener("drop", (e) => setReference(e.dataTransfer.files[0]));
$("refUrl").addEventListener("input", () => {
  // A pasted URL replaces the uploaded file (file wins only if re-chosen).
  if ($("refUrl").value.trim()) { state.referenceFile = null; $("refPreview").style.display = "none"; $("refPreview").removeAttribute("src"); $("refMeta").textContent = ""; }
});

// --- Step 3: presets --------------------------------------------------------
async function loadPresets() {
  try {
    const r = await fetch("/api/presets");
    const data = await r.json();
    state.presets = data.presets || [];
    const grid = $("presetGrid");
    grid.innerHTML = "";
    state.presets.forEach((p) => {
      const card = el("div", "preset-card" + (p.id === state.style ? " selected" : ""));
      const sw = ["background", "surface", "accent", "highlight", "text"].map((k) => `<span style="background:${p.palette[k] || "#888"}" title="${k}: ${p.palette[k] || ""}"></span>`).join("");
      card.innerHTML = `<h3>${esc(p.name)}</h3><div class="swatches">${sw}</div>
        <div class="fonts">Headline: ${esc(p.typography.headlineFont)} · Body: ${esc(p.typography.bodyFont)} · Mono: ${esc(p.typography.monoFont)}</div>
        <div class="fonts">Avg shot ${p.motionProfile.avgShotSeconds}s · SFX: ${esc(p.sfxVibe || "—")} · Framing: ${esc(p.speakerFraming.kind)}</div>`;
      card.onclick = () => { state.style = p.id; document.querySelectorAll(".preset-card").forEach((c) => c.classList.remove("selected")); card.classList.add("selected"); showTokens(p); };
      grid.appendChild(card);
    });
    const sel = state.presets.find((p) => p.id === state.style) || state.presets[0];
    if (sel) showTokens(sel);
  } catch (e) {
    $("presetGrid").innerHTML = `<p class="fail">Could not load presets: ${esc(e.message)}</p>`;
  }
}
function showTokens(p) {
  $("dnaTokens").innerHTML = `<pre>${esc(JSON.stringify({ palette: p.palette, typography: p.typography, captionStyle: p.captionStyle, speakerFraming: p.speakerFraming, backgroundEngine: p.backgroundEngine, motionProfile: p.motionProfile }, null, 2))}</pre>`;
}

// --- Step 2: collect elements ----------------------------------------------
function collectElements() {
  const pills = [...document.querySelectorAll("#statPills .row")].map((r) => ({ value: r.querySelector(".pill-value").value, label: r.querySelector(".pill-label").value })).filter((x) => x.label || x.value);
  const checks = [...document.querySelectorAll("#checklistRows .row")].map((r) => ({ label: r.querySelector(".check-label").value, done: r.querySelector(".check-done").checked, count: Number(r.querySelector(".check-count").value) || 0 })).filter((x) => x.label);
  const shows = [...document.querySelectorAll("#showcaseStats .row")].map((r) => ({ label: r.querySelector(".show-label").value, value: Number(r.querySelector(".show-value").value) || 0 })).filter((x) => x.label);
  return {
    hook: { headline: $("hookHeadline").value, subhead: $("hookSubhead").value },
    product: { url: $("productUrl").value, title: $("productTitle").value, statPills: pills, ctaLabel: $("productCta").value },
    terminal: { prompt: $("terminalPrompt").value, logLines: $("terminalLogs").value.split("\n").map((s) => s.trim()).filter(Boolean) },
    checklist: { title: $("checklistTitle").value, progressPct: Number($("checklistPct").value) || 100, rows: checks },
    showcase: { title: $("showcaseTitle").value, stats: shows, tags: $("showcaseTags").value.split(",").map((s) => s.trim()).filter(Boolean) },
    cta: { keyword: $("ctaKeyword").value, prompt: $("ctaPrompt").value, dmText: $("ctaDm").value, handle: $("ctaHandle").value },
  };
}

// --- Step 4: build ----------------------------------------------------------
$("buildBtn").onclick = async () => {
  const out = $("buildOut");
  if (!state.videoFile) { out.innerHTML = `<p class="fail">Upload a video in step 1 first.</p>`; return; }
  const btn = $("buildBtn"); btn.disabled = true; btn.textContent = "Building…";
  out.innerHTML = `<p class="muted">Running build-timeline…</p>`;
  try {
    const fd = new FormData();
    fd.append("video", state.videoFile);
    fd.append("elements", JSON.stringify(collectElements()));
    fd.append("script", $("scriptText").value);
    fd.append("style", state.style);
    if (state.referenceFile) fd.append("reference", state.referenceFile);
    const refUrl = $("refUrl").value.trim();
    if (refUrl) fd.append("referenceUrl", refUrl);
    fd.append("prompt", $("promptText").value);
    const r = await fetch("/api/build", { method: "POST", body: fd });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error + (data.log ? "\n" + data.log : ""));
    state.timelineId = data.id; state.timeline = data.timeline;
    const t = data.timeline;
    const secs = (t.durationFrames / t.fps).toFixed(1);
    const beats = t.scenes.map((s) => `<tr><td>${esc(s.beat)}</td><td>${esc(s.kind)}</td><td>${s.startFrame}–${s.endFrame}</td><td>${((s.endFrame - s.startFrame) / t.fps).toFixed(1)}s</td></tr>`).join("");
    const refLine = data.reference
      ? `<p class="muted">Reference: ${esc(data.reference.type === "file" ? `uploaded file ${data.reference.filename}` : `URL ${data.reference.url}`)} — saved with the job; render uses preset ${esc(state.style)} (style extraction is Phase 2).</p>` : "";
    const promptLine = data.prompt ? `<p class="muted">Prompt: ${esc(data.prompt)}</p>` : "";
    const warn = data.meta && data.meta.estimated
      ? `<div class="warn">⚠️ Captions are ESTIMATED (transcriptionSource: ${esc(data.meta.transcriptionSource)}) — evenly-spaced script words, not real word timestamps. Install faster-whisper for real captions.</div>` : "";
    out.innerHTML = `<p><span class="ok">Timeline built.</span> ${t.durationFrames} frames · ${secs}s · ${t.captions.length} caption cues · <a href="${esc(data.timelineUrl)}" target="_blank" rel="noreferrer">download timeline JSON</a></p>${warn}${refLine}${promptLine}
      <table><tr><th>Beat</th><th>Card</th><th>Frames</th><th>Duration</th></tr>${beats}</table>`;
    $("renderBtn").disabled = false;
  } catch (e) {
    out.innerHTML = `<p class="fail">Build failed: ${esc(e.message)}</p>`;
  } finally { btn.disabled = false; btn.textContent = "Build timeline"; }
};

// --- Steps 5–6: render + QA -----------------------------------------------
$("renderBtn").onclick = async () => {
  const out = $("renderOut");
  if (!state.timelineId) { out.innerHTML = `<p class="fail">Build a timeline first.</p>`; return; }
  const btn = $("renderBtn"); btn.disabled = true; btn.textContent = "Rendering…";
  out.innerHTML = `<p class="muted">Starting render job…</p>`;
  try {
    const r = await fetch("/api/render", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ timelineId: state.timelineId, style: state.style }) });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "Render start failed");
    state.jobId = data.jobId;
    out.innerHTML = `<p class="muted">Job ${esc(data.jobId)} — polling…</p><pre id="renderLog"></pre>`;
    clearInterval(state.pollTimer);
    state.pollTimer = setInterval(pollRender, 2000);
    pollRender();
  } catch (e) {
    out.innerHTML = `<p class="fail">Render failed to start: ${esc(e.message)}</p>`;
    btn.disabled = false; btn.textContent = "Render MP4";
  }
};
async function pollRender() {
  if (!state.jobId) return;
  try {
    const r = await fetch(`/api/render/${encodeURIComponent(state.jobId)}`);
    const job = await r.json();
    const logEl = $("renderLog");
    if (logEl) logEl.textContent = (job.log || []).join("\n");
    if (job.status === "done" || job.status === "failed") {
      clearInterval(state.pollTimer);
      $("renderBtn").disabled = false; $("renderBtn").textContent = "Render MP4";
      showResult(job);
    }
  } catch (e) { /* keep polling on transient errors */ }
}
function showResult(job) {
  const out = $("resultOut");
  if (job.status === "failed") {
    out.innerHTML = `<p class="fail">Render FAILED: ${esc(job.error || "unknown error")}</p><pre>${esc((job.log || []).slice(-40).join("\n"))}</pre>`;
    return;
  }
  const qa = job.qa;
  const rows = qa ? qa.lines.filter((l) => /^(PASS|FAIL)/.test(l)).map((l) => {
    const pass = l.startsWith("PASS");
    const m = l.match(/^(PASS|FAIL)\s+(.*?)\s+\(got:\s*(.*)\)$/);
    return `<tr><td class="${pass ? "pass" : "fail"}">${pass ? "PASS" : "FAIL"}</td><td>${esc(m ? m[2] : l)}</td><td>${esc(m ? m[3] : "")}</td></tr>`;
  }).join("") : "";
  out.innerHTML = `<p><span class="${qa && qa.pass ? "ok" : "fail"}">QA ${qa && qa.pass ? "PASS" : "FAIL"}</span></p>
    ${rows ? `<table><tr><th></th><th>Check</th><th>Got</th></tr>${rows}</table>` : `<p class="muted">No QA lines returned.</p>`}
    ${job.mp4Url ? `<p><a href="${esc(job.mp4Url)}" download><button type="button">Download MP4</button></a></p><video id="resultVideo" src="${esc(job.mp4Url)}" controls></video>` : ""}`;
}

seedRows();
loadPresets();
