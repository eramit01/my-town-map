# My Town Map — Project Rules & Development Workflow

## Feature-by-Feature Development Workflow (Required Order)

Always build **one feature at a time** and complete all three layers in the following exact order before moving to the next feature:

1. **Feature Frontend UI** (`Frontend/`)
   - Build the user-facing UI, components, hooks, types, and API client inside `Frontend/src/features/<feature>/` and connect thin page routes in `Frontend/src/app/`.
2. **Feature Backend & Database** (`Backend/`)
   - Add MySQL schema/migrations in `Backend/database/migrations/` and implement routes, validation schemas, controllers, services, repositories, and types inside `Backend/src/features/<feature>/`.
   - Register the router in `Backend/src/routes/index.ts` and connect the Frontend UI to the live endpoints.
3. **Feature Admin Panel UI** (`AdminPanel/`)
   - Build the admin management UI for the same feature inside `AdminPanel/` and connect it to the backend APIs.

> **Rule:** Do not start the next feature until **all three parts** (Frontend UI + Backend + Admin Panel UI) of the current feature are built and verified working.

## Tech Stack & Architecture Standards

- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS.
- **Backend**: Node.js, Express, TypeScript, MySQL (`mysql2/promise` connection pool + SQL migrations).
- **AdminPanel**: Feature-based UI aligned with Frontend & Backend.
- **Folder Structure**: Strictly **feature-based** (`src/features/<feature>/...`) with cross-cutting utilities in `src/shared/`.
- **Best Coding Practices**:
  - Strict TypeScript (`noUncheckedIndexedAccess`, avoid `any`).
  - Validate all API inputs with Zod (`src/shared/middlewares/validate.ts`).
  - Always use parameterized MySQL queries (`?` placeholders) — never interpolate user input into SQL.
  - Use `AppError` and `sendSuccess` for consistent API responses and error handling.
  - Keep routes thin; keep business logic in services and SQL queries in repositories.
  - Run `typecheck`, `lint`, and `build` after completing each layer to ensure everything works cleanly.
