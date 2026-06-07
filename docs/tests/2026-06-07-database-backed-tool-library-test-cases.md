# Database Backed Tool Library Test Cases

## API

1. A new catalog database seeds the video category and Local Video Toolkit.
2. Public categories include the seeded video category with an icon.
3. Public tools include Local Video Toolkit with `executionMode=hybrid`.
4. Public Local Video Toolkit includes `distributionConfig` and no hosted execution secrets.

## Web

1. Sidebar shows `工具库` and does not show `工作台`.
2. The workspace switcher decoration is not rendered.
3. App fetches categories and tools from API before rendering cards.
4. Local Video Toolkit renders from API data.
5. Category filters are built from API categories and include icons.
6. Tool cards render configured icons and runtime badges.
7. When the API returns no tools, an empty state is shown.
8. Static demo-only tools are not shown unless returned by the API.

## Regression

1. Opening Local Video Toolkit still shows local setup details.
2. Hosted ToolRunner tests continue to pass for hosted tools.
3. Platform build and local video toolkit tests continue to pass.
