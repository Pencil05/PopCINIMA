#!/usr/bin/env node
/** Local/CI media worker. Production can use the same claim/callback protocol with a managed adapter. */
import { mkdir, mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const exec = promisify(execFile);
const api = process.env.MEDIA_WORKER_API;
const secret = process.env.PROCESSING_WORKER_SECRET;
const bucket = process.env.MEDIA_WORKER_BUCKET || "popmovie-local";
const config =
  process.env.MEDIA_WORKER_WRANGLER_CONFIG || "wrangler.local.jsonc";
if (!api || !secret)
  throw new Error("MEDIA_WORKER_API and PROCESSING_WORKER_SECRET are required");
const headers = {
  authorization: `Bearer ${secret}`,
  "x-processing-worker-id":
    process.env.MEDIA_WORKER_ID || `local-${process.pid}`,
  "content-type": "application/json",
};
const run = (file, args) =>
  exec(file, args, { windowsHide: true, maxBuffer: 2 * 1024 * 1024 });
const storageFlags =
  process.env.MEDIA_WORKER_LOCAL === "true"
    ? ["--local", "--config", config]
    : ["--config", config];
const wrangler = (args) =>
  run(
    process.platform === "win32"
      ? "node_modules/.bin/wrangler.cmd"
      : "node_modules/.bin/wrangler",
    args,
  );
async function callback(body) {
  const r = await fetch(`${api}/api/internal/media/jobs`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`callback ${r.status}: ${await r.text()}`);
  return r.json();
}
async function main() {
  const claim = await fetch(`${api}/api/internal/media/claim`, {
    method: "POST",
    headers,
  });
  if (claim.status === 204) return console.log("No queued media jobs.");
  if (!claim.ok) throw new Error(await claim.text());
  const { job } = await claim.json();
  const dir = await mkdtemp(join(tmpdir(), "popmovie-media-"));
  const source = join(dir, "source.bin"),
    out = join(dir, "hls"),
    thumb = join(dir, "thumbnail.jpg");
  try {
    await wrangler([
      "r2",
      "object",
      "get",
      `${bucket}/${job.source.storageKey}`,
      "--file",
      source,
      ...storageFlags,
    ]);
    const probe = JSON.parse(
      (
        await run("ffprobe", [
          "-v",
          "error",
          "-show_format",
          "-show_streams",
          "-of",
          "json",
          source,
        ])
      ).stdout,
    );
    const video = probe.streams?.find((s) => s.codec_type === "video"),
      audio = probe.streams?.find((s) => s.codec_type === "audio");
    const size = (await stat(source)).size;
    if (!video || !audio || !Number(probe.format?.duration) || size <= 0)
      throw new Error(
        "INVALID_MEDIA: expected readable video and audio streams",
      );
    await callback({
      id: job.id,
      state: "TRANSCODING",
      providerJobId: `ffmpeg:${job.id}`,
    });
    await mkdir(out, { recursive: true });
    await run("ffmpeg", [
      "-y",
      "-i",
      source,
      "-map",
      "0:v:0",
      "-map",
      "0:a:0",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-g",
      "48",
      "-sc_threshold",
      "0",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-f",
      "hls",
      "-hls_time",
      "4",
      "-hls_playlist_type",
      "vod",
      "-hls_segment_filename",
      join(out, "segment_%03d.ts"),
      join(out, "master.m3u8"),
    ]);
    await run("ffmpeg", [
      "-y",
      "-ss",
      "00:00:01",
      "-i",
      source,
      "-frames:v",
      "1",
      "-q:v",
      "3",
      thumb,
    ]);
    await callback({ id: job.id, state: "PACKAGING" });
    const assets = [];
    for (const name of [
      "master.m3u8",
      ...Array.from(
        { length: 100 },
        (_, i) => `segment_${String(i).padStart(3, "0")}.ts`,
      ),
    ]) {
      try {
        const file = join(out, name);
        const bytes = (await stat(file)).size;
        const key = `private/derived/${job.movieId}/${job.id}/${name}`;
        await wrangler([
          "r2",
          "object",
          "put",
          `${bucket}/${key}`,
          "--file",
          file,
          ...storageFlags,
        ]);
        if (name === "master.m3u8")
          assets.push({
            kind: "HLS_MANIFEST",
            storageKey: key,
            mimeType: "application/vnd.apple.mpegurl",
            bytes,
          });
      } catch {
        if (name === "master.m3u8") throw new Error("HLS master missing");
        break;
      }
    }
    const thumbBytes = (await stat(thumb)).size,
      thumbKey = `private/derived/${job.movieId}/${job.id}/thumbnail.jpg`;
    await wrangler([
      "r2",
      "object",
      "put",
      `${bucket}/${thumbKey}`,
      "--file",
      thumb,
      ...storageFlags,
    ]);
    assets.push({
      kind: "THUMBNAIL",
      storageKey: thumbKey,
      mimeType: "image/jpeg",
      bytes: thumbBytes,
    });
    await callback({ id: job.id, state: "COMPLETED", assets });
    console.log(
      `Processed ${job.id}: ${video.codec_name}/${audio.codec_name}, ${size} bytes`,
    );
  } catch (error) {
    await callback({
      id: job.id,
      state: "FAILED",
      errorCode: "PROCESSING_FAILED",
      errorMessage: error instanceof Error ? error.message : String(error),
    }).catch(() => {});
    throw error;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
await main();
