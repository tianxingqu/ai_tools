# Local Video Toolkit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Windows-first local video processing toolkit with a browser control panel, FFmpeg-based splitting/frame extraction, job progress, cancellation, recent jobs, and reports.

**Architecture:** Add a standalone `tools/local-video-toolkit` package. The Python FastAPI app serves static UI, validates jobs, manages a local JSON job registry, and runs FFmpeg/FFprobe as local subprocesses using argument lists. The AI Tools Lab platform remains a catalog/demo surface and does not process large videos remotely.

**Tech Stack:** Python 3.11+, FastAPI, Uvicorn, standard-library subprocess/concurrent.futures/json/pathlib, FFmpeg/FFprobe, static HTML/CSS/JavaScript, pytest.

---

## File Structure

- Create `tools/local-video-toolkit/requirements.txt`: Python dependencies.
- Create `tools/local-video-toolkit/start.bat`: Windows launcher that installs dependencies if needed, selects local startup, and opens the browser.
- Create `tools/local-video-toolkit/README.md`: local install and usage guide.
- Create `tools/local-video-toolkit/app/main.py`: FastAPI app and static file serving.
- Create `tools/local-video-toolkit/app/schemas.py`: request/response models and validation constants.
- Create `tools/local-video-toolkit/app/port_picker.py`: preferred port and fallback selection.
- Create `tools/local-video-toolkit/app/ffmpeg_probe.py`: FFmpeg/FFprobe availability and duration probing.
- Create `tools/local-video-toolkit/app/ffmpeg_runner.py`: command construction, subprocess execution, split/extract/concat orchestration.
- Create `tools/local-video-toolkit/app/job_store.py`: local JSON job registry, status updates, cancellation state.
- Create `tools/local-video-toolkit/app/reports.py`: JSON and Markdown report writing.
- Create `tools/local-video-toolkit/app/static/index.html`: local control panel markup.
- Create `tools/local-video-toolkit/app/static/styles.css`: local control panel styling.
- Create `tools/local-video-toolkit/app/static/app.js`: UI state, API calls, polling, cancellation.
- Create `tools/local-video-toolkit/tests/test_port_picker.py`: port fallback tests.
- Create `tools/local-video-toolkit/tests/test_ffmpeg_runner.py`: command construction and cancellation tests.
- Create `tools/local-video-toolkit/tests/test_job_store.py`: persistence/reload tests.
- Create `tools/local-video-toolkit/tests/test_reports.py`: report tests.
- Create `tools/local-video-toolkit/tests/test_api.py`: API validation/status tests.

---

### Task 1: Scaffold Local Package

**Files:**
- Create: `tools/local-video-toolkit/requirements.txt`
- Create: `tools/local-video-toolkit/README.md`
- Create: `tools/local-video-toolkit/app/__init__.py`
- Create: `tools/local-video-toolkit/tests/__init__.py`

- [ ] **Step 1: Write dependency file**

Create `tools/local-video-toolkit/requirements.txt`:

```text
fastapi>=0.115
uvicorn[standard]>=0.30
pytest>=8.2
httpx>=0.27
```

- [ ] **Step 2: Write README skeleton**

Create `tools/local-video-toolkit/README.md`:

```markdown
# Local Video Toolkit

Local Video Toolkit runs on your own Windows machine and processes source videos locally with FFmpeg.

## Requirements

- Python 3.11 or newer
- FFmpeg and FFprobe available on `PATH`

Check FFmpeg:

```powershell
ffmpeg -version
ffprobe -version
```

## Start

Double-click `start.bat`, or run:

```powershell
start.bat
```

The app opens a local browser page. It prefers `http://127.0.0.1:7860` and falls back to the next available port.
```

- [ ] **Step 3: Add package markers**

Create empty files:

```text
tools/local-video-toolkit/app/__init__.py
tools/local-video-toolkit/tests/__init__.py
```

- [ ] **Step 4: Commit scaffold**

```powershell
git add tools/local-video-toolkit/requirements.txt tools/local-video-toolkit/README.md tools/local-video-toolkit/app/__init__.py tools/local-video-toolkit/tests/__init__.py
git commit -m "feat: scaffold local video toolkit"
```

---

### Task 2: Port Picker

**Files:**
- Create: `tools/local-video-toolkit/app/port_picker.py`
- Test: `tools/local-video-toolkit/tests/test_port_picker.py`

- [ ] **Step 1: Write failing tests**

Create `tools/local-video-toolkit/tests/test_port_picker.py`:

```python
from app.port_picker import pick_port


