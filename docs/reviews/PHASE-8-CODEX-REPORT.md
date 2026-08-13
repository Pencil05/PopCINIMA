# Phase 8 Codex Report — Trust, Rights, and Moderation

## Completed

- Added authenticated content reporting from movie detail pages.
- Added a permission-protected moderation queue with priority, assignment,
  decision notes, case resolution, dismissal, suspension, and restoration.
- Added durable rights reviews and a 60-day expiry review surface.
- Added append-only moderation history plus the existing platform audit trail.
- Enforced publication state, movie expiry, rights expiry, and territory rules
  during playback-token issuance and again at private media delivery.
- Prevented a blocked managed title from falling through to a demo title that
  happens to share its slug.

## Architecture

The public report form writes a `content_reports` record and atomically opens a
linked `moderation_cases` record with its first `moderation_actions` event.
Authorized moderators operate through `/api/moderation`; state-changing actions
are validated server-side, and suspend/restore additionally require a scoped
confirmation header. Suspension updates `movies.state` to `BLOCKED` in the same
D1 batch as the case history. Playback therefore fails closed immediately.

Rights enforcement is layered. The application checks the publication and
rights windows and the viewer country before issuing a playback grant. The
Worker repeats state, expiry, territory, token, user, movie, and asset checks
before reading private R2 objects.

## Files

- `app/api/reports/route.ts` — authenticated report submission.
- `app/api/moderation/route.ts` — queue, case actions, and rights reviews.
- `app/components/ReportButton.tsx` — accessible report dialog.
- `app/components/ModerationWorkspace.tsx` — queue, history, actions, and rights UI.
- `lib/moderation/repository.ts` — D1 persistence and atomic moderation actions.
- `domain/moderation.ts` — validation and safe decision rules.
- `domain/publication.ts` — territory parsing and fail-closed enforcement.
- `lib/request-country.ts` — trusted edge country normalization.
- `worker/index.ts` — repeat enforcement at private media delivery.
- `db/schema.ts` and `drizzle/0007_phase8_moderation.sql` — durable schema.

## Database Changes

Migration `0007_phase8_moderation.sql` creates:

- `content_reports` with queue, movie, and reporter indexes.
- `moderation_cases` with queue/movie indexes and one case per report.
- `moderation_actions` with chronological case history indexing.
- `rights_reviews` with review queue and movie history indexes.

The local D1 migration applied successfully, all four tables were verified in
`sqlite_schema`, and `PRAGMA optimize` completed.

## Security

- Report writes require a trusted authenticated identity and active account.
- Moderation reads and writes require `moderation:manage` on the server.
- Suspension and restoration require both RBAC and a case/action-bound explicit
  confirmation header; the UI also requires human confirmation.
- Decision notes are length-bounded and rendered as React text.
- Managed blocked/expired titles fail closed and cannot fall back to demo media.
- Non-worldwide rights fail closed if a valid two-letter edge country is absent.
- Private media delivery repeats token, identity, publication, expiry, territory,
  asset state, asset kind, and safe storage-prefix checks.
- Every report, moderation decision, and rights review is attributable in audit
  logs; case history is append-only through the repository API.

## Tests

- Formatter: `PASS` (`prettier --check`).
- Lint: `PASS` with 7 pre-existing `<img>` optimization warnings and 0 errors.
- TypeScript: `PASS` (`tsc --noEmit`).
- Drizzle schema check: `PASS`.
- Local migration: `PASS`; 14 SQL commands applied.
- Build: `PASS`; all Phase 8 routes included.
- Automated tests: `PASS`, 27/27.
- Runtime report submission: `PASS`, authenticated request returned `201`.
- Runtime anonymous report rejection: `PASS`, returned `401`.
- Runtime ordinary-user moderation denial: `PASS`, returned `403`.
- Runtime moderator queue: `PASS`, returned `200`.
- Runtime explicit-confirmation guard: `PASS`, returned `409` without confirmation.
- Runtime demo playback regression: `PASS`, returned `200` for an authorized user.
- Accessibility source review: `PASS`; dialog semantics, labels, status regions,
  keyboard-native controls, focus styles, and reduced-width layouts are present.
- Responsive source review: `PASS` at 800 px and 560 px breakpoints.
- Security scan: `PASS`; no unsafe HTML injection or browser-only authoritative
  persistence introduced.

## Results

- `PASS` Blocked, expired, not-yet-published, private, and out-of-territory
  managed titles cannot receive or redeem playback access.
- `PASS` Moderation is traceable through report, case, history, and audit records.
- `PASS` Publication suspension changes the authoritative movie state immediately
  and is rechecked at every protected media request.
- `PASS` Phase 8 implementation and local acceptance criteria are complete.
- `BLOCKED` Hosted deployment verification is pending because the Sites control
  plane currently returns `Sites project not found` for the existing project ID.

## Known Limitations

- Seed/demo catalog titles are static presentation data, so reports can be opened
  for them but suspension actions require a D1-managed movie record. Production
  uploads and catalog-managed titles use the complete suspension path.
- Territory inference depends on the trusted edge country header. Restricted
  rights intentionally fail closed when that signal is unavailable.
- The seven lint warnings are existing native image elements outside the new
  moderation components; they do not block correctness or accessibility.
- Remote D1 migration and hosted smoke tests cannot run until the existing Sites
  project is visible to the hosting control plane again.

## Gemini Review Instructions

Review the Phase 8 diff against the master prompt with emphasis on atomic D1
batches, RBAC boundaries, confirmation binding, append-only case history,
blocked-title demo-fallback prevention, expiry comparisons, ALLOW/DENY territory
semantics, and duplicate rights records. Re-run the formatter, lint, typecheck,
Drizzle check, build, tests, local migration, and the documented runtime probes.
Flag any path that can issue or redeem media after `movies.state = 'BLOCKED'`.

## Next Phase Dependencies

- Restore visibility of Sites project
  `appgprj_6a7d8a63495c819192124701797cc469` to the hosting control plane.
- Apply migration `0007_phase8_moderation.sql` to remote D1 before serving the
  Phase 8 routes.
- Phase 9 may consume moderation/rights metrics and audit events but must not
  weaken fail-closed playback or server-side authorization.
