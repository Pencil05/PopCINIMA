import { authorizeRequest } from "@/lib/auth/authorize";
import { createPlaybackToken } from "@/lib/playback/token";
import {
  createPlaybackSession,
  findPlayableMovie,
  getProgress,
  hasManagedMovieSlug,
} from "@/lib/playback/repository";
import { catalogRepository } from "@/lib/catalog/repository";
import { getViewerLibrary } from "@/lib/discovery/repository";
import { getRequestCountry } from "@/lib/request-country";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const auth = await authorizeRequest("playback:watch");
  if (!auth.allowed) return auth.response;
  const slug = (await params).slug;
  const record = await findPlayableMovie(
    slug,
    new Date(),
    getRequestCountry(request),
  );
  if (!record) {
    if (await hasManagedMovieSlug(slug))
      return Response.json({ error: "NOT_PLAYABLE" }, { status: 404 });
    const demo = catalogRepository.findPublishedMovie(slug);
    if (!demo) return Response.json({ error: "NOT_PLAYABLE" }, { status: 404 });
    const library = await getViewerLibrary(auth.user.id);
    const history = library.history.find((item) => item.movieSlug === slug);
    return Response.json(
      {
        movie: {
          id: demo.id,
          title: demo.title,
          poster: demo.image,
          runtimeSeconds: 24,
        },
        source: { type: "video/mp4", url: "/media/afterlight/preview.mp4" },
        tracks: [
          { id: "demo-en", kind: "AUDIO", language: "en", label: "Original" },
        ],
        markers: [
          { kind: "INTRO", startSeconds: 0, endSeconds: 4 },
          { kind: "CREDITS", startSeconds: 20, endSeconds: 24 },
        ],
        progress: {
          positionSeconds: history?.positionSeconds ?? 0,
          completed: history?.completed ?? false,
        },
        sessionId: "demo",
        expiresAt: new Date(Date.now() + 900000).toISOString(),
        demonstration: false,
      },
      { headers: { "cache-control": "no-store" } },
    );
  }
  const manifest = record.assets.find((asset) => asset.kind === "HLS_MANIFEST");
  if (!manifest)
    return Response.json({ error: "MEDIA_NOT_READY" }, { status: 409 });
  const expires = Math.floor(Date.now() / 1000) + 900;
  const token = await createPlaybackToken({
    userId: auth.user.id,
    movieId: record.movie.id,
    assetId: manifest.id,
    expires,
  });
  const progress = await getProgress(auth.user.id, record.movie.id);
  const sessionId = await createPlaybackSession(auth.user.id, record.movie.id);
  const mediaUrl = `/media-playback/${manifest.id}?movie=${encodeURIComponent(record.movie.id)}&expires=${expires}&token=${token}`;
  return Response.json(
    {
      movie: {
        id: record.movie.id,
        title: record.movie.canonicalTitle,
        poster: record.movie.backdropUrl,
        runtimeSeconds: record.movie.runtimeSeconds,
      },
      source: { type: "application/vnd.apple.mpegurl", url: mediaUrl },
      tracks: record.assets
        .filter((asset) => asset.kind === "SUBTITLE" || asset.kind === "AUDIO")
        .map((asset) => ({
          id: asset.id,
          kind: asset.kind,
          language: asset.language ?? "und",
          label:
            asset.language ??
            (asset.kind === "SUBTITLE" ? "Subtitles" : "Original"),
        })),
      markers: record.markers.map((marker) => ({
        kind: marker.kind,
        startSeconds: marker.startSeconds,
        endSeconds: marker.endSeconds,
      })),
      progress: {
        positionSeconds: progress?.positionSeconds ?? 0,
        completed: progress?.completed ?? false,
      },
      sessionId,
      expiresAt: new Date(expires * 1000).toISOString(),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
