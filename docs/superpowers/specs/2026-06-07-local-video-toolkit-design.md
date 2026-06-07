# Local Video Toolkit Design

## 1. Purpose

Local Video Toolkit is a downloadable local utility for processing long live-stream and screen-recording videos on the user's own machine. AI Tools Lab can present and document the tool, but heavy video processing must run locally to avoid consuming server resources and to keep large media files on the user's computer.

The first version focuses on turning one long video into smaller, inspectable work units:

- split a source video into a configured number of segments,
- extract frames from those segments with controlled concurrency,
- optionally concatenate generated segments,
- produce visible job status, logs, output paths, and reports.

## 2. Product Shape

The user experience should be:

1. User downloads or opens the tool folder.
2. User double-clicks `start.bat`.
3. A local app starts and opens a local URL. It prefers `http://127.0.0.1:7860`, then falls back to `7861`, `7862`, and later ports if the preferred port is already occupied.
4. User configures a processing job in the browser.
5. The local backend runs FFmpeg/FFprobe on the user's computer.
6. The page shows progress, logs, and output files.
7. The tool writes a JSON report and a Markdown summary into the output directory.

This is not a remote SaaS execution feature. The browser panel is local UI for a local script runner.

## 3. First-Version Scope

### In Scope

- Windows-first local tool package.
- `start.bat` for local startup.
- FastAPI local service.
- Static local web UI.
- Manual source video path field.
- Windows local file picker endpoint using a PowerShell file dialog when available.
- Output directory field.
- Split mode: by segment count.
- Configurable segment count.
- Configurable worker concurrency.
- Configurable frame extraction interval in seconds.
- Optional concat step for generated segments.
- FFmpeg and FFprobe availability checks.
- Port detection and fallback.
- Job creation endpoint.
- Recent job list endpoint.
- Job status endpoint.
- Job cancellation endpoint.
- Local JSON job registry for active/recent jobs.
- Structured logs per job.
- Output file list.
- JSON report.
- Markdown report.
- Disk-space and long-video warnings before processing.
- Startup and shutdown handling for active FFmpeg child processes.

### Out of Scope for First Version

- Browser-only processing without a local service.
- Uploading large video files to the AI Tools Lab server.
- Cloud execution.
- Multi-user server deployment.
- Authentication.
- Distributed queues.
- AI model analysis.
- Automatic scene detection.
- Speech transcription.
- Timeline editor.
- Drag-and-drop visual editing.
- Cross-platform packaging beyond keeping code portable where practical.

## 4. Architecture

Create a separate local package inside the repository:

```text
tools/
  local-video-toolkit/
    start.bat
    requirements.txt
    README.md
    app/
      main.py
      schemas.py
      port_picker.py
      ffmpeg_probe.py
      ffmpeg_runner.py
      job_store.py
      reports.py
      static/
        index.html
        styles.css
        app.js
    tests/
      test_ffmpeg_runner.py
      test_reports.py
      test_api.py
```

The local app has three boundaries:

- API layer: validates requests, starts jobs, exposes status and cancellation.
- Processing layer: builds and runs FFmpeg/FFprobe commands.
- UI layer: presents the form, recent jobs, status, logs, and outputs.

The processing layer must be testable without running real FFmpeg by injecting a command runner in tests.

Runtime dependencies are intentionally small:

```text
fastapi>=0.115
uvicorn[standard]>=0.30
```

FFmpeg and FFprobe are external system dependencies, not Python packages.

## 5. Local API

### `GET /api/health`

Returns local app status and FFmpeg availability.

Response:

```json
{
  "status": "ok",
  "ffmpeg": true,
  "ffprobe": true
}
```

### `POST /api/files/pick`

Opens a native file picker on the local machine and returns a selected file path. On Windows, the first version should use a PowerShell `System.Windows.Forms.OpenFileDialog` call from the local process. If the picker is unavailable, it returns a controlled error and the UI keeps manual path input available.

### `GET /api/jobs`

Returns the most recent local jobs from the JSON job registry.

Response:

