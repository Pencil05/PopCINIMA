import { authorizeRequest } from "@/lib/auth/authorize";
import { findUnifiedMovie, listUnifiedMovies } from "@/lib/discovery/catalog";
import {
  getViewerLibrary,
  removeHistory,
  setHistoryEnabled,
  setWatchlist,
} from "@/lib/discovery/repository";
import { recommendMovies } from "@/domain/discovery";

export const dynamic = "force-dynamic";
export async function GET() {
  const auth = await authorizeRequest("watchlist:write");
  if (!auth.allowed) return auth.response;
  const library = await getViewerLibrary(auth.user.id);
  const movies = await listUnifiedMovies();
  const bySlug = new Map(movies.map((m) => [m.slug, m]));
  const history = library.history.flatMap((item) => {
    const movie = bySlug.get(item.movieSlug);
    return movie
      ? [
          {
            ...item,
            movie,
            progressPercent: item.durationSeconds
              ? Math.round((item.positionSeconds / item.durationSeconds) * 100)
              : 0,
          },
        ]
      : [];
  });
  return Response.json(
    {
      saved: library.saved.flatMap((item) => {
        const movie = bySlug.get(item.movieSlug);
        return movie ? [movie] : [];
      }),
      history,
      continueWatching: history.filter(
        (item) => !item.completed && item.positionSeconds > 0,
      ),
      recommendations: recommendMovies(
        movies,
        history.map((item) => item.movieSlug),
      ),
      historyEnabled: library.historyEnabled,
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}
export async function PUT(request: Request) {
  const auth = await authorizeRequest("watchlist:write");
  if (!auth.allowed) return auth.response;
  const body = (await request.json()) as Record<string, unknown>;
  const movieSlug = String(body.movieSlug ?? "");
  if (!(await findUnifiedMovie(movieSlug)))
    return Response.json({ error: "MOVIE_NOT_FOUND" }, { status: 404 });
  const saved = await setWatchlist(
    auth.user.id,
    movieSlug,
    Boolean(body.saved),
  );
  return Response.json({ movieSlug, saved });
}
export async function DELETE(request: Request) {
  const auth = await authorizeRequest("watchlist:write");
  if (!auth.allowed) return auth.response;
  const slug = new URL(request.url).searchParams.get("movie");
  await removeHistory(auth.user.id, slug ?? undefined);
  return new Response(null, { status: 204 });
}
export async function PATCH(request: Request) {
  const auth = await authorizeRequest("watchlist:write");
  if (!auth.allowed) return auth.response;
  const body = (await request.json()) as Record<string, unknown>;
  await setHistoryEnabled(auth.user.id, Boolean(body.historyEnabled));
  return Response.json({ historyEnabled: Boolean(body.historyEnabled) });
}
