import { requirePageUser } from "@/lib/auth/page-access";
import { CinematicPlayer } from "@/app/components/CinematicPlayer";

export const dynamic = "force-dynamic";

export default async function WatchPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const slug = (await params).slug;
  await requirePageUser(`/watch/${slug}`);
  return (
    <main className="watch-page">
      <CinematicPlayer slug={slug} />
    </main>
  );
}
