import { env } from "cloudflare:workers";
import type { MediaStorage, UploadPart } from "@/lib/ports/media";

type Multipart = Awaited<ReturnType<R2Bucket["createMultipartUpload"]>>;

export class R2MediaStorage implements MediaStorage {
  async createMultipartUpload(input: {
    objectKey: string;
    contentType: string;
    bytes: number;
  }) {
    const upload = await env.MEDIA.createMultipartUpload(input.objectKey, {
      httpMetadata: { contentType: input.contentType },
      customMetadata: { declaredBytes: String(input.bytes) },
    });
    return { uploadId: upload.uploadId };
  }
  async signUploadPart(input: {
    objectKey: string;
    uploadId: string;
    partNumber: number;
    expiresInSeconds: number;
  }) {
    const origin = process.env.APP_URL ?? "http://localhost:3000";
    const secret = env.MEDIA_UPLOAD_SIGNING_SECRET;
    if (!secret)
      throw new Error("MEDIA_UPLOAD_SIGNING_SECRET is not configured");
    const expires = Math.floor(Date.now() / 1000) + input.expiresInSeconds;
    const payload = `${input.objectKey}:${input.uploadId}:${input.partNumber}:${expires}`;
    const token = await sign(payload, secret);
    return new URL(
      `/media-upload/parts?key=${encodeURIComponent(input.objectKey)}&upload_id=${encodeURIComponent(input.uploadId)}&part=${input.partNumber}&expires=${expires}&token=${token}`,
      origin,
    );
  }
  async completeMultipartUpload(input: {
    objectKey: string;
    uploadId: string;
    parts: UploadPart[];
  }) {
    const upload: Multipart = env.MEDIA.resumeMultipartUpload(
      input.objectKey,
      input.uploadId,
    );
    await upload.complete(input.parts);
  }
  async createPlaybackUrl(
    objectKey: string,
    expiresInSeconds: number,
  ): Promise<URL> {
    void objectKey;
    void expiresInSeconds;
    throw new Error("Playback grants require user, movie, and asset context");
  }
}

async function sign(value: string, secret: string) {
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
