import { and, asc, eq, sql } from "drizzle-orm";
import {
  isPubliclyVisible,
  isTerritoryAllowed,
  parseTerritories,
} from "@/domain/publication";
import { getDb } from "@/db";
import { movies, rightsRecords } from "@/db/schema";
import type { CatalogMovie } from "./types";

export async function listDatabasePublishedMovies(
  now = new Date(),
  countryCode?: string | null,
): Promise<CatalogMovie[]> {
  const rows = await getDb()
    .select({ movie: movies, rights: rightsRecords })
    .from(movies)
    .innerJoin(rightsRecords, eq(rightsRecords.movieId, movies.id))
    .where(
      and(
        eq(movies.state, "PUBLISHED"),
        eq(movies.visibility, "PUBLIC"),
        sql`(${movies.publishedAt} IS NULL OR ${movies.publishedAt} <= CURRENT_TIMESTAMP)`,
        sql`(${movies.expiresAt} IS NULL OR ${movies.expiresAt} > CURRENT_TIMESTAMP)`,
        sql`${rightsRecords.startsAt} <= CURRENT_TIMESTAMP`,
        sql`(${rightsRecords.expiresAt} IS NULL OR ${rightsRecords.expiresAt} > CURRENT_TIMESTAMP)`,
      ),
    )
    .orderBy(asc(movies.canonicalTitle));
  return rows
    .filter(({ rights }) =>
      isTerritoryAllowed({
        mode: rights.territoryMode,
        territories: parseTerritories(rights.territoriesJson),
        countryCode,
      }),
    )
    .filter(({ movie, rights }) =>
      isPubliclyVisible({
        state: movie.state,
        visibility: movie.visibility,
        publishedAt: movie.publishedAt ? new Date(movie.publishedAt) : null,
        expiresAt: movie.expiresAt ? new Date(movie.expiresAt) : null,
        rightsStart: new Date(rights.startsAt),
        rightsEnd: rights.expiresAt ? new Date(rights.expiresAt) : null,
        now,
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
}

export async function listManagedMovieSlugs() {
  return getDb().select({ slug: movies.slug }).from(movies);
}

export async function findDatabasePublishedMovie(
  slug: string,
  now = new Date(),
  countryCode?: string | null,
) {
  return (
    (await listDatabasePublishedMovies(now, countryCode)).find(
      (movie) => movie.slug === slug,
    ) ?? null
  );
}
