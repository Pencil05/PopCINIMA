import assert from "node:assert/strict";
import test from "node:test";
import { authorize, hasPermission } from "../domain/access-control.ts";
import { canTransitionPublication, isPubliclyPlayable, isPubliclyVisible, validatePublication } from "../domain/publication.ts";

test("RBAC grants only explicit role permissions", () => {
  assert.equal(hasPermission(["UPLOADER"], "upload:create"), true);
  assert.equal(hasPermission(["UPLOADER"], "moderation:manage"), false);
  assert.equal(hasPermission(["SUPER_ADMIN"], "settings:manage"), true);
});

test("authorization rejects unauthenticated, suspended, and insufficient roles", () => {
  assert.deepEqual(
    authorize({
      authenticated: false,
      status: "ACTIVE",
      roles: ["GUEST"],
      permission: "users:manage",
    }),
    { allowed: false, permission: "users:manage", reason: "UNAUTHENTICATED" },
  );
  assert.deepEqual(
    authorize({
      authenticated: true,
      status: "SUSPENDED",
      roles: ["ADMIN"],
      permission: "users:manage",
    }),
    { allowed: false, permission: "users:manage", reason: "SUSPENDED" },
  );
  assert.deepEqual(
    authorize({
      authenticated: true,
      status: "ACTIVE",
      roles: ["USER"],
      permission: "users:manage",
    }),
    { allowed: false, permission: "users:manage", reason: "FORBIDDEN" },
  );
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

test("public catalog rejects future, expired, blocked, and private records", () => {
  const now = new Date("2026-08-13T12:00:00Z");
  const base = { state: "PUBLISHED", visibility: "PUBLIC", publishedAt: new Date("2026-08-01T00:00:00Z"), expiresAt: null, rightsStart: new Date("2026-01-01T00:00:00Z"), rightsEnd: new Date("2027-01-01T00:00:00Z"), now };
  assert.equal(isPubliclyVisible(base), true);
  assert.equal(isPubliclyVisible({ ...base, publishedAt: new Date("2026-09-01T00:00:00Z") }), false);
  assert.equal(isPubliclyVisible({ ...base, expiresAt: new Date("2026-08-01T00:00:00Z") }), false);
  assert.equal(isPubliclyVisible({ ...base, state: "BLOCKED" }), false);
});

test("catalog lifecycle rejects unsafe transitions and incomplete rights", () => {
  assert.equal(canTransitionPublication("DRAFT", "PUBLISHED"), false);
  assert.equal(canTransitionPublication("APPROVED", "PUBLISHED"), true);
  assert.deepEqual(validatePublication({ state: "PUBLISHED", visibility: "PUBLIC" }), ["RIGHTS_START_REQUIRED", "RIGHTS_EVIDENCE_REQUIRED"]);
  assert.deepEqual(validatePublication({ state: "SCHEDULED", visibility: "PUBLIC", rightsStart: new Date("2026-01-01"), evidenceReference: "LICENSE-1" }), ["PUBLISH_DATE_REQUIRED"]);
});
