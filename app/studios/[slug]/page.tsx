import { notFound } from "next/navigation";
import { CatalogGrid } from "@/app/components/CatalogGrid";
import { CatalogHeader } from "@/app/components/CatalogHeader";
import { catalogRepository } from "@/lib/catalog/repository";

export default async function StudioPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = (await params).slug;
  const studio = catalogRepository.findStudio(slug);
  if (!studio) notFound();
  const movies = catalogRepository.moviesForStudio(slug);
  return (
    <main className="catalog-page">
      <CatalogHeader />
      <section
        className="studio-feature"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(8,8,7,.97), rgba(8,8,7,.25)), url(${studio.image})`,
        }}
      >
        <div>
          <p className="eyebrow">Verified studio</p>
          <h1>
            {studio.name}{" "}
            {studio.verified ? <span aria-label="Verified">✓</span> : null}
          </h1>
          <p>{studio.description}</p>
          <a href={studio.websiteUrl} rel="noreferrer">
            Official website ↗
          </a>
        </div>
      </section>
      <section className="catalog-section">
        <div className="catalog-section-heading">
          <div>
            <p className="eyebrow">Available now</p>
            <h2>From this studio</h2>
          </div>
        </div>
        <CatalogGrid movies={movies} />
      </section>
    </main>
  );
}
