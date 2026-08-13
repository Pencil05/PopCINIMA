export function normalizeProgress(input: {
  positionSeconds: number;
  durationSeconds: number;
}) {
  const duration = Number.isFinite(input.durationSeconds)
    ? Math.max(0, Math.floor(input.durationSeconds))
    : 0;
  const position = Number.isFinite(input.positionSeconds)
    ? Math.min(
        duration || Number.MAX_SAFE_INTEGER,
        Math.max(0, Math.floor(input.positionSeconds)),
      )
    : 0;
  const completed =
    duration > 0 && (position >= duration - 30 || position / duration >= 0.95);
  return {
    positionSeconds: completed ? duration : position,
    durationSeconds: duration,
    completed,
  };
}

export function shouldPersistProgress(input: {
  previousSeconds: number;
  currentSeconds: number;
  elapsedMs: number;
}) {
  return (
    Math.abs(input.currentSeconds - input.previousSeconds) >= 15 ||
    input.elapsedMs >= 15000
  );
}

export function activeMarker<
  T extends { startSeconds: number; endSeconds: number },
>(markers: readonly T[], positionSeconds: number): T | null {
  return (
    markers.find(
      (marker) =>
        positionSeconds >= marker.startSeconds &&
        positionSeconds < marker.endSeconds,
    ) ?? null
  );
}

export function playbackGrantPayload(input: {
  userId: string;
  movieId: string;
  assetId: string;
  expires: number;
}) {
  return `${input.userId}:${input.movieId}:${input.assetId}:${input.expires}`;
}
