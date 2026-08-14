import { notFound } from "next/navigation";
import { CatalogGrid } from "@/app/components/CatalogGrid";
import { CatalogHeader } from "@/app/components/CatalogHeader";
import { catalogRepository } from "@/lib/catalog/repository";
import { findPublicCategory } from "@/lib/catalog/memberships";
export const dynamic = "force-dynamic";
export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = (await params).slug;
  const category = catalogRepository
    .publicCategories()
    .find((item) => item.slug === slug);
  const managed = await findPublicCategory(slug);
  if (!category && !managed) notFound();
  return (
    <main className="catalog-page">
      <CatalogHeader />
      <section className="category-hero">
        <p className="eyebrow">Curated by PopMovie</p>
        <h1>{category?.name ?? managed?.category.name}</h1>
        <p>{category?.description ?? managed?.category.description}</p>
      </section>
      <section className="catalog-section">
        <div className="catalog-section-heading">
          <div>
            <p className="eyebrow">Inside this collection</p>
            <h2>
              {(managed?.movies ?? category?.movies ?? []).length} handpicked
              stories
            </h2>
          </div>
        </div>
        {(managed?.movies ?? category?.movies ?? []).length ? (
          <CatalogGrid movies={managed?.movies ?? category?.movies ?? []} />
        ) : (
          <div className="discovery-empty">
            <strong>The curtain rises soon</strong>
            <p>
              Editors can add published movies to this managed category without
              a source-code change.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
