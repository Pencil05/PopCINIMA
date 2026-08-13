import { notFound } from "next/navigation";
import { CatalogGrid } from "@/app/components/CatalogGrid";
import { CatalogHeader } from "@/app/components/CatalogHeader";
import { catalogRepository } from "@/lib/catalog/repository";

export default async function PersonPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = (await params).slug;
  const person = catalogRepository.findPerson(slug);
  if (!person) notFound();
  const movies = catalogRepository.moviesForPerson(slug);
  return (
    <main className="catalog-page">
      <CatalogHeader />
      <section className="profile-feature">
        <img src={person.portrait} alt="" />
        <div>
          <p className="eyebrow">Person</p>
          <h1>{person.name}</h1>
          <p>{person.biography}</p>
          <span>
            {person.countryCode} · {movies.length} credits
          </span>
        </div>
      </section>
      <section className="catalog-section">
        <div className="catalog-section-heading">
          <div>
            <p className="eyebrow">Filmography</p>
            <h2>Known for</h2>
          </div>
        </div>
        <CatalogGrid movies={movies} />
      </section>
    </main>
  );
}
