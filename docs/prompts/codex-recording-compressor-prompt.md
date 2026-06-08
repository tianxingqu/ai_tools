# Codex Recording Compressor Prompt

Build a local-first video processing feature for AI Tools Lab called Codex Recording Compressor.

The feature processes long development/Codex screen recordings on the user's own machine. It should reduce unhelpful waiting time while preserving human decisions, prompts, errors, tests, and important UI transitions. The first version must not depend on AI model calls or remote server processing.

Primary goals:

- Accept a local source recording and output directory.
- Analyze the video locally with FFmpeg and OpenCV.
- Detect low-value periods such as static screens, long waits, repeated frames, and long command execution periods.
- Preserve or lightly speed up high-value periods such as user typing, visible UI changes, failures, test results, and browser verification.
- Generate an editable timeline plan before final export.
- Export a compressed review video with FFmpeg.
- Write machine-readable and human-readable reports that map every generated segment back to the original video timeline.

First-version rules:

- OpenCV is required for frame difference and motion/change analysis.
- OCR is optional and disabled by default.
- PaddleOCR may be added later as an optional analyzer for error keywords, test results, titles, and terminal text.
- The feature must work without reading Codex internal logs.
- The feature must work as a local tool. The platform may launch and document it, but the server must not process uploaded videos.

Preset rules:

1. Quick shrink mode: no content recognition, only static-frame compression, motion-based speed changes, and optional global speed-up.
2. Codex workflow mode: preserve user-input-like visual changes and important transitions; accelerate static waiting, dependency installation, test running, and repeated log output.

Future modes:

- Highlight detection mode.
- Knowledge slicing mode.
- Event-triggered recording mode that records at higher fidelity only when keyboard, mouse, window, or terminal events are active.

The implementation must be production-minded rather than demo-only: clear boundaries, testable rule logic, deterministic outputs, resumable reports where practical, and no shell-interpolated FFmpeg commands.
