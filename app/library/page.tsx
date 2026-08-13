import type { Metadata } from "next";
import { CatalogHeader } from "@/app/components/CatalogHeader";
import { LibraryExperience } from "@/app/components/LibraryExperience";
import { requirePageUser } from "@/lib/auth/page-access";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My library" };
export default async function LibraryPage() {
  await requirePageUser("/library");
  return (
    <main className="catalog-page library-page">
      <CatalogHeader />
      <LibraryExperience />
    </main>
  );
}
