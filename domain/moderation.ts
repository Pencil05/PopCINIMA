export const reportCategories = [
  "COPYRIGHT",
  "INAPPROPRIATE",
  "INCORRECT_METADATA",
  "PLAYBACK_TECHNICAL",
  "OTHER",
] as const;

export type ReportCategory = (typeof reportCategories)[number];

export function validateContentReport(input: {
  movieSlug?: unknown;
  category?: unknown;
  description?: unknown;
}): string[] {
  const errors: string[] = [];
  if (
    typeof input.movieSlug !== "string" ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.movieSlug)
  )
    errors.push("INVALID_MOVIE_SLUG");
  if (!reportCategories.includes(input.category as ReportCategory))
    errors.push("INVALID_REPORT_CATEGORY");
  const length =
    typeof input.description === "string" ? input.description.trim().length : 0;
  if (length < 20 || length > 2000)
    errors.push("DESCRIPTION_MUST_BE_20_TO_2000_CHARACTERS");
  return errors;
}

export function reportCaseType(category: ReportCategory) {
  if (category === "COPYRIGHT") return "TAKEDOWN" as const;
  if (category === "PLAYBACK_TECHNICAL") return "TECHNICAL" as const;
  return "CONTENT" as const;
}

export function restorePublicationState(value: string | null) {
  return value === "PUBLISHED" || value === "SCHEDULED" || value === "APPROVED"
    ? value
    : "PENDING_REVIEW";
}

export function requiresExplicitConfirmation(action: string) {
  return action === "SUSPEND" || action === "RESTORE";
}
