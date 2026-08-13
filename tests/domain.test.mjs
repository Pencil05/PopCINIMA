import assert from "node:assert/strict";
import test from "node:test";
import { authorize, hasPermission } from "../domain/access-control.ts";
import {
  canTransitionPublication,
  isPubliclyPlayable,
  isPubliclyVisible,
  isTerritoryAllowed,
  parseTerritories,
  validatePublication,
} from "../domain/publication.ts";
import {
  reportCaseType,
  requiresExplicitConfirmation,
  restorePublicationState,
  validateContentReport,
} from "../domain/moderation.ts";
import {
  rateLimitWindow,
  requestBodyWithinLimit,
  uploadQuotaAvailable,
} from "../domain/production-readiness.ts";
import {
  calculateMultipartPlan,
  canRetryProcessing,
  canTransitionProcessing,
  renditionLadder,
  safeMediaObjectKey,
  validateUploadIntent,
} from "../domain/media-ingestion.ts";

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
  const base = {
    state: "PUBLISHED",
    visibility: "PUBLIC",
    publishedAt: new Date("2026-08-01T00:00:00Z"),
    expiresAt: null,
    rightsStart: new Date("2026-01-01T00:00:00Z"),
    rightsEnd: new Date("2027-01-01T00:00:00Z"),
    now,
  };
  assert.equal(isPubliclyVisible(base), true);
  assert.equal(
    isPubliclyVisible({
      ...base,
      publishedAt: new Date("2026-09-01T00:00:00Z"),
    }),
    false,
  );
  assert.equal(
    isPubliclyVisible({ ...base, expiresAt: new Date("2026-08-01T00:00:00Z") }),
    false,
  );
  assert.equal(isPubliclyVisible({ ...base, state: "BLOCKED" }), false);
});

test("catalog lifecycle rejects unsafe transitions and incomplete rights", () => {
  assert.equal(canTransitionPublication("DRAFT", "PUBLISHED"), false);
  assert.equal(canTransitionPublication("APPROVED", "PUBLISHED"), true);
  assert.deepEqual(
    validatePublication({ state: "PUBLISHED", visibility: "PUBLIC" }),
    ["RIGHTS_START_REQUIRED", "RIGHTS_EVIDENCE_REQUIRED"],
  );
  assert.deepEqual(
    validatePublication({
      state: "SCHEDULED",
      visibility: "PUBLIC",
      rightsStart: new Date("2026-01-01"),
      evidenceReference: "LICENSE-1",
    }),
    ["PUBLISH_DATE_REQUIRED"],
  );
});

test("territory rules fail closed when location is missing", () => {
  assert.equal(
    isTerritoryAllowed({
      mode: "WORLDWIDE",
      territories: [],
      countryCode: null,
    }),
    true,
  );
  assert.equal(
    isTerritoryAllowed({
      mode: "ALLOW",
      territories: ["TH", "JP"],
      countryCode: "th",
    }),
    true,
  );
  assert.equal(
    isTerritoryAllowed({
      mode: "ALLOW",
      territories: ["TH"],
      countryCode: null,
    }),
    false,
  );
  assert.equal(
    isTerritoryAllowed({
      mode: "DENY",
      territories: ["US"],
      countryCode: "US",
    }),
    false,
  );
  assert.deepEqual(parseTerritories('["TH", 7, "JP"]'), ["TH", "JP"]);
  assert.deepEqual(parseTerritories("not-json"), []);
});

test("moderation validates reports and safety-critical actions", () => {
  assert.deepEqual(
    validateContentReport({
      movieSlug: "afterlight",
      category: "COPYRIGHT",
      description: "A detailed copyright report with evidence.",
    }),
    [],
  );
  assert.deepEqual(
    validateContentReport({
      movieSlug: "Bad Slug",
      category: "NOPE",
      description: "short",
    }),
    [
      "INVALID_MOVIE_SLUG",
      "INVALID_REPORT_CATEGORY",
      "DESCRIPTION_MUST_BE_20_TO_2000_CHARACTERS",
    ],
  );
  assert.equal(reportCaseType("COPYRIGHT"), "TAKEDOWN");
  assert.equal(restorePublicationState("PUBLISHED"), "PUBLISHED");
  assert.equal(restorePublicationState("DRAFT"), "PENDING_REVIEW");
  assert.equal(requiresExplicitConfirmation("SUSPEND"), true);
  assert.equal(requiresExplicitConfirmation("RESOLVE"), false);
});

test("production safety limits are deterministic and fail closed", () => {
  assert.deepEqual(rateLimitWindow(new Date("2026-08-13T12:00:30Z"), 60), {
    startedAt: "2026-08-13T12:00:00.000Z",
    expiresAt: "2026-08-13T12:01:00.000Z",
    retryAfterSeconds: 30,
  });
  assert.equal(requestBodyWithinLimit("100", 100, 100), true);
  assert.equal(requestBodyWithinLimit("101", 0, 100), false);
  assert.equal(requestBodyWithinLimit(null, 101, 100), false);
  assert.equal(
    uploadQuotaAvailable({
      activeSessions: 9,
      activeBytes: 90,
      requestedBytes: 10,
      maxBytes: 100,
    }),
    true,
  );
  assert.equal(
    uploadQuotaAvailable({
      activeSessions: 10,
      activeBytes: 0,
      requestedBytes: 1,
    }),
    false,
  );
});

test("media ingestion validates type, size, multipart plan, and safe object keys", () => {
  assert.deepEqual(
    validateUploadIntent({
      intent: "ORIGINAL_VIDEO",
      filename: "film.mp4",
      contentType: "video/mp4",
      bytes: 33 * 1024 * 1024,
    }),
    [],
  );
  assert.deepEqual(
    validateUploadIntent({
      intent: "ORIGINAL_VIDEO",
      filename: "../film.exe",
      contentType: "application/x-msdownload",
      bytes: 10,
    }),
    ["INVALID_FILENAME", "UNSUPPORTED_VIDEO_TYPE"],
  );
  assert.deepEqual(calculateMultipartPlan(33 * 1024 * 1024), {
    partSizeBytes: 16 * 1024 * 1024,
    totalParts: 3,
  });
  assert.equal(
    safeMediaObjectKey({
      userId: "u1",
      movieId: "m1",
      assetId: "a1",
      extension: "MP4.exe",
    }),
    "private/originals/u1/m1/a1.mp4exe",
  );
});

test("processing retries are bounded and rendition ladders never upscale", () => {
  assert.equal(canRetryProcessing({ state: "FAILED", attempt: 4 }), true);
  assert.equal(canRetryProcessing({ state: "FAILED", attempt: 5 }), false);
  assert.equal(canTransitionProcessing("INSPECTING", "TRANSCODING"), true);
  assert.equal(canTransitionProcessing("COMPLETED", "QUEUED"), false);
  assert.deepEqual(
    renditionLadder({ width: 1280, height: 720 }).map((item) => item.height),
    [720, 480, 360],
  );
  assert.deepEqual(renditionLadder({ width: 720, height: 1280 })[0], {
    height: 1080,
    videoKbps: 5000,
    orientation: "PORTRAIT",
  });
});