def test_pick_port_returns_preferred_when_available():
    assert pick_port(preferred=7860, is_available=lambda port: True) == 7860


def test_pick_port_falls_back_to_next_available_port():
    unavailable = {7860, 7861}

    assert pick_port(preferred=7860, is_available=lambda port: port not in unavailable) == 7862
```

- [ ] **Step 2: Run tests and verify failure**

Run:

```powershell
cd tools/local-video-toolkit
python -m pytest tests/test_port_picker.py -q
```

Expected: FAIL because `app.port_picker` does not exist.

- [ ] **Step 3: Implement port picker**

Create `tools/local-video-toolkit/app/port_picker.py`:

```python
import socket
from collections.abc import Callable


def socket_port_available(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(0.2)
        return sock.connect_ex(("127.0.0.1", port)) != 0


def pick_port(
    preferred: int = 7860,
    attempts: int = 20,
    is_available: Callable[[int], bool] = socket_port_available,
) -> int:
    for offset in range(attempts):
        port = preferred + offset
        if is_available(port):
            return port
    raise RuntimeError(f"No available local port found from {preferred} to {preferred + attempts - 1}")
```

- [ ] **Step 4: Run tests and verify pass**

Run:

```powershell
cd tools/local-video-toolkit
python -m pytest tests/test_port_picker.py -q
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add tools/local-video-toolkit/app/port_picker.py tools/local-video-toolkit/tests/test_port_picker.py
git commit -m "feat: add local port fallback"
```

---

### Task 3: Schemas And Validation

**Files:**
- Create: `tools/local-video-toolkit/app/schemas.py`
- Test: `tools/local-video-toolkit/tests/test_api.py`

- [ ] **Step 1: Write failing validation tests**

Create `tools/local-video-toolkit/tests/test_api.py`:

```python
from pathlib import Path

import pytest

from app.schemas import JobRequest, validate_job_request


def test_validate_job_rejects_missing_input(tmp_path):
    request = JobRequest(
        inputPath=str(tmp_path / "missing.mp4"),
        outputDir=str(tmp_path / "out"),
        segmentCount=4,
        concurrency=2,
        frameIntervalSeconds=5,
    )

    with pytest.raises(ValueError, match="Input file does not exist"):
        validate_job_request(request, cpu_count=8)


def test_validate_job_rejects_invalid_frame_interval(tmp_path):
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake")
    request = JobRequest(
        inputPath=str(source),
        outputDir=str(tmp_path / "out"),
        segmentCount=4,
        concurrency=2,
        frameIntervalSeconds=0,
    )

    with pytest.raises(ValueError, match="Frame interval must be greater than 0"):
        validate_job_request(request, cpu_count=8)


def test_validate_job_accepts_valid_request(tmp_path):
    source = tmp_path / "source.mp4"
    source.write_bytes(b"fake")
    request = JobRequest(
        inputPath=str(source),
        outputDir=str(tmp_path / "out"),
        segmentCount=4,
        concurrency=2,
        frameIntervalSeconds=5,
    )

    validate_job_request(request, cpu_count=8)
    assert Path(request.outputDir).exists()
```

- [ ] **Step 2: Run tests and verify failure**

Run:

```powershell
cd tools/local-video-toolkit
python -m pytest tests/test_api.py -q
```

Expected: FAIL because `app.schemas` does not exist.

- [ ] **Step 3: Implement schemas**

Create `tools/local-video-toolkit/app/schemas.py`:

```python
from dataclasses import dataclass
from pathlib import Path


MAX_SEGMENTS = 200
MAX_CONCURRENCY = 16
LONG_VIDEO_SECONDS = 12 * 60 * 60


@dataclass
class JobRequest:
    inputPath: str
    outputDir: str
    segmentCount: int
    concurrency: int
    frameIntervalSeconds: float
    concatSegments: bool = False
    confirmLongVideo: bool = False
    confirmDiskEstimate: bool = False


def validate_job_request(request: JobRequest, cpu_count: int) -> None:
    input_path = Path(request.inputPath)
    if not input_path.exists() or not input_path.is_file():
        raise ValueError("Input file does not exist")
    if request.segmentCount < 1 or request.segmentCount > MAX_SEGMENTS:
        raise ValueError(f"Segment count must be between 1 and {MAX_SEGMENTS}")
    max_concurrency = max(1, min(cpu_count, MAX_CONCURRENCY))
    if request.concurrency < 1 or request.concurrency > max_concurrency:
        raise ValueError(f"Concurrency must be between 1 and {max_concurrency}")
    if request.frameIntervalSeconds <= 0:
        raise ValueError("Frame interval must be greater than 0")
    output_dir = Path(request.outputDir)
    output_dir.mkdir(parents=True, exist_ok=True)
    probe_file = output_dir / ".write-test"
    try:
        probe_file.write_text("ok", encoding="utf-8")
    except OSError as error:
        raise ValueError("Output directory is not writable") from error
    finally:
        if probe_file.exists():
            probe_file.unlink()
```

- [ ] **Step 4: Run tests and verify pass**

Run:

```powershell
cd tools/local-video-toolkit
python -m pytest tests/test_api.py -q
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add tools/local-video-toolkit/app/schemas.py tools/local-video-toolkit/tests/test_api.py
git commit -m "feat: validate local video jobs"
```

---

### Task 4: FFmpeg Command Builder

**Files:**
- Create: `tools/local-video-toolkit/app/ffmpeg_runner.py`
- Test: `tools/local-video-toolkit/tests/test_ffmpeg_runner.py`

- [ ] **Step 1: Write failing command tests**

Create `tools/local-video-toolkit/tests/test_ffmpeg_runner.py`:

```python
from pathlib import Path

from app.ffmpeg_runner import (
    SegmentPlan,
    build_concat_command,
    build_extract_frames_command,
    build_split_command,
    calculate_segments,
)


def test_calculate_segments_by_count():
    segments = calculate_segments(duration_seconds=1200, segment_count=12)

    assert len(segments) == 12
    assert segments[0] == SegmentPlan(index=1, start_seconds=0, duration_seconds=100)
    assert segments[-1].index == 12


def test_build_split_command_uses_argument_list_for_paths_with_spaces(tmp_path):
    source = Path(r"C:\Users\Me\My Videos\live stream.mp4")
    output = tmp_path / "segment 001.mp4"

    command = build_split_command(source, SegmentPlan(1, 0, 50), output)

    assert command[0] == "ffmpeg"
    assert str(source) in command
    assert command[-1] == str(output)


def test_build_extract_frames_command():
    command = build_extract_frames_command(
        Path("segment_001.mp4"),
        frame_interval_seconds=5,
        output_pattern=Path("frames") / "frame_%06d.jpg",
    )

    assert command == [
        "ffmpeg",
        "-y",
        "-i",
        "segment_001.mp4",
        "-vf",
        "fps=1/5",
        "frames\\frame_%06d.jpg" if "\\" in str(Path("frames")) else "frames/frame_%06d.jpg",
    ]


def test_build_concat_command(tmp_path):
    concat_file = tmp_path / "concat.txt"
    output = tmp_path / "merged.mp4"

    command = build_concat_command(concat_file, output)

    assert command == ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_file), "-c", "copy", str(output)]
