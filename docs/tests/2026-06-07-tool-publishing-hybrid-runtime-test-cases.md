# Tool Publishing And Hybrid Runtime Test Cases

## Shared Types

1. Accept a hosted tool config with HTTP plugin execution.
2. Accept a local tool config with distribution metadata and no plugin config.
3. Accept a hybrid tool config with distribution metadata and optional demo metadata.
4. Reject an invalid execution mode.
5. Public metadata must not expose private HTTP execution details.

## API

1. Public tool list includes `executionMode`, `demoConfig`, and `distributionConfig`.
2. Admin can create local and hybrid tools without HTTP execution config.
3. Hosted tools still execute through `/tools/:slug/execute`.
4. Local-only tools return a clear non-executable error from `/tools/:slug/execute`.
5. Hybrid tools without hosted config return a hosted-demo-unavailable error.
6. Existing hosted HTTP tests continue to pass.

## Web

1. Catalog cards display runtime badges.
2. Local Video Toolkit appears in the video category.
3. Opening Local Video Toolkit shows local setup instructions.
4. Start command, requirements, README path, and expected local URL are visible.
5. Hybrid tools without hosted demo do not render the normal remote execution form.

## Local Video Toolkit Deferred Work

1. The video input field supports Windows file picker.
2. The output field supports Windows folder picker.
3. The merge-video option remains visible and clear.
4. Batch video directory selection is available in a later slice.
