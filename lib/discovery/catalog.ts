import { listDatabasePublishedMovies } from "@/lib/catalog/database";
import { catalogRepository } from "@/lib/catalog/repository";
import type { CatalogMovie } from "@/lib/catalog/types";

export async function listUnifiedMovies(): Promise<CatalogMovie[]> {
  const managed = await listDatabasePublishedMovies();
  return [
    ...managed,
    ...catalogRepository
      .listPublished()
      .filter((seed) => !managed.some((movie) => movie.slug === seed.slug)),
  ];
}

export async function findUnifiedMovie(slug: string) {
  return (
    (await listUnifiedMovies()).find((movie) => movie.slug === slug) ?? null
  );
}
