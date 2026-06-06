# ORM Decision

## Decision

Use Prisma for the first implementation.

## Reasons

- Prisma gives the project a clear schema file, which is helpful while the product data model is still evolving.
- Prisma migrations provide a straightforward path from first-version SQLite to later PostgreSQL.
- Generated types reduce drift between database fields, backend services, and shared DTOs.
- The admin-operated catalog model benefits from explicit schema review before migration changes are applied.

## Trade-Offs

- Prisma is less aligned with class-decorator entity patterns than TypeORM.
- Some advanced query patterns may require raw SQL or careful Prisma query composition.

The current project values schema clarity, maintainable migrations, and future database migration more than decorator-based entity ergonomics, so Prisma is the better fit.
