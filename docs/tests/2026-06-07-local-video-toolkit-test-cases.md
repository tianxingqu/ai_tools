# Local Video Toolkit Test Cases

## 1. Startup And Health

### LVT-HEALTH-001 Health reports available dependencies

- Given FFmpeg and FFprobe are available on PATH.
- When the user opens `GET /api/health`.
- Then the API returns `200`.
- And the response includes `status: "ok"`.
- And `ffmpeg` is `true`.
- And `ffprobe` is `true`.

### LVT-HEALTH-002 Health reports missing dependencies

- Given FFmpeg is not available on PATH.
- When the user opens `GET /api/health`.
- Then the API returns `200`.
- And the response includes `ffmpeg: false`.
- And the UI shows that processing cannot start until FFmpeg is installed.

## 2. Job Validation

### LVT-JOB-001 Rejects missing source video

- Given `inputPath` points to a file that does not exist.
- When the UI or API creates a job.
- Then the API returns `400`.
- And the error explains that the input file does not exist.
- And no FFmpeg command is started.

### LVT-JOB-002 Rejects invalid segment count

- Given `segmentCount` is `0`.
- When the user creates a job.
- Then the API returns `400`.
- And the error explains that segment count must be at least `1`.

### LVT-JOB-003 Rejects invalid concurrency

- Given `concurrency` is greater than the allowed cap.
- When the user creates a job.
- Then the API returns `400`.
- And the error explains the allowed range.

### LVT-JOB-004 Accepts valid job settings

- Given a real input path exists.
- And the output directory can be created.
- And segment count, concurrency, and frame interval are valid.
- When the user creates a job.
- Then the API returns `202`.
- And the response includes a job id.
- And the job status is `queued` or `running`.

### LVT-JOB-005 Rejects unwritable output directory

- Given `outputDir` points to a location that cannot be written.
- When the user creates a job.
- Then the API returns `400`.
- And the error explains that the output directory is not writable.
- And no FFmpeg command is started.

### LVT-JOB-006 Rejects invalid frame interval

- Given `frameIntervalSeconds` is `0`.
- When the user creates a job.
- Then the API returns `400`.
- And the error explains that frame interval must be greater than `0`.

### LVT-JOB-007 Warns before very long video processing

- Given FFprobe reports a source video longer than 12 hours.
- And `confirmLongVideo` is not `true`.
- When the user creates a job.
- Then the API returns `400`.
- And the error explains that long videos require confirmation.

### LVT-JOB-008 Rejects insufficient disk space

- Given the output drive has less free space than the conservative output estimate.
- And `confirmDiskEstimate` is not accepted.
- When the user creates a job.
- Then the API returns `400`.
- And the error explains the disk-space estimate and available space.

## 3. FFmpeg Command Construction

### LVT-CMD-001 Builds duration probe command

- Given an input file path.
- When the processor probes video duration.
- Then it builds an FFprobe command with `-show_entries format=duration`.
- And the input path is passed as an argument, not interpolated into a shell string.

### LVT-CMD-002 Computes segment timing by count

- Given a video duration of `1200` seconds.
- And `segmentCount` is `12`.
- When segment timings are calculated.
- Then the processor creates `12` segment plans.
- And each segment duration is `100` seconds except final rounding adjustments.

### LVT-CMD-003 Builds split commands

- Given a segment plan with start `100` and duration `50`.
- When the split command is built.
- Then the command includes `-ss 100`.
- And the command includes `-t 50`.
- And output path is `segment_002.mp4` for the second segment.

### LVT-CMD-004 Builds frame extraction command

- Given a segment path and frame interval of `5`.
- When the extraction command is built.
- Then the command includes `-vf fps=1/5`.
- And the output pattern is `frame_%06d.jpg`.

### LVT-CMD-005 Builds concat command

- Given concat is enabled.
- And generated segments exist.
- When the concat step starts.
- Then the processor writes `concat.txt`.
- And FFmpeg is called with `-f concat -safe 0`.

### LVT-CMD-006 Uses argument lists for Windows paths

