# Phase 4 — Codex Report

## Completed

- Nine-step licensed-content uploader experience with rights declaration, file progress, pause, resume/retry affordances, submission history, and processing status.
- Direct multipart R2 transfer architecture with short-lived part grants; large bytes bypass normal application routes.
- Durable upload sessions, part receipts, movie assets, and processing jobs.
- Upload intent, MIME, filename, size, ownership, state, part number, part size, path, expiry, and HMAC validation.
- Idempotent asynchronous processing state machine, non-upscaling rendition planner, mandatory HLS/thumbnail outputs, bounded retry, and safe diagnostics.
- Worker completion moves movies to `PENDING_REVIEW`, never directly to publication.

## Architecture

- D1 is the authoritative metadata and workflow store; private R2 is the blob store.
- The application authorizes an upload session and signs one part grant at a time. The Worker streams each part directly to R2 after independently verifying the grant.
- Multipart completion creates an idempotent job key tied to the source asset.
- The processing provider remains behind `MediaProcessor`; Phase 4 includes a local FFmpeg-compatible adapter boundary rather than running CPU-heavy media work inside request handlers.
- Worker callbacks use an independent secret and a strict state transition graph.

## Files

- `domain/media-ingestion.ts`
- `db/schema.ts`, `drizzle/0003_amusing_black_knight.sql`
- `lib/media/*`, `lib/ports/media.ts`
- `app/api/studio/*`, `app/api/internal/media/jobs/route.ts`
- `app/components/UploadStudio.tsx`, `app/studio/page.tsx`, `app/globals.css`
- `worker/index.ts`, `.env.example`, `types/cloudflare-env.d.ts`
- `docs/architecture/MEDIA-PIPELINE.md`, `tests/domain.test.mjs`

## Database Changes

- Added `upload_sessions` with ownership, object key, multipart plan, lifecycle, and expiry.
- Added `upload_parts` with unique session/part receipts, ETags, byte counts, and optional checksums.
- Added indexes for uploader/status queues, movie session lookup, provider upload IDs, and part recovery.
- Reused `movie_assets` and `transcode_jobs` for private source and derived media state.

## Security

- All studio APIs require server-side `upload:create`; every resource lookup includes uploader ownership to prevent IDOR.
- File bytes do not pass through application APIs. Only the dedicated Worker streaming route receives a scoped part.
- Part grants are HMAC-authenticated, short-lived, path-scoped, upload-scoped, and part-scoped; missing secrets fail closed.
- Object keys are generated server-side below private per-user/per-movie prefixes.
- MIME declarations, filename, size, maximum 50 GB video quota, and 16 MB part limit are enforced before transfer; worker-side media inspection remains mandatory before review.
- Processing callbacks require a separate bearer secret, validate transitions, constrain derived paths, and cannot publish.
- Hosted upload grants stay fail-closed until `MEDIA_UPLOAD_SIGNING_SECRET` is configured through Sites runtime settings; no development fallback is accepted in production code.
- Sensitive upload creation/completion/retry operations are audited.

## Tests

- Added validation tests for MIME, filenames, limits, multipart plans, object keys, retry caps, state transitions, portrait handling, and non-upscaling ladders.
- Executed formatter, lint, typecheck, Drizzle validation, local migration, Node tests, production build, runtime authorization checks, and whitespace checks.

## Results

- format: PASS
- lint: PASS
- typecheck: PASS
- test: PASS (15 tests)
- build: PASS

## Known Limitations

- A production media worker deployment and FFmpeg binary are external operational components; the repository supplies the adapter contract, job protocol, state machine, and local worker integration instructions.
- Upload pause stops scheduling the next part; a currently transmitting part completes normally.
- The compact UI uses the same architecture for subtitles and audio, while richer per-track language/default controls can be added without changing storage design.
- Playback and signed manifest delivery are Phase 5 scope.

## Gemini Review Instructions

Review direct-upload grant validation, credential exposure, IDOR defenses, multipart completion consistency, retry attempt increments, idempotency, callback authentication, path constraints, and the invariant that unfinished content cannot publish.

## Next Phase Dependencies

- Phase 5 should read only READY derived manifests and issue short-lived playback access; never expose `ORIGINAL_VIDEO` keys.
- Player progress should be independent of upload/transcode state.
- Thumbnail sprites and HLS manifests produced by the Phase 4 worker become Phase 5 inputs.
