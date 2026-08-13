import assert from "node:assert/strict";
import test from "node:test";
import {
  activeMarker,
  normalizeProgress,
  playbackGrantPayload,
  shouldPersistProgress,
} from "../domain/playback.ts";
import {
  createPlaybackToken,
  verifyPlaybackToken,
} from "../lib/playback/token.ts";

test("watch progress is bounded and completion is deterministic", () => {
  assert.deepEqual(
    normalizeProgress({ positionSeconds: 48.9, durationSeconds: 100 }),
    { positionSeconds: 48, durationSeconds: 100, completed: false },
  );
  assert.deepEqual(
    normalizeProgress({ positionSeconds: 96, durationSeconds: 100 }),
    { positionSeconds: 100, durationSeconds: 100, completed: true },
  );
  assert.deepEqual(
    normalizeProgress({ positionSeconds: -5, durationSeconds: 100 }),
    { positionSeconds: 0, durationSeconds: 100, completed: false },
  );
});

test("progress writes are throttled by time or meaningful movement", () => {
  assert.equal(
    shouldPersistProgress({
      previousSeconds: 10,
      currentSeconds: 20,
      elapsedMs: 1000,
    }),
    false,
  );
  assert.equal(
    shouldPersistProgress({
      previousSeconds: 10,
      currentSeconds: 25,
      elapsedMs: 1000,
    }),
    true,
  );
  assert.equal(
    shouldPersistProgress({
      previousSeconds: 10,
      currentSeconds: 11,
      elapsedMs: 15000,
    }),
    true,
  );
});

test("skip markers activate only inside their configured windows", () => {
  const markers = [{ kind: "INTRO", startSeconds: 0, endSeconds: 12 }];
  assert.equal(activeMarker(markers, 5)?.kind, "INTRO");
  assert.equal(activeMarker(markers, 12), null);
});

test("playback grants are signed, scoped, and expire", async () => {
  const secret = "test-only-secret";
  const grant = {
    userId: "usr_1",
    movieId: "mov_1",
    assetId: "ast_1",
    expires: Math.floor(Date.now() / 1000) + 60,
  };
  const token = await createPlaybackToken(grant, secret);
  assert.equal(await verifyPlaybackToken({ ...grant, token }, secret), true);
  assert.equal(
    await verifyPlaybackToken({ ...grant, assetId: "ast_2", token }, secret),
    false,
  );
  assert.equal(
    await verifyPlaybackToken({ ...grant, expires: 1, token }, secret),
    false,
  );
  assert.equal(
    playbackGrantPayload(grant),
    `${grant.userId}:${grant.movieId}:${grant.assetId}:${grant.expires}`,
  );
});
