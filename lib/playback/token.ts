import { playbackGrantPayload } from "@/domain/playback";

export async function createPlaybackToken(
  input: { userId: string; movieId: string; assetId: string; expires: number },
  configuredSecret?: string,
) {
  const secret = configuredSecret ?? process.env.PLAYBACK_SIGNING_SECRET;
  if (!secret) throw new Error("PLAYBACK_SIGNING_SECRET is not configured");
  return hmac(playbackGrantPayload(input), secret);
}

export async function verifyPlaybackToken(
  input: {
    userId: string;
    movieId: string;
    assetId: string;
    expires: number;
    token: string;
  },
  configuredSecret?: string,
) {
  const secret = configuredSecret ?? process.env.PLAYBACK_SIGNING_SECRET;
  if (!secret || input.expires < Math.floor(Date.now() / 1000)) return false;
  const expected = await hmac(playbackGrantPayload(input), secret);
  return constantTimeEqual(input.token, expected);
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
    .slice(0, 40);
}

function constantTimeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let result = 0;
  for (let index = 0; index < left.length; index += 1)
    result |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return result === 0;
}
