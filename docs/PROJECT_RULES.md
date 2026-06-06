# Project Rules

These rules come from the initial user requirements and apply throughout this project.

## Collaboration Rules

- Do not start writing application code until requirements are clarified and the user confirms the design direction.
- Before implementation, write:
  - product prompt,
  - design document,
  - test cases.
- Ask for confirmation before moving from design to implementation.
- Treat this as an engineering product, not a demo-only prototype.
- Keep architecture extensible so future tools, categories, users, publishing flows, and security features can be added without rewriting the platform.

## Technical Rules

- Use a frontend/backend separated architecture.
- Use React for the frontend.
- Use NestJS for the backend.
- Use SQLite in the first version.
- Compare Prisma and TypeORM before choosing the ORM for implementation.
- Use desktop-first responsive design with basic mobile support.
- Use a technology laboratory visual style.
- Reserve advanced security and async task capabilities even if they are not fully implemented in the first version.

## Product Rules

- First version is admin-operated.
- Public users can browse and use enabled public tools.
- Admin users can maintain tools, categories, ordering, recommendation state, enabled state, and plugin configuration.
- Public registration and public tool publishing are future capabilities, not first-version features.
- Tools should use a plugin-style configuration model for dynamic form rendering and execution.

## Tooling Note

- `codegraph` was requested for future code lookup.
- It is not currently available in the installed or installable plugin list in this environment.
- Use `rg` and normal repository search until `codegraph` becomes available.
