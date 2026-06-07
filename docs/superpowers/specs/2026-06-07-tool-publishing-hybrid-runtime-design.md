# Tool Publishing And Hybrid Runtime Design

## Goal

AI Tools Lab should publish tools that users can discover, demo, run, and optionally download for local execution. The platform must support hosted tools, local-only tools, and hybrid tools that provide a platform demo plus a local package for real workloads.

## Runtime Modes

- `hosted`: the platform backend can execute or proxy the tool.
- `local`: the platform displays setup, download, documentation, and local URL information. The platform does not execute the tool remotely.
- `hybrid`: the platform can show a hosted demo when configured and also provides local package instructions.

## Metadata

Tools should carry:

- `executionMode`: `hosted | local | hybrid`
- `pluginConfig`: required for hosted execution, optional for hybrid, not required for local-only tools
- `demoConfig`: optional hosted demo metadata and limitations
- `distributionConfig`: optional local package, repository, or download metadata

`Local Video Toolkit` should be published as the first `hybrid` tool. Its first platform version may have hosted demo disabled while still showing the local package path, start command, requirements, README, and expected local URL.

## UI Behavior

Catalog cards show a runtime badge:

- Hosted
- Local
- Hybrid

Tool details render by runtime:

- Hosted: existing tool runner form.
- Local: local setup panel only.
- Hybrid: demo section when available, plus local setup panel.

The local setup panel shows package path, start command, expected local URL, requirements, README path, and an open-local-url link.

## Execution Rules

- Hosted tools execute through the existing `/tools/:slug/execute` path.
- Local tools must not execute remotely.
- Hybrid tools execute remotely only when a hosted plugin config exists.
- Hybrid tools without hosted config return a clear "hosted demo unavailable" error.

## Deferred Local Video Toolkit Work

- Video input file picker using a Windows file dialog.
- Output folder picker using a Windows folder dialog.
- Clearer merge-video control in the local UI.
- Batch video directory processing.

## Non-goals

- Moving heavy video processing into the platform backend.
- Uploading user video files to the platform.
- Public user publishing workflow in this implementation slice.
