# Local Tool Launch Prompt

Build the local tool launch flow for AI Tools Lab.

The platform must keep the tool library database-backed and operator-friendly. For local or hybrid tools, the public detail page should let the user start the configured local package from the platform and then open the configured local URL.

Scope:

- Add a backend launch endpoint for enabled `local` and `hybrid` tools.
- Launch only configured local-package commands from `distributionConfig.startCommand`.
- Restrict launch commands to repository-local paths under `tools/`.
- Return the expected local URL and a clear launch status.
- Add frontend API client support for the launch endpoint.
- Replace the current static local detail action with a real `Start local tool` button.
- Show loading, success, and failure states.
- Open the expected local URL after launch succeeds.
- Keep hosted execution behavior unchanged.
- Keep public tool collection/submission out of this slice.

Safety:

- Do not allow arbitrary command input from the browser.
- Do not execute shell fragments or user-provided command strings.
- Do not upload local files or run server-side video processing.
- Keep local package execution limited to the machine running the platform API.

