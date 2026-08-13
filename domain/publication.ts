export const publicationStates = [
  "DRAFT",
  "UPLOADING",
  "PROCESSING",
  "PENDING_REVIEW",
  "APPROVED",
  "SCHEDULED",
  "PUBLISHED",
  "REJECTED",
  "BLOCKED",
  "EXPIRED",
  "ARCHIVED",
] as const;

export type PublicationState = (typeof publicationStates)[number];

const lifecycleTransitions: Record<
  PublicationState,
  readonly PublicationState[]
> = {
  DRAFT: ["UPLOADING", "PENDING_REVIEW", "ARCHIVED"],
  UPLOADING: ["PROCESSING", "DRAFT", "ARCHIVED"],
  PROCESSING: ["PENDING_REVIEW", "REJECTED", "ARCHIVED"],
  PENDING_REVIEW: ["APPROVED", "REJECTED", "BLOCKED"],
  APPROVED: ["SCHEDULED", "PUBLISHED", "BLOCKED", "ARCHIVED"],
  SCHEDULED: ["PUBLISHED", "BLOCKED", "ARCHIVED"],
  PUBLISHED: ["BLOCKED", "EXPIRED", "ARCHIVED"],
  REJECTED: ["DRAFT", "ARCHIVED"],
  BLOCKED: ["PENDING_REVIEW", "APPROVED", "ARCHIVED"],
  EXPIRED: ["APPROVED", "ARCHIVED"],
  ARCHIVED: ["DRAFT"],
};

export function canTransitionPublication(
  from: PublicationState,
  to: PublicationState,
): boolean {
  return from === to || lifecycleTransitions[from].includes(to);
}

export function validatePublication(input: {
  state: PublicationState;
  visibility: "PUBLIC" | "UNLISTED" | "PRIVATE";
  publishedAt?: Date | null;
  rightsStart?: Date | null;
  rightsEnd?: Date | null;
  evidenceReference?: string | null;
}): string[] {
  const errors: string[] = [];
  if (["APPROVED", "SCHEDULED", "PUBLISHED"].includes(input.state)) {
    if (!input.rightsStart) errors.push("RIGHTS_START_REQUIRED");
    if (!input.evidenceReference?.trim())
      errors.push("RIGHTS_EVIDENCE_REQUIRED");
  }
  if (input.state === "PUBLISHED" && input.visibility === "PRIVATE") {
    errors.push("PUBLISHED_CONTENT_CANNOT_BE_PRIVATE");
  }
  if (input.state === "SCHEDULED" && !input.publishedAt) {
    errors.push("PUBLISH_DATE_REQUIRED");
  }
  if (
    input.rightsStart &&
    input.rightsEnd &&
    input.rightsEnd <= input.rightsStart
  ) {
    errors.push("RIGHTS_END_MUST_FOLLOW_START");
  }
  return errors;
}

export function isPubliclyPlayable(input: {
  state: PublicationState;
  visibility: "PUBLIC" | "UNLISTED" | "PRIVATE";
  rightsStart: Date;
  rightsEnd?: Date | null;
  now: Date;
}): boolean {
  return (
    input.state === "PUBLISHED" &&
    input.visibility !== "PRIVATE" &&
    input.rightsStart <= input.now &&
    (!input.rightsEnd || input.rightsEnd > input.now)
  );
}

export function isPubliclyVisible(input: {
  state: PublicationState;
  visibility: "PUBLIC" | "UNLISTED" | "PRIVATE";
  publishedAt?: Date | null;
  expiresAt?: Date | null;
  rightsStart: Date;
  rightsEnd?: Date | null;
  now: Date;
}): boolean {
  return (
    isPubliclyPlayable(input) &&
    (!input.publishedAt || input.publishedAt <= input.now) &&
    (!input.expiresAt || input.expiresAt > input.now)
  );
}

export function isTerritoryAllowed(input: {
  mode: "WORLDWIDE" | "ALLOW" | "DENY";
  territories: readonly string[];
  countryCode?: string | null;
}): boolean {
  if (input.mode === "WORLDWIDE") return true;
  const country = input.countryCode?.trim().toUpperCase();
  if (!country || !/^[A-Z]{2}$/.test(country)) return false;
  const territories = new Set(
    input.territories.map((value) => value.trim().toUpperCase()),
  );
  return input.mode === "ALLOW"
    ? territories.has(country)
    : !territories.has(country);
}

export function parseTerritories(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}
