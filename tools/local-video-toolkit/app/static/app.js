const healthEl = document.querySelector("#health");
const jobsEl = document.querySelector("#jobs");
const noticeEl = document.querySelector("#notice");
const form = document.querySelector("#jobForm");
const refreshButton = document.querySelector("#refreshJobs");

function setNotice(message, isError = false) {
  noticeEl.textContent = message;
  noticeEl.classList.toggle("error", isError);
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

async function loadHealth() {
  try {
    const response = await fetch("/api/health");
    const health = await response.json();
    const ready = health.ffmpeg && health.ffprobe;
    healthEl.innerHTML = `<span class="dot ${ready ? "ok" : "warn"}"></span><span>${
      ready ? "FFmpeg 已就绪" : "请先安装 FFmpeg/FFprobe"
    }</span>`;
  } catch (error) {
    healthEl.innerHTML = '<span class="dot warn"></span><span>环境检查失败</span>';
  }
}

function renderJobs(items) {
  if (!items.length) {
    jobsEl.innerHTML = '<div class="empty">暂无任务</div>';
    return;
  }

  jobsEl.innerHTML = items
    .map((job) => {
      const status = job.status || "unknown";
      const safeStatus = escapeHtml(status);
      const stage = job.stage || status;
      const percent = progressPercent(job);
      const completedUnits = job.completedUnits ?? 0;
      const totalUnits = job.totalUnits ?? 0;
      const canCancel = status === "queued" || status === "running";
      return `
        <article class="job">
          <div class="job-head">
            <div class="job-title">${escapeHtml(job.id)}</div>
            <span class="badge ${safeStatus}">${safeStatus}</span>
          </div>
          <div class="meta">
            <span>输入：${escapeHtml(job.inputPath)}</span>
            <span>输出：${escapeHtml(job.outputDir)}</span>
            <span>切割：${escapeHtml(job.segmentCount || "-")} 段，并发：${escapeHtml(
        job.concurrency || "-"
      )}，抽帧：${escapeHtml(job.frameIntervalSeconds || "-")} 秒</span>
            <span>阶段：${escapeHtml(stageLabels[stage] || stage)} · ${escapeHtml(completedUnits)} / ${escapeHtml(
        totalUnits
      )} 单元</span>
            <span>${escapeHtml(job.message)}</span>
          </div>
          <div class="progress" aria-label="任务进度 ${percent}%">
            <div class="progress-bar" style="width: ${percent}%"></div>
          </div>
          <div class="progress-text">${percent}%</div>
          ${canCancel ? `<button class="danger" data-cancel="${escapeHtml(job.id)}">取消任务</button>` : ""}
        </article>
      `;
    })
    .join("");
}

async function loadJobs() {
  const response = await fetch("/api/jobs");
  const payload = await response.json();
  renderJobs(payload.items || []);
}

async function cancelJob(jobId) {
  await fetch(`/api/jobs/${encodeURIComponent(jobId)}/cancel`, { method: "POST" });
  await loadJobs();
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

jobsEl.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-cancel]");
  if (button) {
    await cancelJob(button.dataset.cancel);
  }
});

refreshButton.addEventListener("click", loadJobs);

loadHealth();
loadJobs();
setInterval(loadJobs, 5000);
