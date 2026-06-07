# Local Video Toolkit Stage Progress Design

## Goal

Show practical progress for local video jobs without parsing FFmpeg timestamps yet. Users should know which stage is running, how many segment units are complete, and whether the job is queued, running, completed, failed, or cancelled.

## Scope

- Backend stores progress metadata on each job:
  - `stage`: `queued`, `probing`, `splitting_frames`, `merging`, `reporting`, `completed`, `failed`, `cancelled`
  - `progress`: integer percentage from 0 to 100
  - `completedUnits` and `totalUnits`
  - `message`: short user-facing status text
- Executor updates progress after probing, after each segment split/frame extraction pair, during merge, and while writing reports.
- Static UI renders a progress bar, stage label, unit count, and message for each job.
- Existing job polling keeps the UI fresh.

## Out Of Scope

- Parsing FFmpeg `time=` output for second-level progress.
- Per-process ETA estimates.
- WebSocket/SSE streaming.

## Data Flow

1. Job is created with `stage=queued`, `progress=0`, and empty unit counters.
2. Executor changes stage to `probing` while reading duration.
3. Executor changes stage to `splitting_frames` after segment plans are created.
4. Each completed segment unit updates `completedUnits` and `progress`.
5. Optional merge changes stage to `merging`.
6. Report writing changes stage to `reporting`.
7. Terminal states set `progress=100` for completed and preserve the latest error message for failed.

## UI Behavior

Each job card shows:

- Status badge.
- Progress bar with percentage.
- Stage text and `completedUnits / totalUnits`.
- Existing input/output metadata and cancel button.

Cancelled and failed jobs keep their last readable message.
