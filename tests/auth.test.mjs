import assert from "node:assert/strict";
import test from "node:test";
import { getBootstrapRoles } from "../lib/auth/bootstrap.ts";
import { identityFromHeaders } from "../lib/auth/identity.ts";

test("identity adapter fails closed without both trusted identity headers", () => {
  assert.equal(identityFromHeaders(new Headers()), null);
  assert.equal(
    identityFromHeaders(
      new Headers({ "oai-authenticated-user-id": "subject" }),
    ),
    null,
  );
});

test("identity adapter normalizes email and safely decodes display name", () => {
  const identity = identityFromHeaders(
    new Headers({
      "oai-authenticated-user-id": "subject-1",
      "oai-authenticated-user-email": " Viewer@Example.COM ",
      "oai-authenticated-user-full-name": "Ari%20Rivera",
      "oai-authenticated-user-full-name-encoding": "percent-encoded-utf-8",
    }),
  );
  assert.deepEqual(identity, {
    subject: "subject-1",
    email: "viewer@example.com",
    displayName: "Ari Rivera",
  });
});

test("bootstrap roles use exact normalized allowlist membership", () => {
  const environment = {
    BOOTSTRAP_UPLOADER_EMAILS: "creator@example.com",
    BOOTSTRAP_MODERATOR_EMAILS: "mod@example.com",
    BOOTSTRAP_ADMIN_EMAILS: "admin@example.com",
  };
  assert.deepEqual(getBootstrapRoles("creator@example.com", environment), [
    "USER",
    "UPLOADER",
  ]);
  assert.deepEqual(getBootstrapRoles("notadmin@example.com", environment), [
    "USER",
  ]);
  assert.deepEqual(getBootstrapRoles(" ADMIN@example.com ", environment), [
    "USER",
    "ADMIN",
  ]);
});
