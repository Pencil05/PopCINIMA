/** Cloudflare Worker entry point for the vinext-starter template. */
import {
  handleImageOptimization,
  DEFAULT_DEVICE_SIZES,
  DEFAULT_IMAGE_SIZES,
} from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";
import { verifyPlaybackToken } from "../lib/playback/token";
import { isTerritoryAllowed, parseTerritories } from "../domain/publication";

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  MEDIA: R2Bucket;
  MEDIA_UPLOAD_SIGNING_SECRET?: string;
  PLAYBACK_SIGNING_SECRET?: string;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: {
          format: string;
          quality: number;
        }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

const worker = {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/media-upload/parts" && request.method === "PUT") {
      return withSecurityHeaders(
        await handleDirectPartUpload(request, env),
        request,
      );
    }
    if (
      url.pathname.startsWith("/media-playback/") &&
      request.method === "GET"
    ) {
      return withSecurityHeaders(
        await handlePrivatePlayback(request, env),
        request,
      );
    }

    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return withSecurityHeaders(
        await handleImageOptimization(
          request,
          {
            fetchAsset: (path) =>
              env.ASSETS.fetch(new Request(new URL(path, request.url))),
            transformImage: async (body, { width, format, quality }) => {
              const result = await env.IMAGES.input(body)
                .transform(width > 0 ? { width } : {})
                .output({ format, quality });
              return result.response();
            },
          },
          allowedWidths,
        ),
        request,
      );
    }

    const response = await handler.fetch(request, env, ctx);
    return withSecurityHeaders(response, request);
  },
};

