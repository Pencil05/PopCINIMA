import type { Metadata } from "next";
import { CatalogGrid } from "@/app/components/CatalogGrid";
import { CatalogHeader } from "@/app/components/CatalogHeader";
import { catalogRepository } from "@/lib/catalog/repository";
import { listDatabasePublishedMovies } from "@/lib/catalog/database";
import { listPublicDynamicCategories } from "@/lib/catalog/admin-repository";

export const metadata: Metadata = { title: "Movies" };
export const dynamic = "force-dynamic";

export default async function MoviesPage() {
  const managedMovies = await listDatabasePublishedMovies();
  const movies = [
    ...managedMovies,
    ...catalogRepository
      .listPublished()
      .filter(
        (seed) => !managedMovies.some((movie) => movie.slug === seed.slug),
      ),
  ];
  const categories = catalogRepository.publicCategories();
  const managedCategories = await listPublicDynamicCategories();
  return (
    <main className="catalog-page">
      <CatalogHeader />
      <section className="catalog-intro">
        <p className="eyebrow">The complete catalogue</p>
        <h1>
          Stories worth
          <br />
          staying for.
        </h1>
        <p>
          Explore licensed independent cinema across moods, worlds, and voices.
        </p>
      </section>
      <section className="catalog-section" aria-labelledby="all-movies">
        <div className="catalog-section-heading">
          <div>
            <p className="eyebrow">Now showing</p>
            <h2 id="all-movies">All movies</h2>
          </div>
          <span>{movies.length} films</span>
        </div>
        <CatalogGrid movies={movies} />
      </section>
      {categories.map((category) => (
        <section
          className="catalog-section category-band"
          key={category.id}
          id={category.slug}
        >
          <div className="catalog-section-heading">
            <div>
              <p className="eyebrow">Curated category</p>
              <h2>{category.name}</h2>
              <p>{category.description}</p>
            </div>
            <span>{category.membershipMode.toLowerCase()} selection</span>
          </div>
          <CatalogGrid movies={category.movies} />
        </section>
      ))}
      {managedCategories
        .filter(
          (category) => !categories.some((seed) => seed.slug === category.slug),
        )
        .map((category) => (
          <section className="catalog-section category-band" key={category.id}>
            <div className="catalog-section-heading">
              <div>
                <p className="eyebrow">Managed category</p>
                <h2>{category.name}</h2>
                <p>{category.description}</p>
              </div>
              <span>Ready for editorial membership</span>
            </div>
          </section>
        ))}
    </main>
  );
}
