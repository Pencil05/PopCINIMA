# Media Pipeline Plan

The browser requests a scoped multipart upload session. The application validates quota, content intent, declared MIME type, and authorization before issuing short-lived part URLs. Bytes travel directly to private object storage.

Completion enqueues an idempotent processing job. The worker validates the container and streams, rejects unsafe or unsupported input, computes checksums, and chooses only renditions at or below the source resolution. It packages adaptive HLS outputs, thumbnails, and preview sprites, then records derived assets atomically before the movie can progress to review.

Failed work retains safe diagnostics and can retry by idempotency key. Callbacks are authenticated and replay protected. Production delivery uses signed manifests or tokenized CDN access; original uploads are never public by default.

## Phase 4 implementation

- D1 stores upload sessions, individual part receipts, assets, and processing jobs; R2 stores all media bytes.
- The application authorizes upload intent and ownership, then issues 15-minute HMAC grants for individual R2 multipart parts. The Worker validates grant scope, expiry, part number, path prefix, and part size before streaming the request body to R2.
- Completion requires every part receipt and atomically moves the movie to `PROCESSING` while inserting an idempotent transcode job.
- A separate worker callback secured by `PROCESSING_WORKER_SECRET` advances the job state machine. Duplicate state callbacks are idempotent; invalid transitions fail closed.
- Completion requires an HLS manifest and thumbnail under a movie-scoped private derived prefix. Derived assets and the move to `PENDING_REVIEW` are committed together. No processing callback can publish a movie.
- The local processor adapter represents the FFmpeg worker boundary. It should inspect with ffprobe, reject MIME/container mismatches, run the non-upscaling ladder in `domain/media-ingestion.ts`, generate HLS, thumbnails, and preview sprites, and call the internal job endpoint.
