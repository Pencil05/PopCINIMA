export type RateLimitPolicy = {
  scope: string;
  limit: number;
  windowSeconds: number;
};

export const rateLimitPolicies = {
  report: { scope: "report", limit: 5, windowSeconds: 3600 },
  upload: { scope: "upload", limit: 20, windowSeconds: 3600 },
  adEvent: { scope: "ad_event", limit: 120, windowSeconds: 60 },
  search: { scope: "search", limit: 60, windowSeconds: 60 },
  worker: { scope: "worker", limit: 300, windowSeconds: 60 },
} satisfies Record<string, RateLimitPolicy>;

export function rateLimitWindow(now: Date, windowSeconds: number) {
  const windowMs = windowSeconds * 1000;
  const startedAtMs = Math.floor(now.getTime() / windowMs) * windowMs;
  return {
    startedAt: new Date(startedAtMs).toISOString(),
    expiresAt: new Date(startedAtMs + windowMs).toISOString(),
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((startedAtMs + windowMs - now.getTime()) / 1000),
    ),
  };
}

export function requestBodyWithinLimit(
  contentLength: string | null,
  actualBytes: number,
  maxBytes: number,
) {
  const declared = contentLength === null ? null : Number(contentLength);
  return (
    (declared === null ||
      (Number.isSafeInteger(declared) &&
        declared >= 0 &&
        declared <= maxBytes)) &&
    actualBytes <= maxBytes
  );
}

export function uploadQuotaAvailable(input: {
  activeSessions: number;
  activeBytes: number;
  requestedBytes: number;
  maxSessions?: number;
  maxBytes?: number;
}) {
  return (
    input.activeSessions < (input.maxSessions ?? 10) &&
    input.activeBytes + input.requestedBytes <=
      (input.maxBytes ?? 100 * 1024 * 1024 * 1024)
  );
}
