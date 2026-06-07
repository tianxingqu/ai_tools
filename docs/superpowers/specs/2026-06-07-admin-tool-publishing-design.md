# Admin Tool Publishing Design

## Goal

Make the admin area a real tool publishing surface. Admin users should be able to log in, read existing database-backed catalog data, create categories, and publish tool metadata that appears in the public tool library.

This closes the current platform loop:

1. Admin configures a category or tool.
2. API validates and stores it in SQLite.
3. Public tool library reads `/categories` and `/tools`.
4. Users can discover and open the configured tool.

## Scope

- Replace the current `AdminPanel` local state demo with API-backed behavior.
- Fix garbled Chinese admin copy.
- Use `/auth/login` for admin login.
- Load categories from `GET /admin/categories`.
- Load tools from `GET /admin/tools`.
- Create categories with `POST /admin/categories`.
- Create tools with `POST /admin/tools`.
- Support `hosted`, `local`, and `hybrid` tool modes in the form.
- For `local` and `hybrid`, expose distribution metadata fields:
  - distribution type,
  - package path,
  - README path,
  - start command,
  - expected local URL,
  - requirements,
  - supported platforms.
- Keep created tools enabled by default, approved by default, and featured optional.

## Out Of Scope

- Public user registration or public user tool submission.
- Review queues and approval workflows.
- Editing existing tools.
- Deleting tools.
- Drag-and-drop ordering.
- Hosted plugin configuration builder.
- File upload, package upload, or server-side artifact hosting.
- Securing admin endpoints with a production-grade guard. The UI should send the token, but deeper API authorization can be a later security slice.

## UI Behavior

The admin screen has two states:

- Login state:
  - email,
  - password,
  - sign-in button,
  - error message for invalid credentials.
- Authenticated state:
  - catalog summary,
  - category creation card,
  - tool publishing card,
  - existing category list,
  - existing tool list.

The category form includes:

- name,
- slug,
- description,
- icon key,
- sort order,
- enabled toggle.

The tool form includes:

- name,
- slug,
- description,
- icon key,
- category selector,
- tags,
- featured toggle,
- enabled toggle,
- sort order,
- version,
- execution mode.

When execution mode is `local` or `hybrid`, the form shows local distribution fields. When execution mode is `hosted`, those fields are hidden or optional.

The admin tool list shows at least:

- name,
- slug,
- execution mode,
- enabled state,
- category name when available.

## Data Flow

1. Admin submits login credentials.
2. Frontend posts to `/auth/login`.
3. On success, frontend stores the returned token and user in component state.
4. Frontend fetches `/admin/categories` and `/admin/tools`.
5. Creating a category posts a `CategoryInput` payload.
6. Creating a tool posts a `ToolInput` payload.
7. After a successful create, the frontend refreshes the relevant list and resets the form.
8. The public library can fetch the same tool from `/tools` if it is enabled.

## Validation And Errors

Frontend validation should keep the first slice practical:

- Required fields:
  - category name,
  - category slug,
  - tool name,
  - tool slug,
  - tool description,
  - tool category,
  - tool icon,
  - tool version.
- Tags, requirements, and supported platforms are comma-separated inputs that are trimmed and converted into arrays.
- Local distribution fields are optional except `type`; incomplete local metadata is allowed so admins can draft operational details over time.
- API errors should show a readable message in the admin panel and keep form input intact.

## API Behavior

The current API already exposes the required routes. This slice should rely on those routes and keep payload shape compatible with existing services.

For hosted tools, the API still requires `pluginConfig`. Because this slice does not build a plugin editor, the admin UI should default new tools to `local` or `hybrid` and explain that hosted execution setup is deferred. If `hosted` is selected without plugin config, the API error should be displayed.

## Testing

Tests should cover:

- Login posts to `/auth/login`.
- After login, categories and tools are fetched from admin endpoints.
- Category creation posts to the API and updates the list.
- Local/hybrid tool creation posts distribution metadata.
- Public App flow can display a newly created enabled tool when `/tools` returns it.
- Chinese admin copy renders without garbled text.
- API validation still rejects invalid runtime payloads through existing service tests.

## Implementation Notes

- Add a small admin API client module in the web app.
- Keep `AdminPanel` self-contained for this slice.
- Do not modify local video toolkit files in this slice.
- Do not commit generated runtime data under `data/`.
