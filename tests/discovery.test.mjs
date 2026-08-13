import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeSearchQuery,
  recommendMovies,
  recommendationScore,
  searchMovies,
} from "../domain/discovery.ts";

const movies = [
  {
    slug: "night",
    title: "Night Signal",
    alternativeTitle: "",
    synopsis: "A courier in Bangkok",
    year: 2026,
    runtimeMinutes: 90,
    originalLanguage: "Thai",
    genres: ["Mystery"],
    tags: ["Neon"],
    people: [{ name: "Mira Vale" }],
    studios: [{ name: "Meridian" }],
    featured: true,
    publishedAt: "2026-01-01",
  },
  {
    slug: "coast",
    title: "Blue Coast",
    alternativeTitle: "",
    synopsis: "Sisters map the sea",
    year: 2025,
    runtimeMinutes: 110,
    originalLanguage: "English",
    genres: ["Drama"],
    tags: ["Ocean"],
    people: [{ name: "Nara Sen" }],
    studios: [{ name: "North" }],
    featured: false,
    publishedAt: "2025-01-01",
  },
  {
    slug: "echo",
    title: "Neon Echo",
    alternativeTitle: "",
    synopsis: "Memory and rain",
    year: 2024,
    runtimeMinutes: 125,
    originalLanguage: "Thai",
    genres: ["Mystery"],
    tags: ["Rain"],
    people: [{ name: "Mira Vale" }],
    studios: [{ name: "Meridian" }],
    featured: false,
    publishedAt: "2024-01-01",
  },
];

test("search normalizes input and covers people, studios, tags, and filters", () => {
  assert.equal(normalizeSearchQuery("  Mira   Vale "), "Mira Vale");
  assert.deepEqual(
    searchMovies(movies, { query: "mira", language: "Thai" }).map(
      (movie) => movie.slug,
    ),
    ["night", "echo"],
  );
  assert.deepEqual(
    searchMovies(movies, { query: "ocean", runtime: "medium" }).map(
      (movie) => movie.slug,
    ),
    ["coast"],
  );
  assert.deepEqual(
    searchMovies(movies, { query: "north" }).map((movie) => movie.slug),
    ["coast"],
  );
});

test("search sorting is deterministic", () => {
  assert.deepEqual(
    searchMovies(movies, { sort: "title" }).map((movie) => movie.title),
    ["Blue Coast", "Neon Echo", "Night Signal"],
  );
  assert.deepEqual(
    searchMovies(movies, { sort: "newest" }).map((movie) => movie.slug),
    ["night", "coast", "echo"],
  );
});

test("recommendations exclude watched titles and transparently favor shared signals", () => {
  assert.ok(
    recommendationScore(movies[2], [movies[0]]) >
      recommendationScore(movies[1], [movies[0]]),
  );
  assert.deepEqual(
    recommendMovies(movies, ["night"]).map((movie) => movie.slug),
    ["echo", "coast"],
  );
});
