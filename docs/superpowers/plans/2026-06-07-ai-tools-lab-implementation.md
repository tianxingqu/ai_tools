# AI Tools Lab Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first engineering-grade AI Tools Lab release with a separated React frontend, NestJS backend, SQLite persistence, admin-operated catalog management, and plugin-style tool execution.

**Architecture:** The repository contains two applications under `apps/web` and `apps/api`, plus shared project documentation. The backend owns authentication, catalog persistence, plugin config validation, tool execution proxying, and logs. The frontend owns the public portal, dynamic tool runner, and protected admin UI.

**Tech Stack:** React, Vite, TypeScript, NestJS, SQLite, ORM selected before backend implementation, Vitest, React Testing Library, Nest testing utilities, Playwright.

---

## File Structure

- Create `package.json`: root workspace scripts.
- Create `pnpm-workspace.yaml`: workspace package registration.
- Create `apps/api`: NestJS backend.
- Create `apps/web`: React Vite frontend.
- Create `packages/shared`: shared TypeScript schemas and DTO types.
- Create `docs/tests/2026-06-07-ai-tools-lab-test-cases.md`: product-level test cases.
- Create `apps/api/test`: backend unit and API tests.
- Create `apps/web/src`: frontend routes, components, API client, and tests.

## Task 1: Repository Workspace Scaffold

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `packages/shared/package.json`
- Create: `packages/shared/src/index.ts`
- Create: `apps/api/package.json`
- Create: `apps/web/package.json`

- [ ] **Step 1: Write workspace verification test**

Create `scripts/verify-workspace.mjs`:

```javascript
import { existsSync, readFileSync } from 'node:fs';

const required = [
  'package.json',
  'pnpm-workspace.yaml',
  'apps/api/package.json',
  'apps/web/package.json',
  'packages/shared/package.json',
];

for (const file of required) {
  if (!existsSync(file)) {
    throw new Error(`Missing ${file}`);
  }
}

const rootPackage = JSON.parse(readFileSync('package.json', 'utf8'));
if (!rootPackage.scripts?.test) {
  throw new Error('Root package.json must define a test script');
}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node scripts/verify-workspace.mjs`

Expected: FAIL with `Missing package.json` or missing workspace package files.

- [ ] **Step 3: Add workspace package files**

Create the root and workspace package files with scripts for `test`, `test:api`, `test:web`, `dev:api`, and `dev:web`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node scripts/verify-workspace.mjs`

Expected: PASS with no output.

- [ ] **Step 5: Commit**

Run:

```bash
git add package.json pnpm-workspace.yaml packages apps scripts
git commit -m "chore: scaffold workspace"
```

## Task 2: Shared Plugin Schema

**Files:**
- Create: `packages/shared/src/plugin-config.ts`
- Create: `packages/shared/src/plugin-config.test.ts`
- Modify: `packages/shared/src/index.ts`

- [ ] **Step 1: Write failing plugin schema tests**

Create tests that assert a valid plugin config passes, a field without `name` fails, and public config removes execution secrets.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm --filter @ai-tools/shared test`

Expected: FAIL because `parsePluginConfig` and `toPublicPluginConfig` are not implemented.

- [ ] **Step 3: Implement plugin schema**

Implement TypeScript types and validation functions for inputs, execution config, result config, async reservation, and public config sanitization.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm --filter @ai-tools/shared test`

Expected: PASS.

- [ ] **Step 5: Commit**

Run:

```bash
git add packages/shared
git commit -m "feat: add shared plugin config schema"
```

## Task 3: Backend ORM Decision And Base API

**Files:**
- Create: `docs/design/orm-decision.md`
- Create: `apps/api/src/main.ts`
- Create: `apps/api/src/app.module.ts`
- Create: `apps/api/src/health/health.controller.ts`
- Create: `apps/api/src/health/health.controller.spec.ts`

- [ ] **Step 1: Write ORM decision**

Record the final ORM choice with reasons. If no new user preference appears, select Prisma for SQLite-to-PostgreSQL migration clarity and generated types.

- [ ] **Step 2: Write failing health controller test**

Assert `GET /health` returns `{ status: 'ok' }`.

- [ ] **Step 3: Run test to verify it fails**

Run: `pnpm --filter @ai-tools/api test health.controller`

Expected: FAIL because the health controller does not exist.

- [ ] **Step 4: Implement base API health route**

Add NestJS app module and health controller.

- [ ] **Step 5: Run test to verify it passes**

Run: `pnpm --filter @ai-tools/api test health.controller`

Expected: PASS.

- [ ] **Step 6: Commit**

Run:

```bash
git add apps/api docs/design/orm-decision.md
git commit -m "feat: add backend base api"
```

## Task 4: Backend Auth

**Files:**
- Create: `apps/api/src/auth/auth.module.ts`
- Create: `apps/api/src/auth/auth.service.ts`
- Create: `apps/api/src/auth/auth.controller.ts`
- Create: `apps/api/src/auth/admin.guard.ts`
- Create: `apps/api/src/auth/auth.service.spec.ts`
- Create: `apps/api/src/users/users.module.ts`
- Create: `apps/api/src/users/users.service.ts`

- [ ] **Step 1: Write failing auth tests**

Assert correct seeded admin credentials return a JWT payload, wrong password is rejected, anonymous admin requests are rejected, and non-admin role is rejected.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm --filter @ai-tools/api test auth`

Expected: FAIL because auth services and guards do not exist.

- [ ] **Step 3: Implement minimal auth**

