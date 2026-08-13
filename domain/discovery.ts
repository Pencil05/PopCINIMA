export type DiscoveryMovie = {
  slug: string;
  title: string;
  alternativeTitle?: string;
  synopsis: string;
  year: number;
  runtimeMinutes: number;
  originalLanguage: string;
  genres: string[];
  tags: string[];
  people: { name: string }[];
  studios: { name: string }[];
  featured: boolean;
  publishedAt: string | null;
};

export function normalizeSearchQuery(value: string) {
  return value.trim().replace(/\s+/g, " ").slice(0, 80);
}

export function searchableText(movie: DiscoveryMovie) {
  return [
    movie.title,
    movie.alternativeTitle,
    movie.synopsis,
    movie.originalLanguage,
    ...movie.genres,
    ...movie.tags,
    ...movie.people.map((p) => p.name),
    ...movie.studios.map((s) => s.name),
  ]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase();
}

export function searchMovies<T extends DiscoveryMovie>(
  movies: readonly T[],
  input: {
    query?: string;
    genre?: string;
    language?: string;
    year?: number;
    runtime?: "short" | "medium" | "long";
    sort?: "relevance" | "newest" | "title";
  },
) {
  const query = normalizeSearchQuery(input.query ?? "").toLocaleLowerCase();
  const terms = query.split(" ").filter(Boolean);
  const filtered = movies.filter((movie) => {
    const text = searchableText(movie);
    if (terms.some((term) => !text.includes(term))) return false;
    if (
      input.genre &&
      !movie.genres.some(
        (genre) =>
          genre.toLocaleLowerCase() === input.genre?.toLocaleLowerCase(),
      )
    )
      return false;
    if (
      input.language &&
      movie.originalLanguage.toLocaleLowerCase() !==
        input.language.toLocaleLowerCase()
    )
      return false;
    if (input.year && movie.year !== input.year) return false;
    if (input.runtime === "short" && movie.runtimeMinutes >= 100) return false;
    if (
      input.runtime === "medium" &&
      (movie.runtimeMinutes < 100 || movie.runtimeMinutes > 120)
    )
      return false;
    if (input.runtime === "long" && movie.runtimeMinutes <= 120) return false;
    return true;
  });
  return [...filtered].sort((a, b) =>
    input.sort === "title"
      ? a.title.localeCompare(b.title)
      : input.sort === "newest"
        ? b.year - a.year
        : scoreSearch(b, terms) - scoreSearch(a, terms),
  );
}

function scoreSearch(movie: DiscoveryMovie, terms: string[]) {
  const title = movie.title.toLocaleLowerCase();
  return terms.reduce(
    (score, term) =>
      score +
      (title === term
        ? 12
        : title.startsWith(term)
          ? 8
          : title.includes(term)
            ? 5
            : 1),
    movie.featured ? 2 : 0,
  );
}

export function recommendationScore(
  candidate: DiscoveryMovie,
  watched: readonly DiscoveryMovie[],
) {
  const genres = new Set(watched.flatMap((movie) => movie.genres));
  const people = new Set(
    watched.flatMap((movie) => movie.people.map((p) => p.name)),
  );
  const studios = new Set(
    watched.flatMap((movie) => movie.studios.map((s) => s.name)),
  );
  return (
    candidate.genres.filter((v) => genres.has(v)).length * 5 +
    candidate.people.filter((v) => people.has(v.name)).length * 3 +
    candidate.studios.filter((v) => studios.has(v.name)).length * 2 +
    (candidate.featured ? 1 : 0) +
    Math.max(0, candidate.year - 2023) * 0.2
  );
}

export function recommendMovies(
  movies: readonly DiscoveryMovie[],
  watchedSlugs: readonly string[],
  limit = 12,
) {
  const watched = movies.filter((m) => watchedSlugs.includes(m.slug));
  return movies
    .filter((m) => !watchedSlugs.includes(m.slug))
    .sort(
      (a, b) =>
        recommendationScore(b, watched) - recommendationScore(a, watched) ||
        b.year - a.year,
    )
    .slice(0, limit);
}