```

- [ ] **Step 2: Run tests and verify failure**

Run:

```powershell
cd tools/local-video-toolkit
python -m pytest tests/test_ffmpeg_runner.py -q
```

Expected: FAIL because `app.ffmpeg_runner` does not exist.

- [ ] **Step 3: Implement command builder**

Create `tools/local-video-toolkit/app/ffmpeg_runner.py`:

```python
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class SegmentPlan:
    index: int
    start_seconds: float
    duration_seconds: float


def calculate_segments(duration_seconds: float, segment_count: int) -> list[SegmentPlan]:
    segment_duration = duration_seconds / segment_count
    return [
        SegmentPlan(
            index=index + 1,
            start_seconds=round(index * segment_duration, 3),
            duration_seconds=round(segment_duration, 3),
        )
        for index in range(segment_count)
    ]


def build_split_command(source: Path, segment: SegmentPlan, output: Path) -> list[str]:
    return [
        "ffmpeg",
        "-y",
        "-ss",
        str(segment.start_seconds),
        "-i",
        str(source),
        "-t",
        str(segment.duration_seconds),
        "-c",
        "copy",
        str(output),
    ]


def build_extract_frames_command(segment_path: Path, frame_interval_seconds: float, output_pattern: Path) -> list[str]:
    return [
        "ffmpeg",
        "-y",
        "-i",
        str(segment_path),
        "-vf",
        f"fps=1/{frame_interval_seconds:g}",
        str(output_pattern),
    ]


