import { authorizeRequest } from "@/lib/auth/authorize";
import { normalizeProgress } from "@/domain/playback";
import {
  findPlayableMovie,
  hasManagedMovieSlug,
  saveProgress,
} from "@/lib/playback/repository";
import { findUnifiedMovie } from "@/lib/discovery/catalog";
import { saveHistory } from "@/lib/discovery/repository";
import { getRequestCountry } from "@/lib/request-country";

export const dynamic = "force-dynamic";

export async function PUT(request: Request) {
  const auth = await authorizeRequest("playback:watch");
  if (!auth.allowed) return auth.response;
  const body = (await request.json()) as Record<string, unknown>;
  const slug = String(body.slug ?? "");
  const playable = await findPlayableMovie(
    slug,
    new Date(),
    getRequestCountry(request),
  );
  const managed = playable ? false : await hasManagedMovieSlug(slug);
  const unified = playable || managed ? null : await findUnifiedMovie(slug);
  if (!playable && !unified)
    return Response.json({ error: "NOT_PLAYABLE" }, { status: 404 });
  const progress = normalizeProgress({
    positionSeconds: Number(body.positionSeconds),
    durationSeconds: Number(body.durationSeconds),
  });
  if (playable)
    await saveProgress({
      userId: auth.user.id,
      movieId: playable.movie.id,
      ...progress,
    });
  await saveHistory({ userId: auth.user.id, movieSlug: slug, ...progress });
  return Response.json({ progress });
}

// sendBeacon issues POST requests while the normal periodic sync uses PUT.
export const POST = PUT;
