import type { Metadata } from "next";
import { CatalogHeader } from "@/app/components/CatalogHeader";
import { DiscoveryExplorer } from "@/app/components/DiscoveryExplorer";
import { listUnifiedMovies } from "@/lib/discovery/catalog";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Search & discover" };
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const query = (await searchParams).q ?? "";
  return (
    <main className="catalog-page discovery-page">
      <CatalogHeader />
      <DiscoveryExplorer
        movies={await listUnifiedMovies()}
        initialQuery={query}
      />
    </main>
  );
}