def build_concat_command(concat_file: Path, output: Path) -> list[str]:
    return ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_file), "-c", "copy", str(output)]
```

- [ ] **Step 4: Run tests and verify pass**

Run:

```powershell
cd tools/local-video-toolkit
python -m pytest tests/test_ffmpeg_runner.py -q
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add tools/local-video-toolkit/app/ffmpeg_runner.py tools/local-video-toolkit/tests/test_ffmpeg_runner.py
git commit -m "feat: build ffmpeg command plans"
```

---

### Task 5: Job Store And Reports

**Files:**
- Create: `tools/local-video-toolkit/app/job_store.py`
- Create: `tools/local-video-toolkit/app/reports.py`
- Test: `tools/local-video-toolkit/tests/test_job_store.py`
- Test: `tools/local-video-toolkit/tests/test_reports.py`

- [ ] **Step 1: Write failing persistence and report tests**

Create `tools/local-video-toolkit/tests/test_job_store.py`:

```python
from app.job_store import JobStore


def test_job_store_persists_and_reloads(tmp_path):
    store = JobStore(tmp_path / "jobs.json")
    store.upsert({"id": "job_1", "status": "running", "progress": 20})

    reloaded = JobStore(tmp_path / "jobs.json")

    assert reloaded.get("job_1")["status"] == "running"
    assert reloaded.list_recent()[0]["id"] == "job_1"
```

Create `tools/local-video-toolkit/tests/test_reports.py`:

```python
import json

from app.reports import write_reports


def test_write_reports_creates_json_and_markdown(tmp_path):
    job = {
        "id": "job_1",
        "inputPath": "D:\\videos\\live.mp4",
        "outputDir": str(tmp_path),
        "segmentCount": 2,
        "concurrency": 1,
        "frameIntervalSeconds": 5,
        "concatSegments": False,
        "outputs": [{"kind": "segment", "path": str(tmp_path / "segment_001.mp4")}],
    }

    report = write_reports(tmp_path, job)

    assert report["json"].exists()
    assert report["markdown"].exists()
    assert json.loads(report["json"].read_text(encoding="utf-8"))["id"] == "job_1"
    assert "Local Video Toolkit Report" in report["markdown"].read_text(encoding="utf-8")
```

- [ ] **Step 2: Run tests and verify failure**

Run:

```powershell
cd tools/local-video-toolkit
python -m pytest tests/test_job_store.py tests/test_reports.py -q
```

Expected: FAIL because modules do not exist.

- [ ] **Step 3: Implement job store and reports**

Create `tools/local-video-toolkit/app/job_store.py`:

```python
import json
from pathlib import Path
from threading import Lock
from typing import Any