Add seeded admin lookup, password hashing verification, JWT signing, and admin guard.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm --filter @ai-tools/api test auth`

Expected: PASS.

- [ ] **Step 5: Commit**

Run:

```bash
git add apps/api/src/auth apps/api/src/users
git commit -m "feat: add admin authentication"
```

## Task 5: Backend Categories And Tools

**Files:**
- Create: `apps/api/src/categories/*`
- Create: `apps/api/src/tools/*`
- Create: `apps/api/src/database/*`
- Create: `apps/api/prisma/*` if Prisma is selected.

- [ ] **Step 1: Write failing category and tool tests**

Assert public category list returns enabled categories sorted by `sortOrder`, duplicate slugs fail, public tools only return enabled tools, invalid plugin config cannot be saved, and disabled tools are hidden.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm --filter @ai-tools/api test categories tools`

Expected: FAIL because modules do not exist.

- [ ] **Step 3: Implement persistence and services**

Add database schema, migrations or sync configuration, DTO validation, category service, tool service, public controllers, and admin controllers.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm --filter @ai-tools/api test categories tools`

Expected: PASS.

- [ ] **Step 5: Commit**

Run:

```bash
git add apps/api packages/shared
git commit -m "feat: add catalog management api"
```

## Task 6: Backend Tool Execution And Logs

**Files:**
- Create: `apps/api/src/executions/*`
- Modify: `apps/api/src/tools/*`

- [ ] **Step 1: Write failing execution tests**

Assert valid input maps to HTTP request body, successful external response returns configured result, failed external response records failed log, invalid input rejects before external call, and disabled tool execution is blocked.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm --filter @ai-tools/api test executions`

Expected: FAIL because execution service does not exist.

- [ ] **Step 3: Implement execution service**

Add input validation, request mapping, HTTP execution, timeout handling, result mapping, and execution log writes.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm --filter @ai-tools/api test executions`

Expected: PASS.

- [ ] **Step 5: Commit**

Run:

```bash
git add apps/api/src/executions apps/api/src/tools
git commit -m "feat: add tool execution api"
```

## Task 7: Frontend Base App And Public Portal

**Files:**
- Create: `apps/web/src/main.tsx`
- Create: `apps/web/src/App.tsx`
- Create: `apps/web/src/api/*`
- Create: `apps/web/src/features/portal/*`
- Create: `apps/web/src/styles.css`

- [ ] **Step 1: Write failing frontend tests**

Assert featured tools render first, filters update the tool list, and tool cards include icon, name, description, category, and launch action.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm --filter @ai-tools/web test portal`

Expected: FAIL because portal components do not exist.

- [ ] **Step 3: Implement public portal**

Add React routes, API client, featured home, all tools page, filters, responsive layout, and technology laboratory styling.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm --filter @ai-tools/web test portal`

Expected: PASS.

- [ ] **Step 5: Commit**

Run:

```bash
git add apps/web
git commit -m "feat: add public tool portal"
```

## Task 8: Frontend Tool Runner

**Files:**
- Create: `apps/web/src/features/tool-runner/*`
- Modify: `apps/web/src/App.tsx`

- [ ] **Step 1: Write failing runner tests**

Assert dynamic fields render from plugin config, required validation blocks submission, successful execution displays result, and loading state clears after execution.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm --filter @ai-tools/web test tool-runner`

Expected: FAIL because tool runner components do not exist.

- [ ] **Step 3: Implement runner**

Add dynamic form renderer, validation, execution submission, result panel, and reserved async task status area.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm --filter @ai-tools/web test tool-runner`

Expected: PASS.

- [ ] **Step 5: Commit**

Run:

```bash
git add apps/web/src/features/tool-runner apps/web/src/App.tsx
git commit -m "feat: add plugin tool runner"
```

## Task 9: Frontend Admin

**Files:**
- Create: `apps/web/src/features/admin/*`
- Modify: `apps/web/src/App.tsx`
- Modify: `apps/web/src/api/*`

- [ ] **Step 1: Write failing admin tests**

Assert anonymous admin route redirects to login, login stores token, category form creates category, and tool form saves valid plugin config.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm --filter @ai-tools/web test admin`

Expected: FAIL because admin components do not exist.

- [ ] **Step 3: Implement admin UI**

Add login page, protected route wrapper, overview, category management, tool management, plugin config editor, and execution log list.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm --filter @ai-tools/web test admin`

Expected: PASS.

- [ ] **Step 5: Commit**

Run:

```bash
git add apps/web/src/features/admin apps/web/src/api apps/web/src/App.tsx
git commit -m "feat: add admin catalog UI"
```

## Task 10: End-To-End Verification

**Files:**
- Create: `apps/web/e2e/*`
- Modify: root `package.json`

- [ ] **Step 1: Write failing E2E tests**

Assert public browse-and-run flow, admin catalog operation flow, and disabled tool hidden-and-blocked flow.

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm e2e`

Expected: FAIL until both local apps and seed data are wired.

- [ ] **Step 3: Wire local app startup and seed data**

Add scripts for starting API and web together, seed admin and sample tools, and configure Playwright.

- [ ] **Step 4: Run full verification**

Run:

```bash
pnpm test
pnpm e2e
pnpm build
```

Expected: PASS.

- [ ] **Step 5: Commit**

Run:

```bash
git add .
git commit -m "test: add end-to-end verification"
```

## Self-Review

- Spec coverage: the plan covers separated frontend/backend apps, admin auth, catalog management, plugin config, HTTP execution, async reservation, SQLite persistence, public portal, admin UI, and tests.
- Completion-marker scan: no unresolved marker language is used as a requirement.
- Type consistency: shared plugin config is introduced before backend and frontend consumers.
