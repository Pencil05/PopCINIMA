import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  categories,
  collections,
  genres,
  movies,
  people,
  rightsRecords,
  studios,
  tags,
} from "@/db/schema";
import type { CatalogEntityType } from "./validation";

const tables = {
  movies,
  people,
  studios,
  genres,
  tags,
  categories,
  collections,
};

export async function listCatalogEntities(entity: CatalogEntityType) {
  return getDb().select().from(tables[entity]).limit(100);
}

export async function createCatalogEntity(
  entity: CatalogEntityType,
  value: Record<string, unknown>,
  actorId: string,
) {
  const db = getDb();
  if (entity === "movies") {
    const row = {
      id: String(value.id),
      slug: String(value.slug),
      canonicalTitle: String(value.title),
      shortDescription: String(value.shortDescription),
      synopsis: String(value.synopsis),
      state: value.state as typeof movies.$inferInsert.state,
      visibility: value.visibility as typeof movies.$inferInsert.visibility,
      releaseYear: value.releaseYear as number | null,
      runtimeSeconds: value.runtimeSeconds as number | null,
      contentRating: value.contentRating as string | null,
      originalLanguage: value.originalLanguage as string | null,
      backdropUrl: value.image as string | null,
      publishedAt: value.publishedAt as string | null,
      expiresAt: value.expiresAt as string | null,
      uploaderId: actorId,
    };
    const rights =
      value.rightsStart &&
      value.rightsOwner &&
      value.licenseType &&
      value.evidenceReference
        ? {
            id: crypto.randomUUID(),
            movieId: row.id,
            declaredBy: actorId,
            ownerOrLicensor: String(value.rightsOwner),
            licenseType: String(value.licenseType),
            territoryMode: "WORLDWIDE" as const,
            startsAt: String(value.rightsStart),
            expiresAt: value.rightsEnd as string | null,
            evidenceReference: String(value.evidenceReference),
            declarationAcceptedAt: new Date().toISOString(),
          }
        : null;
    if (rights)
      await db.batch([
        db.insert(movies).values(row),
        db.insert(rightsRecords).values(rights),
      ]);
    else await db.insert(movies).values(row);
    return row;
  }
  const row = {
    id: String(value.id),
    slug: String(value.slug),
    name: String(value.name),
    description: String(value.description ?? ""),
  };
  if (entity === "people") {
    const person = {
      id: row.id,
      slug: row.slug,
      name: row.name,
      biography: row.description,
    };
    await db.insert(people).values(person);
    return person;
  }
  if (entity === "studios") {
    await db.insert(studios).values(row);
    return row;
  }
  if (entity === "genres") {
    await db.insert(genres).values(row);
    return row;
  }
  if (entity === "tags") {
    const tag = { id: row.id, slug: row.slug, name: row.name };
    await db.insert(tags).values(tag);
    return tag;
  }
  if (entity === "categories") {
    const category = {
      ...row,
      visibility: value.visibility as "PUBLIC" | "PRIVATE",
    };
    await db.insert(categories).values(category);
    return category;
  }
  const collection = {
    ...row,
    visibility: value.visibility as "PUBLIC" | "PRIVATE",
  };
  await db.insert(collections).values(collection);
  return collection;
}

export async function deleteCatalogEntity(
  entity: CatalogEntityType,
  id: string,
) {
  const table = tables[entity];
  await getDb().delete(table).where(eq(table.id, id));
}

export async function updateCatalogEntity(
  entity: CatalogEntityType,
  id: string,
  value: Record<string, unknown>,
) {
  const db = getDb();
  if (entity === "movies") {
    const changes = {
      slug: String(value.slug),
      canonicalTitle: String(value.title),
      shortDescription: String(value.shortDescription),
      synopsis: String(value.synopsis),
      state: value.state as typeof movies.$inferInsert.state,
      visibility: value.visibility as typeof movies.$inferInsert.visibility,
      releaseYear: value.releaseYear as number | null,
      runtimeSeconds: value.runtimeSeconds as number | null,
      contentRating: value.contentRating as string | null,
      originalLanguage: value.originalLanguage as string | null,
      backdropUrl: value.image as string | null,
      publishedAt: value.publishedAt as string | null,
      expiresAt: value.expiresAt as string | null,
      updatedAt: new Date().toISOString(),
    };
    await db.update(movies).set(changes).where(eq(movies.id, id));
    return { id, ...changes };
  }
  const changes = {
    slug: String(value.slug),
    name: String(value.name),
    updatedAt: new Date().toISOString(),
  };
  if (entity === "people") {
    const person = { ...changes, biography: String(value.description ?? "") };
    await db.update(people).set(person).where(eq(people.id, id));
    return { id, ...person };
  }
  if (entity === "studios") {
    const studio = { ...changes, description: String(value.description ?? "") };
    await db.update(studios).set(studio).where(eq(studios.id, id));
    return { id, ...studio };
  }
  if (entity === "genres") {
    const genre = { ...changes, description: String(value.description ?? "") };
    await db.update(genres).set(genre).where(eq(genres.id, id));
    return { id, ...genre };
  }
  if (entity === "tags") {
    await db.update(tags).set(changes).where(eq(tags.id, id));
    return { id, ...changes };
  }
  const editorial = {
    ...changes,
    description: String(value.description ?? ""),
    visibility: value.visibility as "PUBLIC" | "PRIVATE",
  };
  if (entity === "categories") {
    await db.update(categories).set(editorial).where(eq(categories.id, id));
    return { id, ...editorial };
  }
  await db.update(collections).set(editorial).where(eq(collections.id, id));
  return { id, ...editorial };
}

export async function listPublicDynamicCategories() {
  return getDb()
    .select()
    .from(categories)
    .where(eq(categories.visibility, "PUBLIC"))
    .limit(100);
}

export async function getMovieState(id: string) {
  const [row] = await getDb()
    .select({ state: movies.state })
    .from(movies)
    .where(eq(movies.id, id))
    .limit(1);
  return row?.state ?? null;
}