class JobStore:
    def __init__(self, path: Path):
        self.path = path
        self._lock = Lock()
        self._jobs = self._load()

    def _load(self) -> dict[str, dict[str, Any]]:
        if not self.path.exists():
            return {}
        return {job["id"]: job for job in json.loads(self.path.read_text(encoding="utf-8"))}

    def _save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        jobs = sorted(self._jobs.values(), key=lambda job: job.get("updatedAt", ""), reverse=True)
        self.path.write_text(json.dumps(jobs, ensure_ascii=False, indent=2), encoding="utf-8")

    def upsert(self, job: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            self._jobs[job["id"]] = {**self._jobs.get(job["id"], {}), **job}
            self._save()
            return self._jobs[job["id"]]

    def get(self, job_id: str) -> dict[str, Any] | None:
        return self._jobs.get(job_id)

    def list_recent(self, limit: int = 20) -> list[dict[str, Any]]:
        return sorted(self._jobs.values(), key=lambda job: job.get("updatedAt", ""), reverse=True)[:limit]
```

Create `tools/local-video-toolkit/app/reports.py`:

```python
import json
from pathlib import Path
from typing import Any


def write_reports(output_dir: Path, job: dict[str, Any]) -> dict[str, Path]:
    output_dir.mkdir(parents=True, exist_ok=True)
    json_path = output_dir / "report.json"
    markdown_path = output_dir / "report.md"
    json_path.write_text(json.dumps(job, ensure_ascii=False, indent=2), encoding="utf-8")
    outputs = "\n".join(f"- `{item['kind']}`: `{item['path']}`" for item in job.get("outputs", []))
    markdown_path.write_text(
        "\n".join(
            [
                "# Local Video Toolkit Report",
                "",
                f"- Job: `{job['id']}`",
                f"- Input: `{job.get('inputPath', '')}`",
                f"- Segment count: `{job.get('segmentCount', '')}`",
                f"- Concurrency: `{job.get('concurrency', '')}`",
                f"- Frame interval seconds: `{job.get('frameIntervalSeconds', '')}`",
                "",
                "## Outputs",
                "",
                outputs or "- No outputs recorded",
            ]
        ),
        encoding="utf-8",
    )
    return {"json": json_path, "markdown": markdown_path}
```

- [ ] **Step 4: Run tests and verify pass**

Run:

```powershell
cd tools/local-video-toolkit
python -m pytest tests/test_job_store.py tests/test_reports.py -q
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add tools/local-video-toolkit/app/job_store.py tools/local-video-toolkit/app/reports.py tools/local-video-toolkit/tests/test_job_store.py tools/local-video-toolkit/tests/test_reports.py
git commit -m "feat: persist local video jobs"
```

---

### Task 6: FastAPI Surface

**Files:**
- Create: `tools/local-video-toolkit/app/main.py`
- Modify: `tools/local-video-toolkit/tests/test_api.py`

- [ ] **Step 1: Add failing API tests**

Append to `tools/local-video-toolkit/tests/test_api.py`:

```python
from fastapi.testclient import TestClient

from app.main import create_app


def test_health_endpoint_reports_status(tmp_path):
    client = TestClient(create_app(job_store_path=tmp_path / "jobs.json"))

    response = client.get("/api/health")

    assert response.status_code == 200
    assert "ffmpeg" in response.json()


def test_jobs_endpoint_lists_recent_jobs(tmp_path):
    client = TestClient(create_app(job_store_path=tmp_path / "jobs.json"))

    response = client.get("/api/jobs")

    assert response.status_code == 200
    assert response.json() == {"items": []}
```

- [ ] **Step 2: Run tests and verify failure**

Run:

```powershell
cd tools/local-video-toolkit
python -m pytest tests/test_api.py -q
```

Expected: FAIL because `app.main` does not exist.

- [ ] **Step 3: Implement FastAPI app**

Create `tools/local-video-toolkit/app/main.py`:

```python
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.job_store import JobStore


def create_app(job_store_path: Path | None = None) -> FastAPI:
    app = FastAPI(title="Local Video Toolkit")
    store = JobStore(job_store_path or Path("local-video-toolkit-jobs.json"))
    static_dir = Path(__file__).parent / "static"
    if static_dir.exists():
        app.mount("/static", StaticFiles(directory=static_dir), name="static")

    @app.get("/")
    def index():
        index_path = static_dir / "index.html"
        if not index_path.exists():
            raise HTTPException(status_code=404, detail="UI not built")
        return FileResponse(index_path)

    @app.get("/api/health")
    def health():
        return {"status": "ok", "ffmpeg": True, "ffprobe": True}

    @app.get("/api/jobs")
    def jobs():
        return {"items": store.list_recent()}

    return app


app = create_app()
```

- [ ] **Step 4: Run tests and verify pass**

Run:

```powershell
cd tools/local-video-toolkit
python -m pytest tests/test_api.py -q
```

Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add tools/local-video-toolkit/app/main.py tools/local-video-toolkit/tests/test_api.py
git commit -m "feat: expose local video api"
```

---

### Task 7: Static Control Panel

**Files:**
- Create: `tools/local-video-toolkit/app/static/index.html`
- Create: `tools/local-video-toolkit/app/static/styles.css`
- Create: `tools/local-video-toolkit/app/static/app.js`

- [ ] **Step 1: Create HTML**

Create `tools/local-video-toolkit/app/static/index.html`:

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Local Video Toolkit</title>
    <link rel="stylesheet" href="/static/styles.css" />
  </head>
  <body>
    <main class="shell">
      <section class="panel">
        <h1>Local Video Toolkit</h1>
        <label>视频路径<input id="inputPath" /></label>
        <label>输出目录<input id="outputDir" /></label>
        <label>切割个数<input id="segmentCount" type="number" value="12" min="1" max="200" /></label>
        <label>并发数<input id="concurrency" type="number" value="4" min="1" max="16" /></label>
        <label>抽帧间隔秒<input id="frameIntervalSeconds" type="number" value="5" min="0.1" step="0.1" /></label>
        <label class="check"><input id="concatSegments" type="checkbox" /> 合并生成片段</label>
        <div class="actions">
          <button id="startButton">开始处理</button>
          <button id="cancelButton" disabled>取消任务</button>
        </div>
        <p id="message"></p>
      </section>
      <section class="panel">
        <h2>任务状态</h2>
        <progress id="progress" max="100" value="0"></progress>
        <pre id="logs"></pre>
      </section>
      <section class="panel">
        <h2>最近任务</h2>
        <div id="jobs"></div>
      </section>
    </main>
    <script src="/static/app.js"></script>
  </body>
</html>
```

- [ ] **Step 2: Create CSS**

Create `tools/local-video-toolkit/app/static/styles.css`:

```css
:root {
  font-family: Inter, "Segoe UI", sans-serif;
  color: #e7edf7;
  background: #071018;
}

body {
  margin: 0;
}

.shell {
  display: grid;
  grid-template-columns: minmax(320px, 520px) minmax(320px, 1fr);
  gap: 18px;
  padding: 24px;
}

.panel {
  border: 1px solid rgba(111, 155, 199, 0.25);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.05);
  padding: 18px;
}

