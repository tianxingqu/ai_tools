# AI Tools Lab Test Cases

## 1. Backend Authentication

### AUTH-001 Admin login succeeds

- Given a seeded active admin account exists.
- When the client sends `POST /auth/login` with the correct email and password.
- Then the API returns `200`.
- And the response includes an access token.
- And the response includes the admin user's role.

### AUTH-002 Admin login rejects wrong password

- Given a seeded active admin account exists.
- When the client sends `POST /auth/login` with the correct email and an incorrect password.
- Then the API returns `401`.
- And no access token is returned.

### AUTH-003 Admin APIs reject anonymous requests

- Given no access token is provided.
- When the client sends `GET /admin/tools`.
- Then the API returns `401`.

### AUTH-004 Admin APIs reject non-admin roles

- Given a future non-admin user token is provided.
- When the client sends `GET /admin/tools`.
- Then the API returns `403`.

## 2. Backend Categories

### CAT-001 Public category list returns enabled categories

- Given enabled and disabled categories exist.
- When the client sends `GET /categories`.
- Then the API returns only enabled categories.
- And categories are ordered by `sortOrder` ascending.

### CAT-002 Admin creates category

- Given an admin access token is provided.
- When the client sends `POST /admin/categories` with name, slug, description, icon, sort order, and enabled state.
- Then the API returns `201`.
- And the category can be found in `GET /admin/categories`.

### CAT-003 Admin cannot create duplicate category slug

- Given a category with slug `writing` exists.
- When the admin creates another category with slug `writing`.
- Then the API returns `409`.

### CAT-004 Admin disables category

- Given an enabled category exists.
- When the admin sends `PATCH /admin/categories/:id` with `enabled: false`.
- Then the category remains visible in admin APIs.
- And the category is not returned by public `GET /categories`.

## 3. Backend Tools

### TOOL-001 Public tool list returns enabled tools

- Given enabled and disabled tools exist.
- When the client sends `GET /tools`.
- Then the API returns only enabled tools.
- And featured tools are sorted before non-featured tools when sort order is equal.

### TOOL-002 Public tool detail returns plugin metadata without secrets

- Given an enabled tool has a plugin configuration.
- When the client sends `GET /tools/:slug`.
- Then the API returns public tool information.
- And the response includes safe input and result display configuration.
- And the response does not include secret headers or private execution credentials.

### TOOL-003 Admin creates tool with valid plugin config

- Given an admin access token and an existing category.
- When the admin sends `POST /admin/tools` with valid tool metadata and plugin configuration.
- Then the API returns `201`.
- And the tool can be found in `GET /admin/tools`.

### TOOL-004 Admin cannot save invalid plugin config

- Given an admin access token.
- When the admin sends `POST /admin/tools` with an input field missing `name`.
- Then the API returns `400`.
- And the validation error explains the invalid field.

### TOOL-005 Disabled tool cannot execute

- Given a disabled tool exists.
- When the client sends `POST /tools/:slug/execute`.
- Then the API returns `404` or `403`.
- And no execution request is sent to the configured external endpoint.

## 4. Backend Tool Execution

### EXEC-001 Tool executes HTTP API successfully

- Given an enabled tool has an HTTP execution configuration.
- And the external endpoint returns a successful JSON response.
- When the client sends `POST /tools/:slug/execute` with valid input.
- Then the API maps the input into the configured request body.
- And the API returns the configured result payload.
- And an execution log is written with status `success`.

### EXEC-002 Tool execution records external failure

- Given an enabled tool has an HTTP execution configuration.
- And the external endpoint returns `500`.
- When the client sends `POST /tools/:slug/execute` with valid input.
- Then the API returns a controlled error response.
- And an execution log is written with status `failed`.
- And the log includes an error summary.

### EXEC-003 Tool execution rejects invalid user input

- Given an enabled tool requires a non-empty `topic` field.
- When the client sends `POST /tools/:slug/execute` with an empty `topic`.
- Then the API returns `400`.
- And no external request is sent.

## 5. Frontend Public Portal

### WEB-001 Featured home renders curated tools first

- Given the public tools API returns featured and non-featured tools.
- When the user opens the home page.
- Then featured tools are visible in the first tool section.
- And each card displays icon, name, description, category, and launch action.

### WEB-002 Tool filters update the list

- Given tools exist across multiple categories and tags.
- When the user selects a category filter.
- Then only matching tools are displayed.
- When the user enters a keyword.
- Then the list narrows to matching name or description.

### WEB-003 Tool runner renders dynamic fields

- Given a tool detail API returns text, textarea, select, and number input fields.
- When the user opens the tool runner page.
- Then the page renders the configured fields.
- And required fields show validation errors before execution.

### WEB-004 Tool runner displays result

- Given a tool execution API returns a text result.
- When the user submits valid input.
- Then the result panel displays the returned text.
- And the submit button returns to an idle state.

## 6. Frontend Admin

### ADMIN-001 Admin login stores session

- Given the login API returns a token.
- When the admin submits valid credentials.
- Then the app stores the token.
- And the admin is redirected to the admin overview page.

### ADMIN-002 Anonymous admin route redirects to login

- Given no token exists.
- When the user opens `/admin/tools`.
- Then the app redirects to `/admin/login`.

### ADMIN-003 Admin creates category

- Given the admin is logged in.
- When the admin fills the category form and submits it.
- Then the category appears in the category list.

### ADMIN-004 Admin creates plugin tool

- Given the admin is logged in and a category exists.
- When the admin fills the tool form including valid plugin configuration.
- Then the tool appears in the tool list.
- And the public portal can display the enabled tool.

## 7. End-to-End Acceptance

### E2E-001 Public browse and run flow

- Open the home page.
- Confirm featured tools are visible.
- Open an enabled tool.
- Fill the dynamic form.
- Run the tool.
- Confirm the result appears.

### E2E-002 Admin catalog operation flow

- Open admin login.
- Log in with seeded admin credentials.
- Create a category.
- Create an enabled featured tool in that category.
- Return to the public home page.
- Confirm the tool is visible.

### E2E-003 Disabled tool is hidden and blocked

- Log in as admin.
- Disable a tool.
- Confirm it disappears from public tool lists.
- Try to execute the tool endpoint directly.
- Confirm execution is rejected.

## 8. Visual And Responsive Checks

### VIS-001 Desktop public home

- At desktop width, featured tools, search, category entry, and platform indicators fit without overlap.

### VIS-002 Desktop admin pages

- At desktop width, admin tables, forms, and navigation fit without horizontal layout breaks.

### VIS-003 Mobile public browsing

- At mobile width, public home and tool list remain readable.
- Admin pages may be desktop-optimized but must not render as a broken blank page.
