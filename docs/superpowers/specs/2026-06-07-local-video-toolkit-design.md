# Local Video Toolkit Design

## 1. Purpose

Local Video Toolkit is a downloadable local utility for processing long live-stream and screen-recording videos on the user's own machine. AI Tools Lab can present and document the tool, but video processing must run locally to avoid consuming server resources and to keep large media files on the user's computer.

The first version focuses on turning one long video into smaller, inspectable work units:

- split a source video into a configured number of segments,
- extract frames from those segments with controlled concurrency,
- optionally concatenate selected generated segments,
- produce visible job status, logs, output paths, and a report.

## 2. Product Shape

The user experience should be:

1. User downloads or opens the tool folder.
2. User double-clicks `start.bat`.
3. A local app starts and opens `http://127.0.0.1:7860`.
4. User configures a processing job in the browser.
5. The local backend runs FFmpeg/FFprobe on the user's computer.
6. The page shows progress and output files.
7. The tool writes a JSON report and a Markdown summary into the output directory.

This is not a remote SaaS execution feature. The browser panel is local UI for a local script runner.

## 3. First-Version Scope

### In Scope

- Windows-first local tool package.
- `start.bat` for local startup.
- FastAPI local service.
- Static local web UI.
- Manual source video path field.
- Local file picker endpoint if the runtime supports `tkinter`.
- Output directory field.
- Split mode: by segment count.
- Configurable segment count.
- Configurable worker concurrency.
- Configurable frame extraction interval in seconds.
- Optional concat step for generated segments.
- FFmpeg and FFprobe availability checks.
- Job creation endpoint.
- Job status endpoint.
- In-memory job registry for active/recent jobs.
- Structured logs per job.
- Output file list.
- JSON report.
- Markdown report.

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

- API layer: validates requests, starts jobs, exposes status.
- Processing layer: builds and runs FFmpeg/FFprobe commands.
- UI layer: presents the form, status, logs, and outputs.

The processing layer must be testable without running real FFmpeg by injecting a command runner in tests.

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

Opens a native file picker on the local machine and returns a selected file path. If the picker is unavailable, it returns a controlled error and the UI keeps manual path input available.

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
  "concatSegments": false
}
```

Validation:

- `inputPath` must exist and be a file.
- `outputDir` must be creatable.
- `segmentCount` must be between 1 and 200.
- `concurrency` must be between 1 and the local CPU count, capped at 16.
- `frameIntervalSeconds` must be greater than 0.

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

## 6. Processing Flow

1. Probe source video duration with FFprobe.
2. Compute segment duration from `duration / segmentCount`.
3. Create a job output directory:

```text
<outputDir>/<jobId>/
  segments/
  frames/
  merged/
  report.json
  report.md
```

4. Split source into numbered segment files:

```text
segments/segment_001.mp4
segments/segment_002.mp4
```

5. Extract frames from segments with a worker pool:

```text
frames/segment_001/frame_000001.jpg
frames/segment_002/frame_000001.jpg
```

6. If concat is enabled, write a concat list and generate:

```text
merged/merged.mp4
```

7. Write report files.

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
  - disabled state while current job is running.
- Status:
  - stage,
  - progress bar,
  - current log lines.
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
- FFmpeg command failure: mark job failed, show the failing command summary and stderr excerpt.
- File picker unavailable: keep manual path input usable.

## 10. Testing Requirements

Tests should cover the tool without requiring real video fixtures for most cases.

- Command construction for probe, split, frame extraction, and concat.
- Segment timing calculation.
- Job validation rules.
- Report JSON/Markdown generation.
- API health response with mocked FFmpeg availability.
- API job creation with mocked processor.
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

## 12. Open Decisions Locked For First Version

- Use a local lightweight service because direct browser-only FFmpeg execution is not practical.
- Use Python + FastAPI for the local runner.
- Use FFmpeg/FFprobe as external dependencies.
- Use manual path input as the reliable baseline.
- Use local file picker as a convenience enhancement.
- Do not upload videos to the remote platform.