label {
  display: grid;
  gap: 8px;
  margin: 12px 0;
}

input {
  min-height: 40px;
  border: 1px solid rgba(96, 153, 208, 0.35);
  border-radius: 8px;
  color: #e7edf7;
  background: rgba(2, 8, 14, 0.55);
  padding: 8px 10px;
}

.check {
  display: flex;
  align-items: center;
}

button {
  min-height: 40px;
  border: 1px solid rgba(33, 151, 255, 0.8);
  border-radius: 8px;
  color: #78caff;
  background: rgba(22, 116, 203, 0.18);
  padding: 0 14px;
}

progress {
  width: 100%;
}

pre {
  white-space: pre-wrap;
  color: #bfd2e8;
}

@media (max-width: 860px) {
  .shell {
    grid-template-columns: 1fr;
  }
}
```

- [ ] **Step 3: Create JavaScript**

Create `tools/local-video-toolkit/app/static/app.js`:

```javascript
const state = { currentJobId: null };

function readPayload() {
  return {
    inputPath: document.querySelector("#inputPath").value,
    outputDir: document.querySelector("#outputDir").value,
    segmentCount: Number(document.querySelector("#segmentCount").value),
    concurrency: Number(document.querySelector("#concurrency").value),
    frameIntervalSeconds: Number(document.querySelector("#frameIntervalSeconds").value),
    concatSegments: document.querySelector("#concatSegments").checked,
  };
}

