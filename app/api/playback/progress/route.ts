import { authorizeRequest } from "@/lib/auth/authorize";
import { normalizeProgress } from "@/domain/playback";
import { findPlayableMovie, saveProgress } from "@/lib/playback/repository";

export const dynamic = "force-dynamic";

export async function PUT(request: Request) {
  const auth = await authorizeRequest("playback:watch");
  if (!auth.allowed) return auth.response;
  const body = (await request.json()) as Record<string, unknown>;
  const slug = String(body.slug ?? "");
  const playable = await findPlayableMovie(slug);
  if (!playable)
    return Response.json({ error: "NOT_PLAYABLE" }, { status: 404 });
  const progress = normalizeProgress({
    positionSeconds: Number(body.positionSeconds),
    durationSeconds: Number(body.durationSeconds),
  });
  await saveProgress({
    userId: auth.user.id,
    movieId: playable.movie.id,
    ...progress,
  });
  return Response.json({ progress });
}

// sendBeacon issues POST requests while the normal periodic sync uses PUT.
export const POST = PUT;
