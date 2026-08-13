import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import test, { after, before } from "node:test";

const port = 4399;
const origin = `http://localhost:${port}`;
let server;

before(async () => {
  server = spawn(
    process.execPath,
    ["node_modules/vinext/dist/cli.js", "dev", "--port", String(port)],
    { cwd: new URL("..", import.meta.url), stdio: "ignore", windowsHide: true },
  );
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(origin);
      if (response.ok) return;
    } catch {
      // The server is still starting; retry within the bounded loop.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("E2E_SERVER_DID_NOT_START");
});

after(() => server?.kill());

test("E2E browse, search, playback, report, and RBAC smoke", async () => {
  const identity = {
    "oai-authenticated-user-id": "phase9-e2e-user",
    "oai-authenticated-user-email": "phase9-e2e@example.com",
    "x-viewer-country": "TH",
  };
  const home = await fetch(origin);
  assert.equal(home.status, 200);
  assert.match(await home.text(), /PopMovie/i);
  assert.equal(home.headers.get("x-content-type-options"), "nosniff");
  assert.equal(home.headers.get("x-frame-options"), "DENY");

  const search = await fetch(`${origin}/api/discovery/search?q=after`, {
    headers: identity,
  });
  assert.equal(search.status, 200);
  assert.ok(((await search.json()).movies ?? []).length > 0);

  const playback = await fetch(`${origin}/api/playback/afterlight`, {
    headers: identity,
  });
  assert.equal(playback.status, 200);

  const report = await fetch(`${origin}/api/reports`, {
    method: "POST",
    headers: { ...identity, "content-type": "application/json" },
    body: JSON.stringify({
      movieSlug: "afterlight",
      category: "PLAYBACK_TECHNICAL",
      description: "Automated smoke report for the production readiness path.",
    }),
  });
  assert.equal(report.status, 201);

  const moderation = await fetch(`${origin}/api/moderation`, {
    headers: identity,
  });
  assert.equal(moderation.status, 403);
});

test("E2E request body limit rejects oversized reports", async () => {
  const response = await fetch(`${origin}/api/reports`, {
    method: "POST",
    headers: {
      "oai-authenticated-user-id": "phase9-body-user",
      "oai-authenticated-user-email": "phase9-body@example.com",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      movieSlug: "afterlight",
      category: "OTHER",
      description: "x".repeat(5000),
    }),
  });
  assert.equal(response.status, 413);
});
