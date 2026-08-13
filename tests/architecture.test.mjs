import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("declares durable data and private media bindings", async () => {
  const config = JSON.parse(
    await readFile(new URL("../.openai/hosting.json", import.meta.url), "utf8"),
  );
  assert.equal(config.d1, "DB");
  assert.equal(config.r2, "MEDIA");
  assert.match(config.project_id, /^appgprj_/);
});

test("keeps environment examples free of secret values", async () => {
  const env = await readFile(
    new URL("../.env.example", import.meta.url),
    "utf8",
  );
  for (const line of env.split(/\r?\n/)) {
    if (!line || line.startsWith("#") || line.startsWith("APP_URL=")) continue;
    assert.match(line, /^[A-Z][A-Z0-9_]*=$/);
  }
});

test("production worker applies baseline response security headers", async () => {
  const worker = await readFile(
    new URL("../worker/index.ts", import.meta.url),
    "utf8",
  );
  for (const header of [
    "x-content-type-options",
    "content-security-policy",
    "x-frame-options",
    "permissions-policy",
    "referrer-policy",
  ])
    assert.match(worker, new RegExp(header));
});
