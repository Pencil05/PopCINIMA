# Phase 7 Codex Report

## Completed

- First-party sponsors, campaigns, creatives, placement inventory, scheduling, priority, targeting metadata, and frequency caps.
- AD Manager workspace for draft creation, lifecycle controls, inventory totals, impression/click reporting, and CTR.
- Clearly labelled home, movie-detail, and player companion placements.
- Privacy-conscious impression, click, playback-start, and playback-completion event model.
- Secure HTTPS destination validation, campaign schedule enforcement, deduplication, and daily viewer frequency checks.
- Audit records for campaign creation and lifecycle changes.

## Architecture

- Campaign delivery policy is framework-independent in `domain/advertising.ts`.
- D1 repository independently evaluates sponsor, campaign, creative, placement, and schedule status before delivery.
- Draft creation never replaces live inventory. Assignment and creative activation occur only when an authorized operator activates a campaign.
- Events store a rotating daily pseudonymous viewer hash rather than user identity, and unique time buckets bound trivial replay.
- Player inventory is a non-blocking companion extension; normal media playback and progress do not depend on ad availability.

## Files

- `domain/advertising.ts`, `lib/advertising/repository.ts`
- `app/api/ads/**`, `app/api/admin/advertising/route.ts`
- `app/components/SponsorPlacement.tsx`, `AdvertisingManager.tsx`
- `app/advertising/page.tsx`
- `tests/advertising.test.mjs`
- `drizzle/0006_busy_ultimates.sql`

## Database Changes

- Added `sponsors`, `sponsor_campaigns`, `ad_creatives`, `ad_placements`, and `ad_events`.
- Added delivery, creative status, placement surface, reporting, and event deduplication indexes.
- Generated, checked, and locally applied migration `0006_busy_ultimates.sql`.

## Security

- Sponsor operations require server-side `advertising:manage`; regular users and anonymous callers cannot access the dashboard API.
- Campaign mutations generate audit records.
- Destinations must be valid HTTPS URLs and are returned to the browser only after a validated click event.
- Event IDs must match the currently deliverable placement/creative tuple.
- Daily pseudonymous hashes, unique event buckets, and database constraints prevent simple replay inflation without storing raw identity.
- Paused, draft, completed, expired, disabled, rejected, and inactive-sponsor inventory fails closed.

## Tests

- Added tests for lifecycle/schedule delivery, HTTPS destination safety, replay buckets, aggregation, and CTR.
- Full suite includes RBAC, publication, discovery, playback, and rendering regression coverage.
- Runtime checks verified deliverable placement 200, authenticated impression event 200, anonymous manager API 401, and ordinary signed-in user manager API 403.

## Results

- format: PASS
- lint: PASS with non-blocking image optimization warnings
- typecheck: PASS
- test: PASS, 25/25
- build: PASS
- database check: PASS
- local migration: PASS

## Known Limitations

- Frequency caps currently count one deduplicated impression per minute, so low configured caps are effectively enforced by minute-level qualified exposure.
- Campaign targeting metadata is stored and ready for genre/category expansion; the first delivery policy uses explicit placement assignment.
- Creative media uses approved HTTPS/public image paths; a dedicated creative-upload workflow can reuse Phase 4 private upload processing later.
- Reporting is direct aggregate SQL for the current scale. Phase 9 should add rollups for high-volume production events.
- Optional pre-roll/post-roll schema exists, but only non-interruptive companion inventory is enabled in this phase.

## Gemini Review Instructions

- Review campaign activation/placement assignment atomicity and concurrent operator behavior.
- Review event replay resistance and frequency-cap semantics.
- Verify sponsored/editorial labelling and player companion accessibility on small displays.
- Review destination URL validation and external navigation handling.

## Next Phase Dependencies

- Phase 8 moderation can add creative review/rejection cases and immediate campaign suspension.
- Rights/takedown operations must remain able to stop movie playback independently of sponsor inventory.
- Phase 9 should add rate limiting, aggregate event rollups, retention policies, and CSP destination controls.
