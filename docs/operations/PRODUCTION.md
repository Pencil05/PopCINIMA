# Production Operations

## Release gate

Apply every pending D1 migration before routing traffic to a new release. Run
format, lint, typecheck, Drizzle check, unit/integration tests, the E2E smoke
suite, and the production build. Treat a failed check as a release blocker.

## Required secrets

Set `MEDIA_UPLOAD_SIGNING_SECRET`, `PLAYBACK_SIGNING_SECRET`,
`PROCESSING_WORKER_SECRET`, and `MEDIA_PROCESSOR_WEBHOOK_SECRET` through the
hosting control plane. Use independent random values and rotate them after any
suspected disclosure. Never store them in source or logs.

## Storage and media

D1 is authoritative for publication, rights, rate limits, progress, workflow,
and audit state. R2 objects remain private. Clients receive narrowly scoped,
short-lived upload or playback grants; the Worker repeats identity, token,
asset, publication, expiry, territory, and storage-prefix checks.

## Abuse controls

Durable fixed-window limits protect reports, uploads, advertising events,
search, and processing callbacks. Uploaders may hold at most 10 active sessions
and 100 GiB of declared active uploads. Edge/WAF controls should additionally
cap connections and known bot traffic. Alert on sustained HTTP 429 rates.

## Observability

Structured JSON events cover denied authorization, moderation and rights
decisions, campaign and publication changes, and processing transitions. Route
Worker logs to the configured monitoring backend. Alert on processing failures,
playback fatal errors, moderation backlog growth, rights expiration, unexpected
401/403 increases, and elevated p95 startup/buffering metrics. Logs must not
contain authentication headers, signed URLs, raw IP addresses, or secrets.

## Recovery and rollback

Take scheduled D1 backups and configure R2 retention according to the content
agreement. Recovery order is D1, private source media, derived media, then cache
warm-up. Deploy a previously verified application version for rollback, but do
not reverse database migrations destructively. Use a new forward migration and
keep blocked content blocked throughout recovery.
