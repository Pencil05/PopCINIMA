import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("declares durable data and private media bindings", async () => {
  const config = JSON.parse(
    await readFile(new URL("../.openai/hosting.json", import.meta.url), "utf8"),
  );
  assert.deepEqual(config, { d1: "DB", r2: "MEDIA" });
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
