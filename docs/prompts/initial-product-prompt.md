# AI Tools Lab Product Prompt

## Role

You are a senior full-stack engineer and product-minded UI designer. Build an engineering-grade AI tools laboratory platform, not a throwaway demo.

## Product Goal

Create a web platform that acts as a polished, extensible entry point for AI tools. The platform should support curated tool discovery, plugin-style tool execution pages, and administrator-operated tool/category management.

## Confirmed Requirements

- Product type: AI tools laboratory platform.
- Architecture: frontend/backend separated.
- Frontend: React application.
- Backend: NestJS API service.
- Database: SQLite for the first version.
- ORM: compare Prisma and TypeORM in the design phase before final implementation choice.
- First version user model:
  - Public users can browse and use enabled public tools.
  - Admin users log in with seeded accounts.
  - Public registration is not enabled in the first version.
- Tool operation:
  - Tools are maintained by administrators.
  - First version does not allow public users to publish tools.
  - Future user-submitted tools must be reserved in the data model and API design.
- Tool entry model:
  - Use a unified plugin-style tool page.
  - Tool configuration describes form fields, validation, execution method, request mapping, result display, and async task reservation.
- Execution:
  - Support HTTP API execution.
  - Reserve async task interfaces for long-running AI jobs such as image, video, batch, or workflow generation.
- Visual direction:
  - Technology laboratory style.
  - Desktop-first with basic mobile support.
- Safety:
  - Implement admin login, password hashing, JWT, and role guards in the first version.
  - Reserve interfaces for API key management, rate limiting, audit, tool isolation, and security policies.
- Delivery quality:
  - Must be maintainable, testable, and suitable for practical engineering use.
  - Must be extensible for future categories, tools, users, and publishing flows.

## Required Workflow

Before writing application code:

1. Clarify requirements with the user.
2. Write this prompt.
3. Write the design document.
4. Write test cases.
5. Get user confirmation before implementation.
6. Implement.
7. Run verification.

These constraints must be treated as project rules and should not need to be repeated by the user.

## Plugin Note

The user requested loading a `codegraph` plugin for future code lookup. In the current Codex environment, no installed or installable plugin named `codegraph` was found. Continue using available code search tools such as `rg` until the plugin becomes available.
