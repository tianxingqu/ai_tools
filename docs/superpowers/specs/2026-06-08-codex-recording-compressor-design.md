# Codex Recording Compressor Design

## 1. Purpose

Codex Recording Compressor is a local-first video processing feature for long development and Codex workflow recordings. Its job is to shorten low-value waiting time while keeping the parts a human or AI reviewer needs to understand the work.

The first version is not a full AI editor. It creates a deterministic edit plan from visual analysis and exports a compressed review video. AI-based understanding, OCR, highlight detection, and knowledge slicing can build on this timeline later.

## 2. Product Position

This feature extends `tools/local-video-toolkit`.

AI Tools Lab remains the catalog, launch, and documentation platform. Heavy media processing stays on the user's local machine. The server must not receive large video uploads or run FFmpeg jobs for this feature.

## 3. First-Version Scope

### In Scope

- Add a rule-based compression workflow for existing local recordings.
- Support two preset modes:
  - quick shrink,
  - Codex workflow.
- Use FFmpeg/FFprobe for probing, segment extraction, speed changes, and final export.
- Use OpenCV for frame analysis.
- Detect:
  - static or near-static periods,
  - repeated frames,
  - large visual transitions,
  - continuous scrolling or log movement,
  - localized changes that look like typing or input activity.
- Generate an editable timeline plan before export.
- Export a compressed MP4.
- Write `timeline.json`, `edit-plan.json`, `report.json`, and `report.md`.
- Keep every output segment mapped to the original source timeline.
- Show progress in the local page by analysis/export stage.

### Out of Scope For First Version

- Required OCR.
- Required AI model calls.
- Codex internal event-log integration.
- Native screen recording.
- Keyboard/mouse event recording.
- Multi-track timeline editing.
- Cloud processing.
- Public user publishing changes in the platform.

## 4. Preset Rules

### Quick Shrink

Quick shrink does not attempt to understand content. It only reduces time based on visual redundancy.

Default behavior:

- Static periods longer than a threshold: speed up strongly or collapse to a short hold.
- Low-motion periods: speed up moderately.
- High-motion periods: keep closer to normal speed.
- Major scene changes: preserve a short context window around the change.

This mode is useful when the user wants a smaller video for later AI review, without paying the cost of OCR or semantic analysis.

### Codex Workflow

Codex workflow assumes the recording shows an AI coding session, terminal commands, browser verification, and user prompt entry.

Default behavior:

- User-input-like localized changes: keep at `1x` or `1.25x`.
- Long static waits: speed up `12x` to `20x`, or collapse to a configurable hold.
- Continuous logs or scrolling: speed up `4x` to `8x`.
- Major UI transitions: keep a context window before and after the transition.
- Possible failures or result screens: preserve more context, even without OCR, based on abrupt layout changes and terminal stop points.

This mode is optimized for "let AI or a human quickly understand what happened in the development session."

## 5. Architecture

The feature should add a new processing pipeline beside the existing split/frame/concat job flow.

Suggested modules:

```text
tools/local-video-toolkit/app/
  video_analyzer.py
  edit_rules.py
  edit_plan.py
  edit_exporter.py
  schemas.py
  executor.py
```

Responsibilities:

- `video_analyzer.py`: samples frames and computes visual features with OpenCV.
- `edit_rules.py`: converts visual features into timeline decisions for each preset.
- `edit_plan.py`: stores, validates, and serializes the generated edit plan.
- `edit_exporter.py`: converts the edit plan into FFmpeg commands and exports the final video.
- `executor.py`: coordinates the job lifecycle, progress updates, cancellation, and reports.

OpenCV must be isolated behind a small analyzer interface so tests can provide fake frame features without loading real videos.

## 6. Data Flow

1. User selects source video and output directory.
2. User selects preset mode and tuning parameters.
3. API creates a local job.
4. FFprobe reads source metadata.
5. FFmpeg or OpenCV sampling extracts frames at a configurable analysis interval.
6. OpenCV computes frame-difference and region-change metrics.
7. Rule engine groups metrics into timeline blocks.
8. Rule engine assigns each block:
   - action,
   - speed,
   - reason,
   - confidence,
   - original start/end time.
