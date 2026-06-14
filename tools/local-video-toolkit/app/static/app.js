const healthEl = document.querySelector("#health");
const jobsEl = document.querySelector("#jobs");
const editJobsEl = document.querySelector("#editJobs");
const noticeEl = document.querySelector("#notice");
const editNoticeEl = document.querySelector("#editNotice");
const form = document.querySelector("#jobForm");
const editForm = document.querySelector("#editJobForm");
const refreshButton = document.querySelector("#refreshJobs");

function setNotice(message, isError = false) {
  noticeEl.textContent = message;
  noticeEl.classList.toggle("error", isError);
}

function setEditNotice(message, isError = false) {
  editNoticeEl.textContent = message;
  editNoticeEl.classList.toggle("error", isError);
}

function asPayload(formData) {
  return {
    inputPath: formData.get("inputPath").trim(),
    outputDir: formData.get("outputDir").trim(),
    segmentCount: Number(formData.get("segmentCount")),
    concurrency: Number(formData.get("concurrency")),
    frameIntervalSeconds: Number(formData.get("frameIntervalSeconds")),
    concatSegments: formData.has("concatSegments"),
    confirmLongVideo: formData.has("confirmLongVideo"),
    confirmDiskEstimate: formData.has("confirmDiskEstimate"),
  };
}

