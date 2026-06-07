# Admin Tool Publishing Prompt

Build a practical admin publishing workflow for AI Tools Lab.

The platform already has a public database-backed tool library. The next slice should make the admin UI capable of publishing real tool metadata into the API database instead of adding fake local-only rows in React state.

The admin area should support:

- Chinese and English UI text without garbled characters.
- Logging in through the existing `/auth/login` API and storing the returned access token in component state.
- Loading existing admin categories from `GET /admin/categories`.
- Loading existing admin tools from `GET /admin/tools`.
- Creating categories through `POST /admin/categories`.
- Creating tools through `POST /admin/tools`.
- Creating hosted, local, or hybrid tools by setting `executionMode`.
- For local and hybrid tools, configuring `distributionConfig` fields such as package path, README path, startup command, expected local URL, requirements, and supported platforms.
- For this slice, hosted plugin configuration can remain optional in the admin UI. Hosted execution metadata can be added later through a dedicated plugin editor.

The experience should be operational rather than decorative: after creating a public enabled tool, the public tool library should be able to fetch and render it from the database.

Keep the implementation narrowly scoped to admin publishing metadata. Do not implement public user registration, public user submissions, review queues, payments, file uploads, or remote execution of local tools in this slice.
