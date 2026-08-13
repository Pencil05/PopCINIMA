import assert from "node:assert/strict";
import test from "node:test";
import { catalogRepository } from "../lib/catalog/repository.ts";
import {
  CatalogValidationError,
  validateCatalogInput,
} from "../lib/catalog/validation.ts";

test("published catalog resolves movies, people, studios, and dynamic categories", () => {
  const now = new Date("2026-08-13T12:00:00Z");
  assert.equal(catalogRepository.listPublished(now).length, 6);
  assert.equal(
    catalogRepository.findPublishedMovie("afterlight", now)?.title,
    "Afterlight",
  );
  assert.equal(catalogRepository.moviesForPerson("mira-vale", now).length, 3);
  assert.equal(
    catalogRepository.moviesForStudio("studio-north", now).length,
    4,
  );
  assert.equal(catalogRepository.publicCategories(now)[0].name, "After Dark");
});

test("catalog validation normalizes safe input and rejects unsafe publication", () => {
  const genre = validateCatalogInput("genres", {
    name: "Science Fiction",
    slug: "science-fiction",
  });
  assert.equal(genre.slug, "science-fiction");
  assert.throws(
    () => validateCatalogInput("tags", { name: "Bad", slug: "../bad" }),
    CatalogValidationError,
  );
  assert.throws(
    () =>
      validateCatalogInput("movies", {
        title: "Unsafe",
        slug: "unsafe",
        state: "PUBLISHED",
        visibility: "PUBLIC",
      }),
    /RIGHTS_START_REQUIRED/,
  );
});
