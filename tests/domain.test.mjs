import assert from "node:assert/strict";
import test from "node:test";
import { hasPermission } from "../domain/access-control.ts";
import { isPubliclyPlayable } from "../domain/publication.ts";

test("RBAC grants only explicit role permissions", () => {
  assert.equal(hasPermission(["UPLOADER"], "upload:create"), true);
  assert.equal(hasPermission(["UPLOADER"], "moderation:manage"), false);
  assert.equal(hasPermission(["SUPER_ADMIN"], "settings:manage"), true);
});

test("publication requires a live rights window", () => {
  const now = new Date("2026-08-13T12:00:00Z");
  const base = {
    state: "PUBLISHED",
    visibility: "PUBLIC",
    rightsStart: new Date("2026-08-01T00:00:00Z"),
    now,
  };
  assert.equal(isPubliclyPlayable(base), true);
  assert.equal(isPubliclyPlayable({ ...base, state: "BLOCKED" }), false);
  assert.equal(
    isPubliclyPlayable({
      ...base,
      rightsEnd: new Date("2026-08-13T11:59:59Z"),
    }),
    false,
  );
  assert.equal(isPubliclyPlayable({ ...base, visibility: "PRIVATE" }), false);
});
