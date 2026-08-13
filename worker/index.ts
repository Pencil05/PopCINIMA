/** Cloudflare Worker entry point for the vinext-starter template. */
import {
  handleImageOptimization,
  DEFAULT_DEVICE_SIZES,
  DEFAULT_IMAGE_SIZES,
} from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  MEDIA: R2Bucket;
  MEDIA_UPLOAD_SIGNING_SECRET?: string;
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
      return handleDirectPartUpload(request, env);
    }

    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return handleImageOptimization(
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
      );
    }

    return handler.fetch(request, env, ctx);
  },
};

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
