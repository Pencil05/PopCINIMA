export const allowedVideoMimeTypes = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-matroska",
] as const;
export const allowedSubtitleMimeTypes = [
  "text/vtt",
  "application/x-subrip",
] as const;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024 * 1024;
export const MAX_SUBTITLE_BYTES = 20 * 1024 * 1024;
export const MULTIPART_PART_BYTES = 16 * 1024 * 1024;
export const MAX_PROCESSING_ATTEMPTS = 5;

export type UploadIntent = "ORIGINAL_VIDEO" | "SUBTITLE" | "AUDIO";

export function validateUploadIntent(input: {
  intent: UploadIntent;
  filename: string;
  contentType: string;
  bytes: number;
}) {
  const errors: string[] = [];
  if (
    !input.filename ||
    input.filename.length > 240 ||
    /[\\/\0]/.test(input.filename)
  )
    errors.push("INVALID_FILENAME");
  if (!Number.isSafeInteger(input.bytes) || input.bytes <= 0)
    errors.push("INVALID_SIZE");
  if (input.intent === "ORIGINAL_VIDEO") {
    if (
      !allowedVideoMimeTypes.includes(
        input.contentType as (typeof allowedVideoMimeTypes)[number],
      )
    )
      errors.push("UNSUPPORTED_VIDEO_TYPE");
    if (input.bytes > MAX_VIDEO_BYTES) errors.push("VIDEO_TOO_LARGE");
  }
  if (input.intent === "SUBTITLE") {
    if (
      !allowedSubtitleMimeTypes.includes(
        input.contentType as (typeof allowedSubtitleMimeTypes)[number],
      )
    )
      errors.push("UNSUPPORTED_SUBTITLE_TYPE");
    if (input.bytes > MAX_SUBTITLE_BYTES) errors.push("SUBTITLE_TOO_LARGE");
  }
  if (input.intent === "AUDIO" && !input.contentType.startsWith("audio/"))
    errors.push("UNSUPPORTED_AUDIO_TYPE");
  return errors;
}

export function calculateMultipartPlan(
  bytes: number,
  partSize = MULTIPART_PART_BYTES,
) {
  return { partSizeBytes: partSize, totalParts: Math.ceil(bytes / partSize) };
}

export function safeMediaObjectKey(input: {
  userId: string;
  movieId: string;
  assetId: string;
  extension: string;
}) {
  const safeExtension =
    input.extension
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 8) || "bin";
  return `private/originals/${input.userId}/${input.movieId}/${input.assetId}.${safeExtension}`;
}

export function canRetryProcessing(input: { state: string; attempt: number }) {
  return input.state === "FAILED" && input.attempt < MAX_PROCESSING_ATTEMPTS;
}

const jobTransitions = {
  QUEUED: ["INSPECTING", "CANCELLED"],
  INSPECTING: ["TRANSCODING", "FAILED"],
  TRANSCODING: ["PACKAGING", "FAILED"],
  PACKAGING: ["COMPLETED", "FAILED"],
  COMPLETED: [],
  FAILED: ["QUEUED"],
  CANCELLED: [],
} as const;

export function canTransitionProcessing(
  from: keyof typeof jobTransitions,
  to: string,
) {
  return (jobTransitions[from] as readonly string[]).includes(to);
}

export function renditionLadder(input: { width: number; height: number }) {
  const portrait = input.height > input.width;
  const sourceLongEdge = input.height;
  const candidates = [2160, 1440, 1080, 720, 480, 360];
  return candidates
    .filter((height) => height <= sourceLongEdge)
    .map((height) => ({
      height,
      videoKbps:
        height >= 2160
          ? 14000
          : height >= 1440
            ? 8000
            : height >= 1080
              ? 5000
              : height >= 720
                ? 2800
                : height >= 480
                  ? 1400
                  : 800,
      orientation: portrait ? ("PORTRAIT" as const) : ("LANDSCAPE" as const),
    }));
}
