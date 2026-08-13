import { lt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { rateLimitBuckets } from "@/db/schema";
import {
  rateLimitWindow,
  requestBodyWithinLimit,
  type RateLimitPolicy,
} from "@/domain/production-readiness";

export class RequestBodyError extends Error {
  constructor(
    public readonly code: "PAYLOAD_TOO_LARGE" | "INVALID_JSON",
    public readonly status: 400 | 413,
  ) {
    super(code);
  }
}

export async function readJsonBody(
  request: Request,
  maxBytes = 16 * 1024,
): Promise<Record<string, unknown>> {
  const declared = request.headers.get("content-length");
  if (!requestBodyWithinLimit(declared, 0, maxBytes))
    throw new RequestBodyError("PAYLOAD_TOO_LARGE", 413);
  const text = await request.text();
  const bytes = new TextEncoder().encode(text).byteLength;
  if (!requestBodyWithinLimit(declared, bytes, maxBytes))
    throw new RequestBodyError("PAYLOAD_TOO_LARGE", 413);
  try {
    const value: unknown = JSON.parse(text);
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw new Error("INVALID_JSON");
    return value as Record<string, unknown>;
  } catch {
    throw new RequestBodyError("INVALID_JSON", 400);
  }
}

export async function hashRateLimitSubject(value: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  )
    .join("")
    .slice(0, 32);
}

export function requestSubject(
  request: Request,
  authenticatedId?: string | null,
) {
  return (
    authenticatedId ??
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("oai-authenticated-user-id") ??
    "anonymous"
  );
}

export async function enforceRateLimit(input: {
  policy: RateLimitPolicy;
  subject: string;
  now?: Date;
}) {
  const now = input.now ?? new Date();
  const window = rateLimitWindow(now, input.policy.windowSeconds);
  const subjectHash = await hashRateLimitSubject(input.subject);
  const key = `${input.policy.scope}:${subjectHash}:${window.startedAt}`;
  const db = getDb();
  await db
    .insert(rateLimitBuckets)
    .values({
      key,
      scope: input.policy.scope,
      subjectHash,
      windowStartedAt: window.startedAt,
      expiresAt: window.expiresAt,
      count: 1,
    })
    .onConflictDoUpdate({
      target: rateLimitBuckets.key,
      set: {
        count: sql`${rateLimitBuckets.count} + 1`,
        updatedAt: now.toISOString(),
      },
    });
  const [bucket] = await db
    .select({ count: rateLimitBuckets.count })
    .from(rateLimitBuckets)
    .where(sql`${rateLimitBuckets.key} = ${key}`)
    .limit(1);
  const count = bucket?.count ?? input.policy.limit + 1;
  if (subjectHash.endsWith("00"))
    await db
      .delete(rateLimitBuckets)
      .where(lt(rateLimitBuckets.expiresAt, now.toISOString()));
  return {
    allowed: count <= input.policy.limit,
    remaining: Math.max(0, input.policy.limit - count),
    limit: input.policy.limit,
    retryAfterSeconds: window.retryAfterSeconds,
  };
}

export function rateLimitResponse(result: {
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}) {
  return Response.json(
    { error: "RATE_LIMITED", retryAfterSeconds: result.retryAfterSeconds },
    {
      status: 429,
      headers: {
        "cache-control": "no-store",
        "retry-after": String(result.retryAfterSeconds),
        "x-ratelimit-limit": String(result.limit),
        "x-ratelimit-remaining": String(result.remaining),
      },
    },
  );
}