```json
{
  "items": [
    {
      "id": "job_20260607_081200",
      "status": "success",
      "stage": "completed",
      "progress": 100,
      "inputPath": "D:\\videos\\live.mp4",
      "outputDir": "D:\\video-output\\job_20260607_081200",
      "createdAt": "2026-06-07T08:12:00Z",
      "updatedAt": "2026-06-07T08:18:00Z"
    }
  ]
}
```

### `POST /api/jobs`

Creates a video processing job.

Request:

```json
{
  "inputPath": "D:\\videos\\live.mp4",
  "outputDir": "D:\\video-output",
  "segmentCount": 12,
  "concurrency": 4,
  "frameIntervalSeconds": 5,
  "concatSegments": false,
  "confirmLongVideo": false,
  "confirmDiskEstimate": false
}
```

Validation:

- `inputPath` must exist and be a file.
- `outputDir` must be creatable and writable.
- `segmentCount` must be between 1 and 200.
- `concurrency` must be between 1 and the local CPU count, capped at 16.
- `frameIntervalSeconds` must be greater than 0.
- The output drive must have enough available disk space for a conservative estimate of generated segments, frames, reports, and optional merged output.
- Videos longer than 12 hours are allowed only after the UI shows a warning and the request includes `confirmLongVideo: true`.

### `GET /api/jobs/{jobId}`

Returns current job status:

```json
{
  "id": "job_20260607_081200",
  "status": "running",
  "stage": "extracting_frames",
  "progress": 42,
  "logs": ["Split segment 1/12 complete"],
  "outputs": [
    {
      "kind": "segment",
      "path": "D:\\video-output\\job_20260607_081200\\segments\\segment_001.mp4"
    }
  ],
  "reportPath": null,
  "error": null
}
```

Statuses:

- `queued`
- `running`
- `success`
- `failed`
- `cancelled`

### `POST /api/jobs/{jobId}/cancel`

Cancels a running job. The service should mark the job as `cancelled`, stop queued work, and terminate active FFmpeg child processes associated with the job.

Response:

```json
{
  "id": "job_20260607_081200",
  "status": "cancelled"
}
```

## 6. Processing Flow

1. Probe source video duration with FFprobe.
2. If the source duration is longer than 12 hours, require explicit user confirmation before starting.
3. Estimate output size and compare it with available disk space for the output drive.
4. Compute segment duration from `duration / segmentCount`.
5. Create a job output directory:

```text
<outputDir>/<jobId>/
  segments/
  frames/
  merged/
  report.json
  report.md
```

6. Persist job status changes into the local JSON job registry:

```text
<outputDir>/local-video-toolkit-jobs.json
```

7. Split source into numbered segment files:

```text
segments/segment_001.mp4
segments/segment_002.mp4
```

8. Extract frames from segments with a worker pool:

```text
frames/segment_001/frame_000001.jpg
frames/segment_002/frame_000001.jpg
```

9. If concat is enabled, write a concat list and generate:

```text
merged/merged.mp4
```

10. Write report files.

## 7. FFmpeg Command Strategy

Probe duration:

```bash
ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 input.mp4
```

Split each segment:

```bash
ffmpeg -y -ss <start_seconds> -i input.mp4 -t <duration_seconds> -c copy segment_001.mp4
```

Extract frames:

```bash
ffmpeg -y -i segment_001.mp4 -vf fps=1/<frame_interval_seconds> frames/segment_001/frame_%06d.jpg
```

Concatenate generated segments:

```bash
ffmpeg -y -f concat -safe 0 -i concat.txt -c copy merged.mp4
```

If stream-copy splitting fails for a file, the first version should mark the job as failed with a clear error. Re-encoding fallback can be a later enhancement.

The runner must use argument lists with `subprocess.Popen` or `subprocess.run`, not shell-interpolated command strings. This keeps Windows paths with spaces, quotes, non-ASCII characters, and backslashes safe.

Frame extraction concurrency should use `concurrent.futures.ThreadPoolExecutor` to schedule FFmpeg child processes. FFmpeg performs the heavy work in separate native processes, so Python's GIL is not the bottleneck. The concurrency limit controls how many FFmpeg processes run at once.

