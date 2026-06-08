# Codex Recording Compressor Test Cases

## 1. Job Validation

### CRC-JOB-001 Rejects missing input video

- Given `inputPath` points to a file that does not exist.
- When the user creates an edit job.
- Then the API returns `400`.
- And no analysis or FFmpeg command is started.

### CRC-JOB-002 Rejects unsupported preset

- Given `preset` is not `quick_shrink` or `codex_workflow`.
- When the user creates an edit job.
- Then the API returns `400`.
- And the error lists allowed presets.

### CRC-JOB-003 Rejects invalid speed settings

- Given `staticSpeed` is less than `1`.
- Or `motionSpeed` is less than `1`.
- When the user creates an edit job.
- Then the API returns `400`.
- And the error explains the valid range.

### CRC-JOB-004 Rejects OCR when OCR dependencies are unavailable

- Given `enableOcr` is `true`.
- And OCR dependencies are not installed.
- When the user creates an edit job.
- Then the API returns a controlled validation error.
- And the user can retry with OCR disabled.

## 2. Visual Analysis

### CRC-ANALYZE-001 Classifies static frames

- Given a synthetic frame-feature sequence with near-zero differences.
- When the analyzer groups timeline blocks.
- Then it creates a static block.
- And the block includes start time, end time, and confidence.

### CRC-ANALYZE-002 Classifies major transitions

- Given a synthetic sequence with a large frame difference spike.
- When timeline blocks are generated.
- Then the spike is marked as a transition.
- And context windows can be preserved around it.

### CRC-ANALYZE-003 Classifies continuous log-like motion

- Given a sequence with steady full-screen vertical movement.
- When Codex workflow analysis runs.
- Then the block is classified as continuous motion.
- And it is eligible for speed-up.

### CRC-ANALYZE-004 Classifies localized input-like changes

- Given a sequence where only a small text-input-like region changes repeatedly.
- When Codex workflow analysis runs.
- Then the block is classified as localized input activity.
- And it is eligible for normal-speed preservation.

## 3. Rule Engine

### CRC-RULE-001 Quick shrink accelerates static periods

- Given a static block longer than the configured threshold.
- When quick shrink rules are applied.
- Then the resulting edit item uses `speed_up` or `collapse`.
- And the speed matches the configured static speed.

### CRC-RULE-002 Quick shrink preserves major transitions

- Given a major transition block.
- When quick shrink rules are applied.
- Then the resulting edit plan keeps a context window around the transition.

### CRC-RULE-003 Codex workflow preserves input activity

- Given a localized input activity block.
- When Codex workflow rules are applied.
- Then the resulting edit item uses `keep`.
- And the speed is `1.0` or another configured near-normal value.

### CRC-RULE-004 Codex workflow accelerates command-output motion

- Given a continuous log-like motion block.
- When Codex workflow rules are applied.
- Then the resulting edit item uses `speed_up`.
- And the speed is the configured motion speed.

### CRC-RULE-005 Avoids aggressive dropping by default

- Given a low-confidence block.
- When default rules are applied.
- Then the action is not `drop`.
- And the plan uses `keep`, `speed_up`, or `collapse`.

## 4. Edit Plan

### CRC-PLAN-001 Writes valid edit-plan JSON

- Given a completed analysis job.
- When the edit plan is written.
- Then `edit-plan.json` exists.
- And each item includes start, end, action, speed, reason, and confidence.

### CRC-PLAN-002 Rejects overlapping plan items

- Given two plan items with overlapping time ranges.
- When the plan is validated.
- Then validation fails.
- And export does not start.

### CRC-PLAN-003 Rejects invalid time ranges

- Given a plan item where `end` is less than or equal to `start`.
- When the plan is validated.
- Then validation fails.

### CRC-PLAN-004 Estimates output duration

- Given a mixed plan with keep and speed-up items.
- When output duration is estimated.
- Then the estimate accounts for item speeds.

## 5. Export

### CRC-EXPORT-001 Builds FFmpeg commands with argument lists

- Given a valid edit plan and Windows paths with spaces.
- When export commands are built.
- Then each command is represented as an argument list.
- And paths are not shell-interpolated strings.

### CRC-EXPORT-002 Exports mixed-speed segments

- Given an edit plan with keep and speed-up items.
- When export runs successfully.
- Then the output MP4 is written.
- And the report lists original and output time ranges.

### CRC-EXPORT-003 Preserves original timestamp mapping

- Given a completed export.
- When `report.json` is inspected.
- Then every output segment maps back to its original start and end time.

### CRC-EXPORT-004 Keeps edit plan after export failure

- Given analysis succeeds.
- And FFmpeg export fails.
- When the job finishes.
- Then job status is `failed`.
- And `edit-plan.json` remains available for inspection.

## 6. API And UI

### CRC-API-001 Creates edit job

- Given valid settings.
- When `POST /api/edit-jobs` is called.
- Then the API returns `202`.
- And the response includes a job id.

### CRC-API-002 Returns edit job progress

- Given an edit job is running.
- When `GET /api/edit-jobs/{jobId}` is called.
- Then the response includes status, stage, progress, logs, and output paths.

### CRC-API-003 Cancels edit job

- Given an edit job is analyzing or exporting.
- When `POST /api/edit-jobs/{jobId}/cancel` is called.
- Then the job is marked `cancelled`.
- And active FFmpeg child processes are terminated.

### CRC-UI-001 Shows preset selector

- Given the local page is opened.
- When the user selects the edit workflow.
- Then the page shows quick shrink and Codex workflow presets.

### CRC-UI-002 Shows generated timeline rows

- Given analysis has completed.
- When the user opens the job result.
- Then the UI shows original time range, action, speed, reason, and estimated output duration per row.

### CRC-UI-003 Starts export from generated plan

- Given a valid generated plan exists.
- When the user clicks export.
- Then the UI calls the export endpoint.
- And progress updates until success or failure.
