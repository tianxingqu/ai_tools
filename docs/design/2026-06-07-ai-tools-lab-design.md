# AI Tools Lab Design

## 1. Overview

AI Tools Lab is a full-stack web platform for discovering, operating, and running AI tools. The first version focuses on an admin-operated laboratory product: public users browse and use curated tools, while administrators maintain the catalog, categories, recommendation state, enabled state, and plugin configuration.

The platform is not a static navigation page. It is designed as an extensible tool workbench that can later support public registration, user-submitted tools, advanced security controls, asynchronous AI jobs, and richer operational analytics.

## 2. Confirmed Scope

### In Scope

- React frontend.
- NestJS backend.
- SQLite first-version database.
- Frontend/backend separated application structure.
- Admin login with seeded admin account.
- Public tool browsing and execution.
- Admin tool and category management.
- Plugin-style tool pages driven by configuration.
- HTTP API execution for configured tools.
- Async task interface reservation.
- Basic execution logs.
- Technology laboratory visual style.
- Desktop-first layout with basic mobile support.

### Out of Scope for First Version

- Public user registration.
- Public users publishing tools.
- Full review workflow for user-submitted tools.
- Production-grade API key vault.
- Rate limiting implementation.
- Queue-backed async execution.
- Payment, billing, or subscription features.

These items should be reserved in architecture and data modeling where practical.

## 3. Architecture

Use a standard separated full-stack structure:

```text
00-ai-tools/
  apps/
    web/        # React frontend
    api/        # NestJS backend
  docs/
    design/
    prompts/
    tests/
  packages/
    shared/     # shared types or schema helpers when needed
```

The frontend consumes backend APIs through a typed API client. The backend owns authentication, catalog data, plugin configuration validation, tool execution proxying, and execution logs.

## 4. Frontend Design

### Public Pages

- Featured home page:
  - technology laboratory visual style,
  - featured tools first,
  - search entry,
  - popular categories,
  - concise platform status indicators.
- All tools page:
  - category filter,
  - tag filter,
  - keyword search,
  - tool cards with icon, name, summary, category, featured state, and entry type.
- Tool detail page:
  - description,
  - scenarios,
  - version,
  - risk note,
  - launch action.
- Tool runner page:
  - dynamic form based on plugin config,
  - validation messages,
  - submit/run action,
  - result display,
  - reserved task status area for future async tools.

### Admin Pages

- Admin login page.
- Admin overview page:
  - tool count,
  - category count,
  - enabled tools,
  - featured tools,
  - recent execution count.
- Tool management:
  - create/edit tools,
  - maintain name, slug, description, icon, category, tags, execution mode, order, featured state, enabled state, version, review status reservation, publisher reservation, and plugin config.
- Category management:
  - create/edit categories,
  - maintain name, slug, description, icon, order, enabled state.
- Execution logs:
  - status,
  - duration,
  - error summary,
  - created time.
- System settings reservation:
  - registration switch,
  - security policies,
  - API key configuration,
  - async queue configuration.

### Frontend Modules

- `portal`: public catalog and discovery pages.
- `tool-runner`: plugin-driven execution UI.
- `admin`: admin pages and protected routes.
- `shared-ui`: reusable UI components.
- `api-client`: backend API access layer.

## 5. Backend Design

### Backend Modules

- `auth`: admin login, JWT, password verification, role guards.
- `users`: seeded admin account and future user model.
- `tools`: tool catalog, plugin config validation, public and admin APIs.
- `categories`: category catalog and ordering.
- `executions`: tool execution proxy and execution logs.
- `system`: settings reservation.

### API Shape

Public APIs:

- `GET /tools`
- `GET /tools/:slug`
- `POST /tools/:slug/execute`
- `GET /categories`

Admin APIs:

- `POST /auth/login`
- `GET /admin/tools`
- `POST /admin/tools`
- `PATCH /admin/tools/:id`
- `DELETE /admin/tools/:id`
- `GET /admin/categories`
- `POST /admin/categories`
- `PATCH /admin/categories/:id`
- `DELETE /admin/categories/:id`
- `GET /admin/executions`
- `GET /admin/settings`
- `PATCH /admin/settings`

