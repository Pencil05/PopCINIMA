# PopMovie

PopMovie is a premium, rights-first platform for streaming licensed films and videos. Phase 3 adds the normalized content catalog, public movie/person/studio pages, database-backed categories, rights-aware publication rules, and a protected catalog CMS.

Phase 4 adds licensed submission drafts, recoverable direct multipart uploads to private R2 storage, upload-part receipts, asynchronous idempotent processing jobs, bounded retry, subtitle/audio upload intents, and a nine-step uploader studio. Processing completion advances content only to `PENDING_REVIEW`.

Phase 5 adds a custom HLS player with adaptive Auto/manual quality, subtitle and audio selection, fullscreen, Picture-in-Picture, touch and keyboard controls, timeline previews, skip markers, resilient recovery, signed private media delivery, progress resume, and startup/buffering telemetry. A short original synthetic MP4 exercises the player for fictional seed entries; database-backed published movies use private derived HLS assets.

Phase 6 adds unified catalog discovery across titles, alternate titles, people, studios, tags, genres, and languages; responsive filters and autocomplete; dynamic category pages; durable watchlists and private history controls; Continue Watching; and deterministic recommendations based on explainable catalog signals.

Phase 7 adds first-party sponsor operations: sponsors, scheduled campaigns, creatives, placements, priority and frequency policy, clearly labelled companion inventory, privacy-conscious deduplicated events, CTR/playback reporting, and an audit-backed AD Manager workspace.

Phase 8 adds attributable reports, moderation cases and history, rights review,
immediate publication suspension, and fail-closed territory/expiry enforcement.
Phase 9 adds durable abuse limits, upload quotas, bounded request bodies,
security response headers, structured operational events, query-plan checks,
E2E smoke coverage, and production/security runbooks.

Accounts with `catalog:manage` can use `/admin` to manage movies, people, studios, genres, tags, categories, and collections. Categories are stored in D1 and require no source-code change. Public movie queries independently enforce lifecycle, visibility, publication dates, expiry, and rights windows.

## Prerequisites

- Node.js 22.13 or newer
- npm 10 or newer
- FFmpeg 7+ only when the local media worker is introduced in Phase 4

## Local setup

1. Run `npm ci`.
2. Copy `.env.example` to `.env.local` and supply development-only values.
3. Run `npm run db:migrate:local` to initialize the local database.
4. Run `npm run dev`.
5. Open the local URL printed by the development server.

The Cloudflare development runtime provides local D1-compatible database and R2-compatible object storage bindings named `DB` and `MEDIA`. Do not commit `.env.local`.

## Quality commands

- `npm run format` — apply repository formatting
- `npm run format:check` — verify formatting
- `npm run lint` — run code and accessibility lint rules
- `npm run typecheck` — verify strict TypeScript
- `npm test` — build and execute the current test suite
- `npm run build` — create the production Worker bundle
- `npm run db:generate` — create a migration after schema changes
- `npm run db:check` — validate generated migrations
- `npm run db:migrate:local` — initialize or update the local D1 database

## Architecture

- App: React 19 and TypeScript, server-rendered through vinext/Vite
- Runtime: Cloudflare Worker-compatible ESM
- Data: Drizzle ORM over SQLite locally and D1 in hosted environments
- Media: private R2-compatible object storage behind `MediaStorage`
- Authentication: external identity provider adapter, server-side sessions, and application-owned RBAC (implemented in Phase 2)
- Processing: asynchronous, idempotent jobs behind `MediaProcessor`; local FFmpeg and managed providers are Phase 4 adapters
- Playback: HLS.js with native-HLS fallback, short-lived user/movie/asset-scoped grants, and private derived-media delivery at the edge
- Search: database-backed first implementation behind `SearchProvider`, replaceable without changing product code

Detailed decisions, boundaries, model notes, and operational expectations are in [docs/architecture/PHASE-0-ARCHITECTURE.md](docs/architecture/PHASE-0-ARCHITECTURE.md).

## Project structure

- `app/` — routes, layouts, and route-local UI
- `domain/` — framework-independent policy and business rules
- `lib/ports/` — replaceable infrastructure interfaces
- `db/` — schema and database access
- `worker/` — edge runtime entry point
- `drizzle/` — reviewed SQL migrations
- `tests/` — automated verification
- `docs/` — architecture, operations, and phase reviews

## Deployment

The build emits a Cloudflare Worker-compatible bundle plus Sites metadata. Hosted environments must provision the logical `DB` and `MEDIA` bindings and inject secrets at runtime. Original media remains private; public playback will use short-lived signed delivery paths and a CDN in later phases.

## Current scope

Phases 0–2 establish the production foundation, public design system, platform identity integration, profiles, server-side RBAC, protected workspaces, and audit boundaries. Catalog management, upload, playback, advanced discovery, advertising, and moderation operations remain assigned to their named phases rather than represented by unsafe placeholder behavior.

## Phase 2 access bootstrap

Hosted sign-in is dispatched by the Sites platform. Set comma-separated email allowlists for initial operational access using `BOOTSTRAP_UPLOADER_EMAILS`, `BOOTSTRAP_MODERATOR_EMAILS`, and `BOOTSTRAP_ADMIN_EMAILS`. Every signed-in user receives `USER`; additional roles are granted only on exact normalized email matches and are stored in the database. UI visibility never replaces server permission checks.

# Phase 8 — Trust, rights, and moderation

PopMovie now accepts attributable content reports, opens priority moderation
cases, records immutable case history, reviews expiring rights, and can suspend
managed publication immediately. Playback enforces publication state, movie and
rights expiry, plus worldwide/allow/deny territory rules at both token issuance
and private media delivery.
