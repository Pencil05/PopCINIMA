import {
  listDatabasePublishedMovies,
  listManagedMovieSlugs,
} from "@/lib/catalog/database";
import { catalogRepository } from "@/lib/catalog/repository";
import type { CatalogMovie } from "@/lib/catalog/types";

/** A managed slug always shadows its static seed counterpart, even when not public. */
export async function listUnifiedMovies(): Promise<CatalogMovie[]> {
  const [managed, managedSlugs] = await Promise.all([
    listDatabasePublishedMovies(),
    listManagedMovieSlugs(),
  ]);
  const shadowed = new Set(managedSlugs.map((movie) => movie.slug));
  return [
    ...managed,
    ...catalogRepository
      .listPublished()
      .filter((seed) => !shadowed.has(seed.slug)),
  ];
}

export async function findUnifiedMovie(slug: string) {
  return (
    (await listUnifiedMovies()).find((movie) => movie.slug === slug) ?? null
  );
}
