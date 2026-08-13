import type { AuthenticatedIdentity } from "./types";

const USER_ID_HEADER = "oai-authenticated-user-id";
const USER_EMAIL_HEADER = "oai-authenticated-user-email";
const USER_FULL_NAME_HEADER = "oai-authenticated-user-full-name";
const USER_FULL_NAME_ENCODING_HEADER =
  "oai-authenticated-user-full-name-encoding";

export async function getAuthenticatedIdentity(): Promise<AuthenticatedIdentity | null> {
  const { headers } = await import("next/headers");
  const requestHeaders = await headers();
  return identityFromHeaders(requestHeaders);
}

export function identityFromHeaders(
  requestHeaders: Headers,
): AuthenticatedIdentity | null {
  const subject = requestHeaders.get(USER_ID_HEADER);
  const email = requestHeaders.get(USER_EMAIL_HEADER)?.trim().toLowerCase();
  if (!subject || !email) return null;

  const encodedName = requestHeaders.get(USER_FULL_NAME_HEADER);
  const fullName =
    encodedName &&
    requestHeaders.get(USER_FULL_NAME_ENCODING_HEADER) ===
      "percent-encoded-utf-8"
      ? safeDecode(encodedName)
      : null;

  return { subject, email, displayName: fullName?.trim() || email };
}

function safeDecode(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}
