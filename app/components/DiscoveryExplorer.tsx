"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { CatalogMovie } from "@/lib/catalog/types";
import { searchMovies } from "@/domain/discovery";
import { CatalogGrid } from "./CatalogGrid";

export function DiscoveryExplorer({
  movies,
  initialQuery = "",
}: {
  movies: CatalogMovie[];
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [genre, setGenre] = useState("");
  const [language, setLanguage] = useState("");
  const [runtime, setRuntime] = useState<"" | "short" | "medium" | "long">("");
  const [sort, setSort] = useState<"relevance" | "newest" | "title">(
    "relevance",
  );
  const results = useMemo(
    () =>
      searchMovies(movies, {
        query,
        genre: genre || undefined,
        language: language || undefined,
        runtime: runtime || undefined,
        sort,
      }),
    [movies, query, genre, language, runtime, sort],
  );
  const suggestions = useMemo(
    () => (query.length < 2 ? [] : results.slice(0, 4)),
    [query, results],
  );
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.querySelector<HTMLInputElement>("#discovery-query")?.focus();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const genres = [...new Set(movies.flatMap((movie) => movie.genres))].sort();
  const languages = [
    ...new Set(movies.map((movie) => movie.originalLanguage)),
  ].sort();
  return (
    <>
      <section className="discovery-search">
        <div>
          <p className="eyebrow">Search every story</p>
          <h1>
            Find your next
            <br />
            obsession.
          </h1>
        </div>
        <div className="discovery-query-wrap">
          <label htmlFor="discovery-query">
            <Search />
            <input
              id="discovery-query"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Title, actor, studio, tag…"
              autoComplete="off"
            />
            <kbd>Ctrl K</kbd>
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
              >
                <X />
              </button>
            ) : null}
          </label>
          {suggestions.length ? (
            <div
              className="discovery-suggestions"
              aria-label="Search suggestions"
            >
              {suggestions.map((movie) => (
                <Link key={movie.slug} href={`/movies/${movie.slug}`}>
                  <img src={movie.poster} alt="" />
                  <span>
                    <strong>{movie.title}</strong>
                    <small>{movie.genres.join(" · ")}</small>
                  </span>
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </section>
      <section className="discovery-filters" aria-label="Movie filters">
        <span>
          <SlidersHorizontal /> Refine
        </span>
        <label>
          Genre
          <select value={genre} onChange={(e) => setGenre(e.target.value)}>
            <option value="">All genres</option>
            {genres.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          Language
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="">All languages</option>
            {languages.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          Runtime
          <select
            value={runtime}
            onChange={(e) => setRuntime(e.target.value as typeof runtime)}
          >
            <option value="">Any length</option>
            <option value="short">Under 100 min</option>
            <option value="medium">100–120 min</option>
            <option value="long">Over 120 min</option>
          </select>
        </label>
        <label>
          Sort
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
          >
            <option value="relevance">Best match</option>
            <option value="newest">Newest</option>
            <option value="title">A–Z</option>
          </select>
        </label>
      </section>
      <section className="catalog-section">
        <div className="catalog-section-heading">
          <div>
            <p className="eyebrow">
              {query ? `Results for “${query}”` : "Now showing"}
            </p>
            <h2>
              {results.length
                ? `${results.length} stories found`
                : "No stories found"}
            </h2>
          </div>
          {query || genre || language || runtime ? (
            <button
              className="filter-reset"
              type="button"
              onClick={() => {
                setQuery("");
                setGenre("");
                setLanguage("");
                setRuntime("");
              }}
            >
              Reset filters
            </button>
          ) : null}
        </div>
        {results.length ? (
          <CatalogGrid movies={results} />
        ) : (
          <div className="discovery-empty">
            <Search />
            <strong>Try a broader search</strong>
            <p>
              Search by a title, actor, director, studio, genre, tag, or
              language.
            </p>
          </div>
        )}
      </section>
    </>
  );
}
