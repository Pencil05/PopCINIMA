import type { Metadata } from "next";
import { CatalogHeader } from "@/app/components/CatalogHeader";
import { DiscoveryExplorer } from "@/app/components/DiscoveryExplorer";
import { listUnifiedMovies } from "@/lib/discovery/catalog";
export const metadata: Metadata = { title: "Movies" };
export const dynamic = "force-dynamic";
export default async function MoviesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <main className="catalog-page discovery-page">
      <CatalogHeader />
      <DiscoveryExplorer
        movies={await listUnifiedMovies()}
        initialQuery={(await searchParams).q ?? ""}
      />
    </main>
  );
}
