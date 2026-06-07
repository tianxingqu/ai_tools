# Local Video Toolkit Product Prompt

Build a local-first video processing toolkit that can be downloaded and run on a user's own Windows machine. The toolkit is part of AI Tools Lab's tool ecosystem, but the heavy video processing must happen locally rather than on the demonstration server.

The first tool package should help users turn long live-stream or screen-recording videos into smaller processing units. Users should start the toolkit locally, open a browser-based control panel, choose or enter a video path, configure split count, concurrency, frame extraction interval, and output directory, then run the job locally through FFmpeg.

The tool must feel like a practical engineering utility, not a toy demo. It should include visible task progress, clear output paths, logs, and a machine-readable report. The web page should be convenient for non-command-line operation, while the core processing should remain scriptable and portable.

Initial scope:

- Local startup through `start.bat`.
- Local browser control panel with port fallback starting from `7860`.
- Manual video path input.
- Optional Windows local file picker handled by the local app process.
- Split a long video into a configured number of segments.
- Extract frames from segments with configurable interval and concurrency.
- Optional concatenate step for selected/generated clips.
- Recent job list, job status polling, and job cancellation.
- Local JSON job registry so recent jobs survive local app restarts.
- FFmpeg child process cleanup on cancellation and shutdown.
- Disk-space and long-video warnings before processing.
- Job status, logs, output list, and report generation.
- No remote server processing for large videos.
- Server-side AI Tools Lab may later show this tool as a catalog/demo entry only.

Preferred stack:

- Python.
- FastAPI.
- Static HTML/CSS/JavaScript frontend served locally.
- FFmpeg/FFprobe installed locally and discovered at runtime.
- Standard library concurrency first, avoiding unnecessary heavy dependencies.

Product constraints:

- The first version targets Windows.
- The tool must run locally without requiring cloud credentials.
- The app should not upload source videos to any remote server.
- The first version should prioritize reliability, visible progress, and clear outputs over advanced editing intelligence.
- FFmpeg commands should be run with subprocess argument lists rather than shell-interpolated strings so Windows paths with spaces are safe.
