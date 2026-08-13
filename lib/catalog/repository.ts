import { isPubliclyVisible } from "@/domain/publication";
import {
  catalogCategories,
  catalogMovies,
  catalogPeople,
  catalogStudios,
} from "./seed";
import type { CatalogMovie } from "./types";

function publicMovie(movie: CatalogMovie, now = new Date()): boolean {
  return isPubliclyVisible({
    state: movie.state,
    visibility: movie.visibility,
    publishedAt: movie.publishedAt ? new Date(movie.publishedAt) : null,
    expiresAt: movie.expiresAt ? new Date(movie.expiresAt) : null,
    rightsStart: new Date(movie.rightsStart),
    rightsEnd: movie.rightsEnd ? new Date(movie.rightsEnd) : null,
    now,
  });
}

export const catalogRepository = {
  listPublished(now = new Date()) {
    return catalogMovies.filter((movie) => publicMovie(movie, now));
  },
  findPublishedMovie(slug: string, now = new Date()) {
    return (
      catalogMovies.find(
        (movie) => movie.slug === slug && publicMovie(movie, now),
      ) ?? null
    );
  },
  listAll() {
    return catalogMovies;
  },
  findPerson(slug: string) {
    return catalogPeople.find((person) => person.slug === slug) ?? null;
  },
  findStudio(slug: string) {
    return catalogStudios.find((studio) => studio.slug === slug) ?? null;
  },
  moviesForPerson(slug: string, now = new Date()) {
    return catalogMovies.filter(
      (movie) =>
        publicMovie(movie, now) &&
        movie.people.some((credit) => credit.slug === slug),
    );
  },
  moviesForStudio(slug: string, now = new Date()) {
    return catalogMovies.filter(
      (movie) =>
        publicMovie(movie, now) &&
        movie.studios.some((studio) => studio.slug === slug),
    );
  },
  publicCategories(now = new Date()) {
    return catalogCategories
      .filter((category) => category.visibility === "PUBLIC")
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((category) => ({
        ...category,
        movies: category.movieSlugs
          .map((slug) => catalogMovies.find((movie) => movie.slug === slug))
          .filter((movie): movie is CatalogMovie =>
            Boolean(movie && publicMovie(movie, now)),
          ),
      }));
  },
};
