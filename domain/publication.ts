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