9. Local page displays the generated edit plan.
10. User exports the compressed video.
11. FFmpeg renders the selected plan.
12. Reports are written to the output directory.

## 7. Edit Plan Format

Example `edit-plan.json`:

```json
{
  "sourcePath": "D:\\videos\\codex-session.mp4",
  "preset": "codex_workflow",
  "createdAt": "2026-06-08T22:30:00+08:00",
  "items": [
    {
      "start": 12.4,
      "end": 48.9,
      "action": "keep",
      "speed": 1.0,
      "reason": "localized_input_activity",
      "confidence": 0.74
    },
    {
      "start": 49.0,
      "end": 210.0,
      "action": "speed_up",
      "speed": 8.0,
      "reason": "continuous_log_motion",
      "confidence": 0.68
    }
  ]
}
```

Allowed actions:

- `keep`
- `speed_up`
- `collapse`
- `drop`

The first version should avoid aggressive `drop` by default. `collapse` is safer because it keeps a short visual hint that time passed.

## 8. API Shape

Extend the local API, not the central platform API.

### `POST /api/edit-jobs`

Creates an analysis/export job.

Request:

```json
{
  "inputPath": "D:\\videos\\codex-session.mp4",
  "outputDir": "D:\\video-output",
  "preset": "codex_workflow",
  "analysisIntervalSeconds": 1,
  "staticSpeed": 16,
  "motionSpeed": 6,
  "preserveContextSeconds": 3,
  "enableOcr": false
}
```

### `GET /api/edit-jobs/{jobId}`

Returns status, progress, current stage, logs, generated plan path, and output paths.

### `POST /api/edit-jobs/{jobId}/export`

Exports or re-exports the current edit plan.

### `POST /api/edit-jobs/{jobId}/cancel`

Cancels analysis or export and stops active FFmpeg child processes.

## 9. UI Requirements

The local page should expose this as a separate workflow tab or mode:

- source video picker/manual path,
- output directory picker/manual path,
- preset selector,
- tuning controls,
- start analysis button,
- progress panel,
- generated timeline table,
- export button,
- report/output links.

Timeline rows should show:

- original time range,
- action,
- speed,
- reason,
- estimated output duration,
- optional include/exclude toggle for later manual adjustment.

## 10. Error Handling

- Missing OpenCV: show that edit compression is unavailable and explain how to install dependencies.
- Missing FFmpeg/FFprobe: block jobs.
- Unsupported source file: fail validation before processing.
- Analysis timeout or corrupt frame: mark the affected section as low-confidence and continue when possible.
- Export failure: keep the generated edit plan and show FFmpeg stderr excerpt.
- Cancellation: stop queued analysis/export work and terminate active FFmpeg processes.
- OCR requested but unavailable: fail fast with a clear message, or automatically disable OCR only if the user explicitly allows fallback.

## 11. Testing Requirements

Tests should avoid large video fixtures. Most rule logic should run on synthetic feature sequences.

Required coverage:

- Quick shrink rules classify static, low-motion, high-motion, and transition blocks.
- Codex workflow rules preserve localized input-like changes.
- Codex workflow rules accelerate continuous log-like motion.
- Edit plan validation rejects invalid times, speeds, and overlapping items.
- FFmpeg command builders use argument lists, not shell strings.
- Export planning handles mixed speed segments.
- API rejects missing input video.
- API rejects OCR-enabled jobs when OCR dependencies are unavailable.
- API exposes progress and generated plan paths.
- Cancellation terminates active child processes.

## 12. Future Enhancements

- Optional PaddleOCR analyzer for error keywords, test results, headings, and terminal commands.
- Whisper/faster-whisper transcription for spoken tutorials.
- Highlight detection mode for livestreams.
- Knowledge slicing mode for courses and tutorials.
- Event-triggered recorder that records high-fidelity video only during keyboard, mouse, window, or terminal activity.
- Codex event-log integration if a stable local event source becomes available.

## 13. Locked Decisions

- First implementation uses OpenCV-based visual analysis and does not require OCR.
- OCR remains optional and disabled by default.
- First implementation supports quick shrink and Codex workflow presets only.
- All processing runs locally.
- Every generated output must preserve a mapping back to original timestamps.
- The generated edit plan must be inspectable and reusable before export.