The app must track active FFmpeg child processes per job. On job cancellation or process shutdown, it should terminate active children before exiting. On Windows, use `Popen.terminate()` first, wait briefly, then `Popen.kill()` if the process is still alive.

## 8. UI Design

The UI should be a practical control panel, not a marketing page.

Primary sections:

- Source:
  - video path input,
  - pick file button,
  - FFmpeg readiness indicator.
- Parameters:
  - output directory,
  - segment count,
  - concurrency,
  - frame interval,
  - concat toggle.
- Run:
  - start button,
  - cancel button for running jobs,
  - disabled state while current job is running.
- Status:
  - stage,
  - progress bar,
  - current log lines.
- Recent jobs:
  - recent job list from `GET /api/jobs`,
  - click a job to inspect status and outputs.
- Outputs:
  - segment count,
  - frame folders,
  - report path,
  - merged video path if enabled.

The page should be usable at desktop sizes first, with basic mobile wrapping.

## 9. Error Handling

Errors must be visible and actionable:

- Missing FFmpeg: show installation guidance and block job start.
- Missing input file: show validation error before starting.
- Invalid numeric settings: show field-specific errors.
- Output directory not writable: show validation error before starting.
- Insufficient disk space: show warning and block start unless the estimate is explicitly accepted when safe to continue.
- Very long source video: show duration warning and require explicit confirmation.
- FFmpeg command failure: mark job failed, show the failing command summary and stderr excerpt.
- File picker unavailable: keep manual path input usable.
- Cancellation: mark the job `cancelled`, stop queued work, and show which outputs were already produced.
- Shutdown: terminate active FFmpeg processes before the local service exits.

## 10. Testing Requirements

Tests should cover the tool without requiring real video fixtures for most cases.

- Command construction for probe, split, frame extraction, and concat.
- Segment timing calculation.
- Job validation rules.
- Report JSON/Markdown generation.
- API health response with mocked FFmpeg availability.
- API job creation with mocked processor.
- API job list response.
- API job cancellation with mocked active child processes.
- Local JSON job registry persistence and reload.
- Port fallback selection.
- Output directory writability and disk-space validation.
- Long video confirmation validation.
- Windows path argument-list handling.
- UI command-free interaction smoke test can be added after the static page exists.

A small optional integration test with a synthetic FFmpeg-generated video can be added later, but it should be skipped when FFmpeg is unavailable.

## 11. AI Tools Lab Integration

The existing AI Tools Lab web app should eventually add a catalog card for this toolkit:

- name: `Local Video Toolkit`,
- category: `视频工具`,
- description: local-first video splitting, frame extraction, and task decomposition,
- launch action: open a documentation page or generated local startup instructions,
- execution mode: `local`.

The platform server should not process uploaded videos in this first version.

The AI Tools Lab main platform should add an `executionMode` field to tool metadata:

- `http`: existing server-side HTTP execution proxy mode.
- `local`: catalog/documentation mode for downloadable local tools.

For `local` tools, the platform displays setup instructions, local startup commands, download or repository location, and expected local URL. It must not call `/tools/:slug/execute` for remote processing.

## 12. Distribution

The first version is distributed as a folder in the repository and can later be packaged as a ZIP release.

Development distribution:

```text
tools/local-video-toolkit/
```

User-facing package contents:

```text
local-video-toolkit/
  start.bat
  requirements.txt
  README.md
  app/
```

The README should explain:

- install Python,
- install FFmpeg and confirm `ffmpeg -version`,
- run `start.bat`,
- use the opened local page,
- where outputs and reports are written.

## 13. Open Decisions Locked For First Version

- Use a local lightweight service because direct browser-only FFmpeg execution is not practical.
- Use Python + FastAPI for the local runner.
- Use FFmpeg/FFprobe as external dependencies.
- Use manual path input as the reliable baseline.
- Use Windows PowerShell file picker as a convenience enhancement.
- Use port auto-fallback starting from `7860`.
- Persist job registry to local JSON so recent jobs survive service restarts.
- Include cancel and recent-job list endpoints in the first version.
- Use argument-list subprocess calls, not shell command strings.
- Do not upload videos to the remote platform.
