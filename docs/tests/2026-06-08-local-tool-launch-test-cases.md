# Local Tool Launch Test Cases

## API

1. Launch a local package tool
   - Create an enabled local tool with `distributionConfig.type = local-package`.
   - Set `startCommand` to a repository-local path under `tools/`.
   - Set `expectedLocalUrl`.
   - Call the service launch method.
   - Expect the launcher to receive the resolved command path.
   - Expect the response to include `status = starting` and the configured URL.

2. Reject hosted tools
   - Create a hosted tool with plugin config.
   - Call launch.
   - Expect a bad request error.

3. Reject unsafe start commands
   - Create a local tool whose `startCommand` points outside `tools/`.
   - Call launch.
   - Expect a bad request error.

4. Guard missing launch metadata
   - Create a local tool without `startCommand` or without `expectedLocalUrl`.
   - Call launch.
   - Expect a bad request error.

## Web

1. Start a local tool from the detail page
   - Mock categories and tools.
   - Mock `POST /tools/local-video-toolkit/launch`.
   - Click the tool card `启动`.
   - Click `启动本地工具`.
   - Expect the launch API request.
   - Expect `window.open` to receive the returned URL.

2. Show launch failure
   - Mock the launch API to return a 400 error message.
   - Click `启动本地工具`.
   - Expect the error message to be visible.

3. Keep manual open link available
   - Render the local tool detail.
   - Expect the configured local URL and `打开本地工具` link to remain visible.