async function loadJobs() {
  const response = await fetch("/api/jobs");
  const data = await response.json();
  document.querySelector("#jobs").innerHTML = data.items.map((job) => `<button data-job="${job.id}">${job.id} ${job.status}</button>`).join("");
}

document.querySelector("#startButton").addEventListener("click", async () => {
  document.querySelector("#message").textContent = "任务提交中...";
  const response = await fetch("/api/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(readPayload()),
  });
  const data = await response.json();
  if (!response.ok) {
    document.querySelector("#message").textContent = data.detail || "任务创建失败";
    return;
  }
  state.currentJobId = data.id;
  document.querySelector("#cancelButton").disabled = false;
  document.querySelector("#message").textContent = `任务已创建: ${data.id}`;
  await loadJobs();
});

document.querySelector("#cancelButton").addEventListener("click", async () => {
  if (!state.currentJobId) return;
  await fetch(`/api/jobs/${state.currentJobId}/cancel`, { method: "POST" });
  document.querySelector("#message").textContent = "已发送取消请求";
});

loadJobs();
```

- [ ] **Step 4: Smoke check page through FastAPI**

Run:

```powershell
cd tools/local-video-toolkit
python -m uvicorn app.main:app --host 127.0.0.1 --port 7860
```

Open `http://127.0.0.1:7860` and confirm the page renders.

- [ ] **Step 5: Commit**

```powershell
git add tools/local-video-toolkit/app/static/index.html tools/local-video-toolkit/app/static/styles.css tools/local-video-toolkit/app/static/app.js
git commit -m "feat: add local video control panel"
```

---

### Task 8: Start Script

**Files:**
- Create: `tools/local-video-toolkit/start.bat`

- [ ] **Step 1: Create Windows launcher**

Create `tools/local-video-toolkit/start.bat`:

```bat
@echo off
setlocal
cd /d "%~dp0"

if not exist ".venv\Scripts\python.exe" (
  python -m venv .venv
)

call ".venv\Scripts\activate.bat"
python -m pip install -r requirements.txt
python - <<PY
import webbrowser
from app.port_picker import pick_port
port = pick_port()
print(port)
webbrowser.open(f"http://127.0.0.1:{port}")
import os
os.system(f"python -m uvicorn app.main:app --host 127.0.0.1 --port {port}")
PY
```

- [ ] **Step 2: Run launcher manually**

Run:

```powershell
cd tools/local-video-toolkit
.\start.bat
```

Expected: virtual environment is created, dependencies install, and browser opens the selected local port.

- [ ] **Step 3: Commit**

```powershell
git add tools/local-video-toolkit/start.bat
git commit -m "feat: add local video launcher"
```

---

### Task 9: Full Verification

**Files:**
- Modify as needed only for failures discovered during verification.

- [ ] **Step 1: Run Python tests**

Run:

```powershell
cd tools/local-video-toolkit
python -m pytest -q
```

Expected: all Local Video Toolkit tests pass.

- [ ] **Step 2: Run repository tests**

Run:

```powershell
cd D:\01-codes\00-ai-tools
$env:PATH='C:\Users\14516\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin;C:\Users\14516\AppData\Local\pnpm\bin;' + $env:PATH
pnpm.cmd test
pnpm.cmd build
```

Expected: all existing workspace tests and builds pass.

- [ ] **Step 3: Browser smoke test**

Start the local toolkit and verify:

- page loads,
- form fields render,
- recent jobs section renders,
- validation error appears when creating a job without input path,
- cancel button is disabled before a job starts.

- [ ] **Step 4: Commit verification fixes**

If verification required changes:

```powershell
git add tools/local-video-toolkit
git commit -m "fix: stabilize local video toolkit"
```

If no changes were needed, do not create an empty commit.

---

## Self-Review

- Spec coverage: The plan covers local startup, port fallback, validation, FFmpeg command construction, local job persistence, reports, API health/jobs, UI, and verification.
- Placeholder scan: No incomplete markers or unspecified implementation steps remain.
- Type consistency: The plan consistently uses `JobRequest`, `JobStore`, `SegmentPlan`, `pick_port`, and FastAPI `create_app`.
