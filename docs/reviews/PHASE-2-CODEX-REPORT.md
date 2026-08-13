# Phase 2 Codex Report

## Completed

- Integrated Sites dispatch-owned ChatGPT sign-in for protected browser surfaces without adding an app-owned OAuth stack.
- Added a trusted-header identity adapter with safe optional display-name decoding and normalized email handling.
- Added automatic internal user/profile provisioning keyed by a deterministic hash of the stable external subject.
- Added explicit profiles, permissions, and role-permission database tables plus seeded role and permission definitions.
- Added exact-match environment allowlists for initial uploader, moderator, and administrator role assignment.
- Added centralized authorization decisions for unauthenticated, suspended/deleted, forbidden, and allowed states.
- Added authenticated account overview and permission-aware navigation.
- Added protected uploader studio, moderation queue, and administration surfaces with server-rendered access-denied states.
- Added protected account, studio submissions, and admin users APIs.
- Added append-oriented audit recording for successful and denied protected API access.
- Updated the public profile affordance to enter the hosted sign-in flow and return to `/account`.

## Architecture

Authentication and authorization are separate boundaries. Sites dispatch owns sign-in, cookies, callback handling, and trusted identity-header injection. PopMovie maps that identity to an internal user, profile, roles, and permissions stored in D1. A valid sign-in identifies the caller but does not grant operational privilege.

Server authorization uses one domain policy and one request adapter. Protected pages call `requirePageUser` or `getPageAccess`; protected APIs call `authorizeRequest`. The same policy handles suspended accounts and missing permissions. UI navigation is derived from effective permissions only for usability and is not considered an enforcement mechanism.

Operational access is bootstrapped through exact normalized email allowlists. This avoids an unsafe first-admin endpoint. Role assignments persist in the database; Phase 3 admin CRUD can later manage them under the existing `users:manage` permission.

## Files

Important additions and changes:

- `lib/auth/identity.ts` — trusted identity adapter
- `lib/auth/current-user.ts` — internal account provisioning and role resolution
- `lib/auth/authorize.ts`, `lib/auth/page-access.ts` — API and page authorization boundaries
- `lib/auth/bootstrap.ts`, `lib/auth/types.ts` — operational bootstrap and identity types
- `lib/audit.ts` — centralized audit writer
- `domain/access-control.ts` — explicit decisions and effective permission resolution
- `db/schema.ts`, `drizzle/0001_equal_spectrum.sql` — profiles, permissions, role-permission relationships, and seeds
- `app/account/page.tsx` — authenticated profile overview
- `app/studio/page.tsx`, `app/moderation/page.tsx`, `app/admin/page.tsx` — role-aware workspaces
- `app/api/account/route.ts`, `app/api/studio/submissions/route.ts`, `app/api/admin/users/route.ts` — protected APIs
- `app/components/AccountShell.tsx` — shared authenticated workspace shell
- `.env.example`, `README.md` — bootstrap configuration and operations guidance

## Database Changes

Migration `0001_equal_spectrum.sql` creates:

- `profiles` with private-by-default discoverability and unique optional handles;
- `permissions` with unique explicit permission keys;
- `role_permissions` with a composite primary key and permission lookup index.

The migration seeds nine roles, ten permissions, and the documented role-permission relationships. It was inspected and applied locally; 10 migration commands completed successfully.

## Security

- Missing trusted identity headers fail closed.
- A signed-in account receives `USER` only unless its normalized email exactly matches an operational bootstrap allowlist.
- Suspended or deleted accounts are denied even when they retain privileged roles.
- Protected APIs return `401` for anonymous callers and `403` for signed-in callers without permission.
- Direct local requests verified anonymous denial on account, uploader, and admin APIs.
- A signed-in viewer request verified account access while a direct admin API request returned `403 FORBIDDEN`.
- Protected responses use `cache-control: no-store`.
- Operational API success and signed-in denial are written to the audit log with action, target, outcome, permission context, and optional request ID.
- No client-supplied role, user ID, or permission is trusted.
- Authentication tokens and raw identity headers are not logged.

## Tests

Commands executed:

- `npm run format`
- `npm run format:check`
- `npm run lint`
- `npm run typecheck`
- `npm run db:check`
- `npm run db:migrate:local`
- `npm test` (includes production build)
- direct runtime HTTP checks for anonymous and viewer access
- `git diff --check`

Nine automated tests cover hosting/environment safety, trusted identity parsing, exact-match bootstrap roles, RBAC grants, unauthenticated/suspended/forbidden decisions, publication rules, and public shell rendering.

## Results

- format: PASS
- lint: PASS
- typecheck: PASS
- test: PASS — 9 passed, 0 failed
- build: PASS — public, protected dynamic, and API routes built successfully
- database migration validation: PASS
- local database migration: PASS — 10 commands completed successfully
- anonymous API enforcement: PASS — `/api/account`, `/api/studio/submissions`, and `/api/admin/users` returned 401
- viewer API enforcement: PASS — `/api/account` returned 200 and `/api/admin/users` returned 403
- protected account render: PASS — server-rendered profile, roles, and effective permissions with no-store caching
- security review: PASS for Phase 2 scope

## Known Limitations

- Sites/ChatGPT identity is appropriate for this hosted private deployment. A future public consumer release requiring non-ChatGPT identity must add a provider adapter after confirming the supported hosting path; no speculative OAuth stack was introduced.
- Bootstrap allowlists are environment-managed. A full role-management UI belongs in the later administration/catalog phase and must require `users:manage`.
- Account profile editing is not implemented because the Phase 2 acceptance criteria require profiles and authorization, while editable public creator metadata belongs with Phase 3 creator pages.
- Protected page access denial is intentionally rendered as 403 UI; API denial uses status codes directly.
- Audit-log viewing UI is deferred to the comprehensive admin CMS phase, but audit writes are active now.
- Browser sign-in itself is owned by Sites dispatch and was not reimplemented or automated with user credentials.

## Gemini Review Instructions

Reviewers should focus on:

- whether deterministic internal IDs and upsert behavior remain safe under concurrent first requests;
- exact-match bootstrap allowlists and prevention of suffix/subdomain matching;
- whether every future protected API uses `authorizeRequest` rather than client-visible role state;
- permission grants for `MODERATOR`, `CONTENT_MANAGER`, `ADMIN`, and `SUPER_ADMIN`;
- treatment of suspended/deleted accounts before any privileged operation;
- audit coverage for denied and successful sensitive actions;
- whether hosted identity headers can only be injected by the trusted platform boundary in production.

## Next Phase Dependencies

Phase 3 can use the internal user/profile IDs, server permission boundary, audit service, and protected admin shell to implement catalog entities, people, studios, genres, tags, categories, collections, rights metadata, lifecycle transitions, public detail/person/studio pages, and permission-checked CRUD. Public catalog queries must enforce publication state and rights; catalog mutations require `catalog:manage` and sensitive lifecycle changes must be audited.