- Given an input path like `C:\Users\Me\My Videos\live stream.mp4`.
- When the split command is built.
- Then the command is represented as an argument list.
- And the path is one argument, not a shell-interpolated string.

## 4. Job Execution

### LVT-RUN-001 Runs split before frame extraction

- Given a valid job.
- When processing starts.
- Then the split stage runs first.
- And frame extraction starts only after split outputs are known.

### LVT-RUN-002 Extracts frames with configured concurrency

- Given `concurrency` is `4`.
- And there are `12` segments.
- When frame extraction starts.
- Then no more than `4` frame extraction tasks run at the same time.

### LVT-RUN-003 Marks job success and writes reports

- Given all FFmpeg commands succeed.
- When the job finishes.
- Then status is `success`.
- And `report.json` exists.
- And `report.md` exists.
- And outputs list includes segment and frame paths.

### LVT-RUN-004 Marks job failed on FFmpeg error

- Given a split command returns a non-zero exit code.
- When the job runs.
- Then status is `failed`.
- And the job error includes a stderr excerpt.
- And the UI shows the failed stage.

### LVT-RUN-005 Cancels a running job

- Given a job is running FFmpeg child processes.
- When the user calls `POST /api/jobs/{jobId}/cancel`.
- Then the job status becomes `cancelled`.
- And queued work stops.
- And active FFmpeg child processes are terminated.

### LVT-RUN-006 Restores recent jobs after restart

- Given a job has been written to the local JSON job registry.
- When the local service restarts.
- Then `GET /api/jobs` returns the restored job summary.

### LVT-RUN-007 Falls back when default port is occupied

- Given port `7860` is already in use.
- When `start.bat` starts the local service.
- Then the service selects the next available port.
- And the opened browser URL uses the selected port.

### LVT-RUN-008 Cleans up child processes on shutdown

- Given one or more FFmpeg child processes are active.
- When the local service receives a shutdown signal.
- Then it attempts graceful termination.
- And it force-kills any process that remains alive after the grace period.

## 5. Reports

### LVT-REPORT-001 JSON report contains job parameters

- Given a completed job.
- When `report.json` is written.
- Then it includes input path, output directory, segment count, concurrency, frame interval, concat setting, start time, end time, and outputs.

### LVT-REPORT-002 Markdown report is human-readable

- Given a completed job.
- When `report.md` is written.
- Then it includes a summary heading.
- And it lists generated segment paths.
- And it lists frame output folders.
- And it lists merged output when concat is enabled.

## 6. Local UI

### LVT-UI-001 Renders local processing form

- Given the local service is running.
- When the browser opens `http://127.0.0.1:7860`.
- Then the page shows source path, output directory, segment count, concurrency, frame interval, concat toggle, and start button.

### LVT-UI-002 Shows validation errors before job creation

- Given the input path is empty.
- When the user clicks start.
- Then the UI shows a field error.
- And it does not create a job.

### LVT-UI-003 Polls and displays job progress

- Given a job has been created.
- When the job status changes from `running` to `success`.
- Then the UI updates the progress indicator.
- And it displays the report path and output list.

### LVT-UI-004 Keeps manual path input available when picker fails

- Given the native file picker endpoint returns an error.
- When the user clicks pick file.
- Then the UI shows a non-blocking error.
- And the manual input remains editable.

### LVT-UI-005 Displays recent jobs

- Given `GET /api/jobs` returns recent job summaries.
- When the page loads.
- Then the UI displays the recent jobs list.
- And selecting a job loads its status and outputs.

### LVT-UI-006 Cancels a running job from the page

- Given a job is running.
- When the user clicks cancel.
- Then the UI calls `POST /api/jobs/{jobId}/cancel`.
- And the status panel displays `cancelled`.

### LVT-UI-007 Shows long-video and disk-space warnings

- Given the API reports a long-video warning or disk-space warning.
- When the user attempts to start the job.
- Then the UI shows the warning clearly.
- And the user must explicitly confirm before retrying with confirmation flags.
