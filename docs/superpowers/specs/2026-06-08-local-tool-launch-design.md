# Local Tool Launch Design

## Purpose

AI Tools Lab should not only describe local tools. For database-configured local or hybrid tools, the platform should start the tool package and then open the configured local web UI. This makes the tool library feel like an operational launcher while keeping heavy work on the user's machine.

## User Experience

1. User opens the tool library.
2. User clicks `启动` on a local or hybrid tool card.
3. The tool detail page shows metadata, requirements, package path, start command, and local URL.
4. User clicks `启动本地工具`.
5. The frontend calls the platform API.
6. The API starts the configured local package command.
7. The UI shows startup feedback and opens the configured local URL in a new browser tab.
8. If launch fails, the UI shows a clear error and keeps the manual open link visible.

## Backend

Add `POST /tools/:slug/launch`.

Behavior:

- Look up the enabled tool by slug.
- Reject hosted-only tools.
- Require `distributionConfig.type === "local-package"`.
- Require `distributionConfig.startCommand` and `distributionConfig.expectedLocalUrl`.
- Resolve `startCommand` relative to the repository root.
- Allow only repository-local commands under `tools/`.
- Require the command file to exist.
- Start the process detached so the API does not block.
- Return `{ status: "starting", url, message }`.

The first version does not wait until the local URL responds. The frontend opens the configured URL after the launch response. If the local service needs a few seconds, the user can refresh the opened local page or click the link again. A later slice can add active readiness polling.

## Frontend

Add `launchTool(slug)` to the catalog API client.

Update `LocalToolDetail`:

- Add a primary `启动本地工具` button.
- Disable the button while launching.
- Show `正在启动本地工具...` during the request.
- On success, call `window.open(url, "_blank", "noopener,noreferrer")`.
- Show success text and retain `打开本地工具`.
- On failure, show the API error message.

## Testing

Backend tests:

- Launches an enabled local tool using a configured local-package start command.
- Rejects hosted tools.
- Rejects missing start command or URL.
- Rejects commands outside `tools/`.

Frontend tests:

- Local detail calls `POST /tools/:slug/launch` when the user clicks `启动本地工具`.
- UI shows launching and success states.
- Browser opens the returned URL.
- UI displays launch errors.

## Out Of Scope

- Public tool submission.
- User registration.
- Long-running readiness polling.
- Uploading or processing videos on the platform server.
- Arbitrary command execution.

