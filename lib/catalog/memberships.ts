import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  categories,
  movieCategories,
  movies,
  rightsRecords,
} from "@/db/schema";
import {
  isPubliclyVisible,
  isTerritoryAllowed,
  parseTerritories,
} from "@/domain/publication";
import type { CatalogMovie } from "./types";

export async function upsertCategoryMembership(input: {
  categoryId: string;
  movieId: string;
  sortOrder: number;
  status: "DRAFT" | "PUBLISHED";
  startsAt?: string | null;
  endsAt?: string | null;
}) {
  await getDb()
    .insert(movieCategories)
    .values(input)
    .onConflictDoUpdate({
      target: [movieCategories.movieId, movieCategories.categoryId],
      set: {
        sortOrder: input.sortOrder,
        status: input.status,
        startsAt: input.startsAt ?? null,
        endsAt: input.endsAt ?? null,
      },
    });
}

export async function removeCategoryMembership(
  categoryId: string,
  movieId: string,
) {
  await getDb()
    .delete(movieCategories)
    .where(
      and(
        eq(movieCategories.categoryId, categoryId),
        eq(movieCategories.movieId, movieId),
      ),
    );
}

export async function listCategoryMemberships(categoryId: string) {
  return getDb()
    .select({ membership: movieCategories, movie: movies })
    .from(movieCategories)
    .innerJoin(movies, eq(movies.id, movieCategories.movieId))
    .where(eq(movieCategories.categoryId, categoryId))
    .orderBy(asc(movieCategories.sortOrder));
}

export async function findPublicCategory(
  slug: string,
  countryCode?: string | null,
  now = new Date(),
) {
  const [category] = await getDb()
    .select()
    .from(categories)
    .where(and(eq(categories.slug, slug), eq(categories.visibility, "PUBLIC")))
    .limit(1);
  if (
    !category ||
    (category.startsAt && new Date(category.startsAt) > now) ||
    (category.endsAt && new Date(category.endsAt) <= now)
  )
    return null;
  const rows = await getDb()
    .select({
      membership: movieCategories,
      movie: movies,
      rights: rightsRecords,
    })
    .from(movieCategories)
    .innerJoin(movies, eq(movies.id, movieCategories.movieId))
    .innerJoin(rightsRecords, eq(rightsRecords.movieId, movies.id))
    .where(
      and(
        eq(movieCategories.categoryId, category.id),
        eq(movieCategories.status, "PUBLISHED"),
      ),
    )
    .orderBy(asc(movieCategories.sortOrder));
  const moviesOut: CatalogMovie[] = rows
    .filter(
      ({ membership, movie, rights }) =>
        (!membership.startsAt || new Date(membership.startsAt) <= now) &&
        (!membership.endsAt || new Date(membership.endsAt) > now) &&
        isPubliclyVisible({
          state: movie.state,
          visibility: movie.visibility,
          publishedAt: movie.publishedAt ? new Date(movie.publishedAt) : null,
          expiresAt: movie.expiresAt ? new Date(movie.expiresAt) : null,
          rightsStart: new Date(rights.startsAt),
          rightsEnd: rights.expiresAt ? new Date(rights.expiresAt) : null,
          now,
        }) &&
        isTerritoryAllowed({
          mode: rights.territoryMode,
          territories: parseTerritories(rights.territoriesJson),
          countryCode,
        }),
    )
    .map(({ movie, rights }) => ({
      id: movie.id,
      slug: movie.slug,
      title: movie.canonicalTitle,
      alternativeTitle: movie.alternativeTitle ?? undefined,
      shortDescription: movie.shortDescription,
      synopsis: movie.synopsis,
      year: movie.releaseYear ?? 0,
      runtimeMinutes: Math.round((movie.runtimeSeconds ?? 0) / 60),
      contentRating: movie.contentRating ?? "NR",
      originalLanguage: movie.originalLanguage ?? "Unknown",
      image: movie.backdropUrl ?? "/images/dark-ocean.jpg",
      poster: movie.posterUrl ?? movie.backdropUrl ?? "/images/dark-ocean.jpg",
      state: movie.state,
      visibility: movie.visibility,
      featured: movie.featured,
      publishedAt: movie.publishedAt,
      expiresAt: movie.expiresAt,
      rightsStart: rights.startsAt,
      rightsEnd: rights.expiresAt,
      rightsOwner: rights.ownerOrLicensor,
      licenseType: rights.licenseType,
      evidenceReference: rights.evidenceReference,
      genres: [],
      tags: [],
      people: [],
      studios: [],
    }));
  return { category, movies: moviesOut };
}
