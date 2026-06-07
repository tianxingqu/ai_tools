# Local Video Toolkit Stage Progress Test Cases

## Automated Tests

1. Executor records stage progress while running a job.
   - Arrange a fake command runner and fake duration probe.
   - Run a two-segment job with merge enabled.
   - Assert the completed job has `stage=completed`, `progress=100`, `completedUnits=totalUnits`, and output reports.

2. Executor initializes total units from planned work.
   - Two segments with merge enabled should produce five total units: split/frame for each segment plus one merge.
   - Two segments without merge should produce four total units.

3. UI renders progress fields safely.
   - A job card with progress metadata shows percentage, stage, and unit count.
   - Missing progress metadata falls back to zero progress and a readable placeholder.

## Manual Browser Checks

1. Start the local service and open the toolkit page.
2. Confirm each job card includes a progress bar.
3. Create a job with an invalid video path and confirm the error still displays.
4. With FFmpeg installed, run a small video job and confirm progress moves through stages before completion.