## 6. Plugin Configuration

Each tool should have a plugin configuration that describes how the frontend renders the tool and how the backend executes it or presents local execution instructions.

Suggested configuration sections:

- `inputs`: form fields, labels, field types, defaults, validation rules.
- `execution`: execution type, HTTP method, URL, headers policy, request mapping, timeout. Used only when `executionMode` is `http`.
- `local`: local package metadata, startup command, documentation path, download or repository location, and expected local URL. Used only when `executionMode` is `local`.
- `result`: display type such as text, JSON, markdown, link, or task status.
- `async`: reserved task mode, polling endpoint, callback metadata.
- `security`: reserved policy references such as credential profile, rate limit profile, and audit level.

The backend must validate plugin config before saving it. Public clients should never be trusted to provide execution configuration during runtime.

Execution modes:

- `http`: the platform backend may proxy execution through `POST /tools/:slug/execute`.
- `local`: the platform must not process the job remotely. It displays package instructions, local startup commands, and expected local URL for a downloadable/local tool such as Local Video Toolkit.

## 7. Data Model

### User

- id
- email
- displayName
- role
- passwordHash
- status
- createdAt
- updatedAt

### Category

- id
- name
- slug
- description
- icon
- sortOrder
- enabled
- createdAt
- updatedAt

### Tool

- id
- name
- slug
- description
- icon
- categoryId
- tags
- executionMode (`http` or `local`)
- featured
- sortOrder
- enabled
- version
- reviewStatus
- publisherId
- pluginConfig
- createdAt
- updatedAt

### ExecutionLog

- id
- toolId
- actorId
- anonymousSessionId
- inputSummary
- status
- durationMs
- errorSummary
- createdAt

### SystemSetting

- id
- key
- value
- updatedAt

## 8. ORM Decision To Make Before Implementation

Two ORM options remain open:

### Prisma

Strengths:

- clear schema file,
- excellent migration workflow,
- easy SQLite-to-PostgreSQL path,
- strong generated types.

Risks:

- less idiomatic for class-based NestJS entity patterns,
- advanced query customization may need extra care.

### TypeORM

Strengths:

- traditional NestJS pairing,
- entity classes and decorators,
- familiar service/repository structure.

Risks:

- migration and schema management can be more error-prone,
- SQLite-to-PostgreSQL migration requires careful type review.

Initial recommendation: choose Prisma if the implementation prioritizes schema clarity, migrations, and future database migration. Choose TypeORM if the team strongly prefers class-based NestJS entity patterns.

## 9. Security

First version security:

- seeded admin account,
- password hashing,
- JWT login,
- admin role guard,
- protected admin APIs,
- disabled tools cannot execute,
- invalid plugin config cannot be saved.

Reserved security:

- API key vault,
- credential profiles per tool,
- request rate limiting,
- audit log,
- user registration controls,
- tool execution isolation,
- sensitive output masking.

## 10. Testing Strategy

Testing must be written before implementation code.

Backend tests:

- auth login success and failure,
- role guard protection,
- tool CRUD,
- category CRUD,
- plugin config validation,
- tool execution success,
- tool execution failure,
- disabled tool execution rejection.

Frontend tests:

- featured tool rendering,
- tool filters,
- dynamic form rendering,
- form validation,
- result display,
- admin login flow,
- admin create/edit tool form.

End-to-end tests:

- public user browses featured tools,
- public user opens a tool and runs it,
- admin logs in,
- admin creates a category,
- admin creates a tool,
- admin disables a tool and public execution is blocked.

Visual and responsive checks:

- desktop home page,
- desktop tool runner,
- desktop admin pages,
- basic mobile public browsing.

## 11. Delivery Gates

Before writing implementation code:

1. Requirements confirmed.
2. Product prompt written.
3. Design document written.
4. Test cases written.
5. User approval received.

Before claiming implementation complete:

1. Tests run.
2. Local app opened and visually checked.
3. Public and admin flows verified.
4. Any skipped verification is reported clearly.

## 12. Codegraph Status

The user requested loading a `codegraph` plugin for future code lookup. Current environment checks did not find an installed or installable `codegraph` plugin. Use `rg` and available repository search tools until `codegraph` becomes available.
