import {
  publicationStates,
  validatePublication,
  type PublicationState,
} from "@/domain/publication";

export const catalogEntityTypes = [
  "movies",
  "people",
  "studios",
  "genres",
  "tags",
  "categories",
  "collections",
] as const;
export type CatalogEntityType = (typeof catalogEntityTypes)[number];

export function isCatalogEntityType(
  value: unknown,
): value is CatalogEntityType {
  return (
    typeof value === "string" &&
    catalogEntityTypes.includes(value as CatalogEntityType)
  );
}

function text(value: unknown, field: string, max = 200): string {
  if (typeof value !== "string" || !value.trim() || value.length > max)
    throw new CatalogValidationError(
      `${field} must contain 1-${max} characters`,
    );
  return value.trim();
}

export function slug(value: unknown): string {
  const result = text(value, "slug", 100).toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(result))
    throw new CatalogValidationError(
      "slug must use lowercase letters, numbers, and single hyphens",
    );
  return result;
}

export function validateCatalogInput(
  entity: CatalogEntityType,
  input: unknown,
): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new CatalogValidationError("JSON object required");
  const source = input as Record<string, unknown>;
  const base = {
    id:
      typeof source.id === "string" && source.id
        ? source.id
        : crypto.randomUUID(),
    slug: slug(source.slug),
    name: text(
      source.name ?? source.title,
      entity === "movies" ? "title" : "name",
    ),
  };
  if (entity !== "movies")
    return {
      ...base,
      description:
        typeof source.description === "string"
          ? source.description.slice(0, 5000)
          : "",
      visibility: source.visibility === "PUBLIC" ? "PUBLIC" : "PRIVATE",
    };
  const state = publicationStates.includes(source.state as PublicationState)
    ? (source.state as PublicationState)
    : "DRAFT";
  const visibility =
    source.visibility === "PUBLIC" || source.visibility === "UNLISTED"
      ? source.visibility
      : "PRIVATE";
  const errors = validatePublication({
    state,
    visibility,
    publishedAt: source.publishedAt
      ? new Date(String(source.publishedAt))
      : null,
    rightsStart: source.rightsStart
      ? new Date(String(source.rightsStart))
      : null,
    rightsEnd: source.rightsEnd ? new Date(String(source.rightsEnd)) : null,
    evidenceReference:
      typeof source.evidenceReference === "string"
        ? source.evidenceReference
        : null,
  });
  if (errors.length) throw new CatalogValidationError(errors.join(", "));
  return {
    ...base,
    title: base.name,
    shortDescription:
      typeof source.shortDescription === "string"
        ? source.shortDescription.slice(0, 500)
        : "",
    synopsis:
      typeof source.synopsis === "string"
        ? source.synopsis.slice(0, 10000)
        : "",
    state,
    visibility,
    releaseYear: Number.isInteger(source.releaseYear)
      ? source.releaseYear
      : null,
    runtimeSeconds: Number.isInteger(source.runtimeMinutes)
      ? Number(source.runtimeMinutes) * 60
      : null,
    contentRating:
      typeof source.contentRating === "string"
        ? source.contentRating.slice(0, 20)
        : null,
    originalLanguage:
      typeof source.originalLanguage === "string"
        ? source.originalLanguage.slice(0, 60)
        : null,
    image:
      typeof source.image === "string" && source.image.startsWith("/images/")
        ? source.image
        : null,
    publishedAt:
      typeof source.publishedAt === "string" ? source.publishedAt : null,
    expiresAt: typeof source.expiresAt === "string" ? source.expiresAt : null,
    rightsStart:
      typeof source.rightsStart === "string" ? source.rightsStart : null,
    rightsEnd: typeof source.rightsEnd === "string" ? source.rightsEnd : null,
    rightsOwner:
      typeof source.rightsOwner === "string"
        ? source.rightsOwner.slice(0, 200)
        : null,
    licenseType:
      typeof source.licenseType === "string"
        ? source.licenseType.slice(0, 100)
        : null,
    evidenceReference:
      typeof source.evidenceReference === "string"
        ? source.evidenceReference.slice(0, 500)
        : null,
  };
}

export class CatalogValidationError extends Error {}