function withSecurityHeaders(response: Response, request: Request) {
  const headers = new Headers(response.headers);
  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "strict-origin-when-cross-origin");
  headers.set(
    "permissions-policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  );
  headers.set("x-frame-options", "DENY");
  headers.set("cross-origin-opener-policy", "same-origin");
  headers.set("cross-origin-resource-policy", "same-origin");
  headers.set(
    "content-security-policy",
    "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  );
  headers.set(
    "x-request-id",
    request.headers.get("x-request-id") ?? crypto.randomUUID(),
  );
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function handleDirectPartUpload(request: Request, env: Env) {
  const url = new URL(request.url);
  const objectKey = url.searchParams.get("key") ?? "";
  const uploadId = url.searchParams.get("upload_id") ?? "";
  const partNumber = Number(url.searchParams.get("part"));
  const expires = Number(url.searchParams.get("expires"));
  const token = url.searchParams.get("token") ?? "";
  if (
    !objectKey.startsWith("private/originals/") ||
    !uploadId ||
    !Number.isInteger(partNumber) ||
    partNumber < 1 ||
    partNumber > 10000 ||
    !Number.isSafeInteger(expires) ||
    expires < Math.floor(Date.now() / 1000)
  )
    return Response.json({ error: "INVALID_UPLOAD_GRANT" }, { status: 403 });
  const secret = env.MEDIA_UPLOAD_SIGNING_SECRET;
  if (!secret)
    return Response.json(
      { error: "UPLOAD_SIGNING_UNAVAILABLE" },
      { status: 503 },
    );
  const expected = await hmac(
    `${objectKey}:${uploadId}:${partNumber}:${expires}`,
    secret,
  );
  if (!constantTimeEqual(token, expected))
    return Response.json({ error: "INVALID_UPLOAD_GRANT" }, { status: 403 });
  const declaredLength = Number(request.headers.get("content-length"));
  if (
    !Number.isSafeInteger(declaredLength) ||
    declaredLength <= 0 ||
    declaredLength > 16 * 1024 * 1024
  )
    return Response.json({ error: "INVALID_PART_SIZE" }, { status: 413 });
  const result = await env.MEDIA.resumeMultipartUpload(
    objectKey,
    uploadId,
  ).uploadPart(partNumber, request.body!);
  return Response.json(
    { partNumber, etag: result.etag },
    { headers: { "cache-control": "no-store" } },
  );
}

async function handlePrivatePlayback(request: Request, env: Env) {
  const url = new URL(request.url);
  const pathParts = url.pathname.split("/").filter(Boolean);
  const assetId = pathParts[1] ?? "";
  const childPath = pathParts.slice(2).map(decodeURIComponent).join("/");
  const movieId = url.searchParams.get("movie") ?? "";
  const expires = Number(url.searchParams.get("expires"));
  const token = url.searchParams.get("token") ?? "";
  const userId = request.headers.get("oai-authenticated-user-id") ?? "";
  if (
    !userId ||
    !assetId ||
    !movieId ||
    !env.PLAYBACK_SIGNING_SECRET ||
    !Number.isSafeInteger(expires) ||
    !(await verifyPlaybackToken(
      {
        userId: `usr_${await sha256(userId)}`,
        movieId,
        assetId,
        expires,
        token,
      },
      env.PLAYBACK_SIGNING_SECRET,
    ))
  )
    return Response.json({ error: "INVALID_PLAYBACK_GRANT" }, { status: 403 });
  const row = await env.DB.prepare(
    "SELECT ma.storage_key, ma.mime_type, rr.territory_mode, rr.territories_json FROM movie_assets ma INNER JOIN movies m ON m.id = ma.movie_id INNER JOIN rights_records rr ON rr.movie_id = m.id WHERE ma.id = ? AND ma.movie_id = ? AND ma.status = 'READY' AND ma.kind IN ('HLS_MANIFEST','SUBTITLE','AUDIO','THUMBNAIL') AND m.state = 'PUBLISHED' AND m.visibility != 'PRIVATE' AND (m.published_at IS NULL OR m.published_at <= CURRENT_TIMESTAMP) AND (m.expires_at IS NULL OR m.expires_at > CURRENT_TIMESTAMP) AND rr.starts_at <= CURRENT_TIMESTAMP AND (rr.expires_at IS NULL OR rr.expires_at > CURRENT_TIMESTAMP) LIMIT 1",
  )
    .bind(assetId, movieId)
    .first<{
      storage_key: string;
      mime_type: string;
      territory_mode: "WORLDWIDE" | "ALLOW" | "DENY";
      territories_json: string;
    }>();
  const countryCode =
    request.headers.get("cf-ipcountry") ??
    request.headers.get("x-viewer-country");
  if (
    !row ||
    !isTerritoryAllowed({
      mode: row.territory_mode,
      territories: parseTerritories(row.territories_json),
      countryCode,
    })
  )
    return Response.json({ error: "MEDIA_NOT_AVAILABLE" }, { status: 404 });
  if (!row.storage_key.startsWith(`private/derived/${movieId}/`))
    return Response.json({ error: "MEDIA_NOT_AVAILABLE" }, { status: 404 });
  const base = row.storage_key.includes("/")
    ? row.storage_key.slice(0, row.storage_key.lastIndexOf("/") + 1)
    : "";
  if (childPath.includes("..") || childPath.includes("\\"))
    return Response.json({ error: "INVALID_MEDIA_PATH" }, { status: 400 });
  const storageKey = childPath ? `${base}${childPath}` : row.storage_key;
  const object = await env.MEDIA.get(storageKey, { range: request.headers });
  if (!object)
    return Response.json({ error: "MEDIA_NOT_FOUND" }, { status: 404 });
  if (storageKey.endsWith(".m3u8")) {
    const manifest = await object.text();
    const query = `movie=${encodeURIComponent(movieId)}&expires=${expires}&token=${token}`;
    const childBase = childPath.includes("/")
      ? childPath.slice(0, childPath.lastIndexOf("/") + 1)
      : "";
    const rewritten = manifest
      .split(/\r?\n/)
      .map((line) =>
        !line || line.startsWith("#")
          ? line
          : `/media-playback/${assetId}/${`${childBase}${line}`.split("/").map(encodeURIComponent).join("/")}?${query}`,
      )
      .join("\n");
    return new Response(rewritten, {
      headers: {
        "content-type": row.mime_type,
        "cache-control": "private, max-age=30",
      },
    });
  }
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set(
    "content-type",
    childPath.endsWith(".m3u8")
      ? "application/vnd.apple.mpegurl"
      : row.mime_type,
  );
  headers.set("etag", object.httpEtag);
  headers.set("cache-control", "private, max-age=60");
  headers.set("accept-ranges", "bytes");
  return new Response(object.body, {
    status: object.range ? 206 : 200,
    headers,
  });
}

async function sha256(value: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  )
    .join("")
    .slice(0, 24);
}

async function hmac(value: string, secret: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  )
    .join("")
    .slice(0, 32);
}

function constantTimeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let result = 0;
  for (let index = 0; index < left.length; index += 1)
    result |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return result === 0;
}

export default worker;
