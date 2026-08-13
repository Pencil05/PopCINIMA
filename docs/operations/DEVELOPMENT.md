# Development Operations

Use Node.js 22.13 or newer and install exactly from `package-lock.json` with `npm ci`. Copy `.env.example` to `.env.local`; use only development secrets. Run `npm run dev` for the local Worker-compatible runtime.

After changing `db/schema.ts`, run `npm run db:generate`, inspect the generated SQL, then run `npm run db:check`. Never edit an already-applied production migration. Create a new forward migration instead.

Before completing a phase, run formatting, lint, typecheck, tests, and the production build. Record exact outcomes in the phase report. Do not conceal skipped or failed checks.