function asEditPayload(formData) {
  return {
    inputPath: formData.get("inputPath").trim(),
    outputDir: formData.get("outputDir").trim(),
    preset: formData.get("preset"),
    analysisIntervalSeconds: Number(formData.get("analysisIntervalSeconds")),
    staticSpeed: Number(formData.get("staticSpeed")),
    motionSpeed: Number(formData.get("motionSpeed")),
    preserveContextSeconds: Number(formData.get("preserveContextSeconds")),
    enableOcr: formData.has("enableOcr"),
  };
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

const stageLabels = {
  queued: "排队中",
  probing: "读取视频时长",
  splitting_frames: "切割与抽帧",
  analyzing: "分析录屏",
  exporting: "导出视频",
  merging: "合并视频",
  reporting: "写报告",
  completed: "已完成",
  failed: "失败",
  cancelled: "已取消",
};

function progressPercent(job) {
  const value = Number(job.progress ?? 0);
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

function dependencyLine(name, ready, installButtonId) {
  const button = ready
    ? ""
    : `<button class="install-btn" id="${installButtonId}" style="margin-left:12px">一键安装</button>`;
  return `<span class="dot ${ready ? "ok" : "warn"}"></span><span>${name} ${
    ready ? "已就绪" : "未安装"
  }</span>${button}`;
}

async function loadHealth() {
  try {
    const response = await fetch("/api/health");
    const health = await response.json();
    const ffmpegReady = health.ffmpeg && health.ffprobe;
    const opencvReady = Boolean(health.opencv);

    healthEl.innerHTML = [
      dependencyLine("FFmpeg", ffmpegReady, "installFfmpeg"),
      dependencyLine("OpenCV", opencvReady, "installOpenCv"),
    ].join("");

    const installFfmpegBtn = document.querySelector("#installFfmpeg");
    if (installFfmpegBtn) {
      installFfmpegBtn.addEventListener("click", installFfmpeg);
    }

    const installOpenCvBtn = document.querySelector("#installOpenCv");
    if (installOpenCvBtn) {
      installOpenCvBtn.addEventListener("click", installOpenCv);
    }
  } catch (error) {
    healthEl.innerHTML = '<span class="dot warn"></span><span>环境检查失败</span>';
  }
}

async function installFfmpeg() {
  const btn = document.querySelector("#installFfmpeg");
  btn.disabled = true;
  btn.textContent = "安装中...";
  setNotice("正在下载并安装 FFmpeg，请稍等...");
  try {
    const response = await fetch("/api/ffmpeg/install", { method: "POST" });
    const result = await response.json();
    if (!response.ok) {
      setNotice(result.detail || "安装失败", true);
      btn.disabled = false;
      btn.textContent = "重试安装";
      return;
    }
    setNotice(result.status === "already_installed" ? "FFmpeg 已安装" : "FFmpeg 安装成功");
    await loadHealth();
  } catch (error) {
    setNotice("安装失败，请检查本地服务和网络连接。", true);
    btn.disabled = false;
    btn.textContent = "重试安装";
  }
}

async function installOpenCv() {
  const btn = document.querySelector("#installOpenCv");
  btn.disabled = true;
  btn.textContent = "安装中...";
  setNotice("正在安装 OpenCV，这一步可能需要一点时间...");
  try {
    const response = await fetch("/api/opencv/install", { method: "POST" });
    const result = await response.json();
    if (!response.ok) {
      setNotice(result.detail || "OpenCV 安装失败", true);
      btn.disabled = false;
      btn.textContent = "重试安装";
      return;
    }
    setNotice(result.status === "already_installed" ? "OpenCV 已安装" : "OpenCV 安装成功");
    await loadHealth();
  } catch (error) {
    setNotice("OpenCV 安装失败，请检查本地服务和网络连接。", true);
    btn.disabled = false;
    btn.textContent = "重试安装";
  }
}

function renderOutputList(outputs = []) {
  if (!outputs.length) {
    return "";
  }
  return outputs.map((output) => `<span>${escapeHtml(output.kind)}：${escapeHtml(output.path)}</span>`).join("");
}

function renderJob(job, options = {}) {
  const status = job.status || "unknown";
  const safeStatus = escapeHtml(status);
  const stage = job.stage || status;
  const percent = progressPercent(job);
  const completedUnits = job.completedUnits ?? 0;
  const totalUnits = job.totalUnits ?? 0;
  const canCancel = options.cancelType && (status === "queued" || status === "running");
  const cancelAttr = options.cancelType === "edit" ? "data-cancel-edit" : "data-cancel";
  const details = job.preset
    ? `<span>模式：${escapeHtml(job.preset)}</span>`
    : `<span>切割：${escapeHtml(job.segmentCount || "-")} 段，并发：${escapeHtml(
        job.concurrency || "-"
      )}，抽帧：${escapeHtml(job.frameIntervalSeconds || "-")} 秒</span>`;

  return `
    <article class="job">
      <div class="job-head">
        <div class="job-title">${escapeHtml(job.id)}</div>
        <span class="badge ${safeStatus}">${safeStatus}</span>
      </div>
      <div class="meta">
        <span>输入：${escapeHtml(job.inputPath)}</span>
        <span>输出：${escapeHtml(job.outputDir)}</span>
        ${details}
        <span>阶段：${escapeHtml(stageLabels[stage] || stage)} · ${escapeHtml(completedUnits)} / ${escapeHtml(
          totalUnits
        )} 单元</span>
        <span>${escapeHtml(job.message)}</span>
        ${renderOutputList(job.outputs)}
      </div>
      <div class="progress" aria-label="任务进度 ${percent}%">
        <div class="progress-bar" style="width: ${percent}%"></div>
      </div>
      <div class="progress-text">${percent}%</div>
      ${canCancel ? `<button class="danger" ${cancelAttr}="${escapeHtml(job.id)}">取消任务</button>` : ""}
    </article>
  `;
}

function renderJobs(items) {
  if (!items.length) {
    jobsEl.innerHTML = '<div class="empty">暂无拆分任务</div>';
    return;
  }
  jobsEl.innerHTML = items.map((job) => renderJob(job, { cancelType: "video" })).join("");
}

async function loadJobs() {
  const response = await fetch("/api/jobs");
  const payload = await response.json();
  renderJobs(payload.items || []);
}

async function loadEditJob(jobId) {
  const response = await fetch(`/api/edit-jobs/${encodeURIComponent(jobId)}`);
  if (!response.ok) {
    return;
  }
  const job = await response.json();
  editJobsEl.innerHTML = renderJob(job, { cancelType: "edit" });
  if (job.status === "queued" || job.status === "running") {
    setTimeout(() => loadEditJob(jobId), 2000);
  }
}

async function cancelJob(jobId) {
  await fetch(`/api/jobs/${encodeURIComponent(jobId)}/cancel`, { method: "POST" });
  await loadJobs();
}

async function cancelEditJob(jobId) {
  await fetch(`/api/edit-jobs/${encodeURIComponent(jobId)}/cancel`, { method: "POST" });
  await loadEditJob(jobId);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  setNotice("正在创建任务...");
  const payload = asPayload(new FormData(form));

  try {
    const response = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok) {
      setNotice(result.detail || "任务创建失败", true);
      return;
    }
    setNotice(`任务已创建：${result.id}`);
    await loadJobs();
  } catch (error) {
    setNotice("本地服务不可用，请确认启动窗口仍在运行。", true);
  }
});

editForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setEditNotice("正在创建剪辑任务...");
  const payload = asEditPayload(new FormData(editForm));

  try {
    const response = await fetch("/api/edit-jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok) {
      setEditNotice(result.detail || "剪辑任务创建失败", true);
      return;
    }
    setEditNotice(`剪辑任务已创建：${result.id}`);
    await loadEditJob(result.id);
  } catch (error) {
    setEditNotice("本地服务不可用，请确认启动窗口仍在运行。", true);
  }
});

jobsEl.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-cancel]");
  if (button) {
    await cancelJob(button.dataset.cancel);
  }
});

editJobsEl.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-cancel-edit]");
  if (button) {
    await cancelEditJob(button.dataset.cancelEdit);
  }
});

refreshButton.addEventListener("click", loadJobs);

loadHealth();
loadJobs();
setInterval(loadJobs, 5000);
