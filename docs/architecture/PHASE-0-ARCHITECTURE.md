# Phase 0 Architecture

## Repository audit

The workspace was empty. There was no framework, runtime, package manager, database, authentication system, UI system, infrastructure, test suite, or deployment configuration to preserve. The project was initialized from the Sites vinext starter and then converted into the PopMovie foundation.

## Decision summary

PopMovie starts as a modular monolith. This keeps transactions, permissions, and catalog workflows coherent while establishing ports for the workloads most likely to move independently: media storage, media processing, search, notifications, and analytics. A microservice split is deferred until measured scaling or ownership constraints justify it.

The application uses strict TypeScript, React server rendering, Vite, and a Worker-compatible ESM output. The Sites runtime currently requires vinext; it is the sole beta dependency and is isolated at the delivery boundary. Product and domain code must not import vinext internals.

SQLite/D1 stores structured catalog, user, authorization, rights, workflow, and aggregate analytics data. R2-compatible private object storage stores original media and derived assets. The browser will upload directly with narrow, expiring multipart grants; storage credentials never reach the browser. Media processing runs asynchronously and is idempotent.

## Runtime boundaries

1. The web application owns public browsing, authenticated product actions, admin routes, server authorization, and metadata APIs.
2. Database access is centralized through `db/index.ts`; route handlers do not access environment bindings directly.
3. Media object access is behind `MediaStorage`.
4. Transcoding is behind `MediaProcessor`; local FFmpeg and a managed provider can implement the same contract.
5. Search is behind `SearchProvider`; database search is the initial adapter and a dedicated service may replace it.
6. Durable job execution must use an external queue or platform workflow. Request handlers only enqueue work.

## Authentication and authorization

Authentication and accounts are Phase 2. The chosen boundary supports a public identity provider in production, with provider subject IDs mapped to internal users. The platform-provided ChatGPT identity helper remains available only for private preview environments and is not treated as the consumer authentication solution.

Authorization is application-owned RBAC and is enforced server-side. UI visibility is convenience only. Each protected operation names a permission, loads roles from trusted storage, checks ownership/territory/state rules where applicable, and records sensitive outcomes in `audit_logs`. Permission definitions live in `domain/access-control.ts` to avoid duplication.

## Database model draft

The initial executable schema contains users, roles, user-role assignments, movies, rights records, media assets, transcode jobs, and audit logs. It establishes the highest-risk integrity boundaries early: uploader ownership, content lifecycle state, rights windows, private media keys, idempotent processing, and traceable privileged actions.

Phase 3 will add normalized people/credits, studios, genres, tags, admin-defined categories, collections, localized titles, and publication rules. Phase 6 adds watch progress/history/watchlists and recommendation inputs. Phase 7 adds sponsors, campaigns, creatives, placements, and aggregated ad events. Phase 8 adds reports and moderation cases. These are documented now but not created prematurely because their access patterns will be implemented and indexed in their owning phase.

Identifiers are application-generated opaque strings. Times are stored as UTC ISO-8601 text. JSON columns are reserved for bounded lists or audit metadata that are not relational query targets; relational entities stay normalized. Indexes currently cover unique identity, public catalog filtering, ownership, rights expiry, processing queues, storage keys, and audit lookup.

## Publication invariants

A title is publicly playable only when it is `PUBLISHED`, not private, inside its rights window, and available in the viewer territory. Later player endpoints must re-evaluate these rules server-side before issuing a short-lived playback URL. `BLOCKED` and `EXPIRED` states override scheduling and visibility. Lifecycle transitions will be centralized in domain services and tested before Phase 3.

## Design foundation

The interface is dark-first, cinematic, and original. Tokens define semantic color, spacing, radius, shadow, motion, and stacking values. The palette uses warm projector orange against ink-black surfaces rather than copying an established streaming brand. The Phase 0 surface demonstrates responsive typography, semantic landmarks, keyboard focus, and reduced-motion handling. Component primitives arrive in Phase 1.

## Security baseline

- All external input will be schema-validated at route boundaries.
- Every write checks authentication, permission, ownership, and current workflow state on the server.
- Database calls use prepared ORM queries and transactions for atomic operations.
- Original uploads remain private and use safe generated keys, type/size quotas, checksum validation, and media inspection.
- Signed upload/playback grants are narrow, short lived, and replay constrained.
- Audit logs exclude secrets, raw tokens, and unnecessary personal data; IP values are keyed hashes if retained.
- Secrets are runtime configuration. `.env.example` contains names only.
- Rate limits apply to authentication, search, reports, upload grants, playback grants, and ad events.

## Observability

Structured logs will include request and job correlation IDs, event name, outcome, duration, and safe entity identifiers. Critical events include authentication failure, processing failure, publication changes, moderation decisions, rights expiry, campaign changes, and player errors. Providers for errors, metrics, and traces remain replaceable.

## Performance budgets

- Public catalog route initial JavaScript: 180 KB gzip target, excluding the player
- Largest Contentful Paint: below 2.5 s at the 75th percentile on a representative mobile connection
- Cumulative Layout Shift: below 0.1
- Interaction to Next Paint: below 200 ms at the 75th percentile
- Initial page poster preload: hero plus at most one immediately visible rail
- Player startup: measured from intent to first frame; no promise of zero buffering

Budgets are enforced progressively with bundle reporting, responsive images, route splitting, cached aggregates, cursor pagination, and query-plan inspection.

## Local and production infrastructure

Local development uses the Worker emulator with project-local D1/R2 state. Phase 4 adds an FFmpeg worker as a separate process. Production uses an edge application, managed D1-compatible relational storage, private R2-compatible media storage, CDN delivery, asynchronous job execution, and a managed secrets store. Interfaces keep database search, storage, transcoding, and observability replaceable.
