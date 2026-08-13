import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import {
  isPubliclyVisible,
  isTerritoryAllowed,
  parseTerritories,
} from "@/domain/publication";
import {
  movieAssets,
  movies,
  playbackMarkers,
  playbackSessions,
  rightsRecords,
  watchProgress,
} from "@/db/schema";

export async function findPlayableMovie(
  slug: string,
  now = new Date(),
  countryCode?: string | null,
) {
  const [row] = await getDb()
    .select({ movie: movies, rights: rightsRecords })
    .from(movies)
    .innerJoin(rightsRecords, eq(rightsRecords.movieId, movies.id))
    .where(eq(movies.slug, slug))
    .limit(1);
  if (
    !row ||
    !isPubliclyVisible({
      state: row.movie.state,
      visibility: row.movie.visibility,
      publishedAt: row.movie.publishedAt
        ? new Date(row.movie.publishedAt)
        : null,
      expiresAt: row.movie.expiresAt ? new Date(row.movie.expiresAt) : null,
      rightsStart: new Date(row.rights.startsAt),
      rightsEnd: row.rights.expiresAt ? new Date(row.rights.expiresAt) : null,
      now,
    }) ||
    !isTerritoryAllowed({
      mode: row.rights.territoryMode,
      territories: parseTerritories(row.rights.territoriesJson),
      countryCode,
    })
  )
    return null;
  const assets = await getDb()
    .select()
    .from(movieAssets)
    .where(
      and(
        eq(movieAssets.movieId, row.movie.id),
        eq(movieAssets.status, "READY"),
        inArray(movieAssets.kind, [
          "HLS_MANIFEST",
          "SUBTITLE",
          "AUDIO",
          "THUMBNAIL",
        ]),
      ),
    )
    .limit(50);
  const markers = await getDb()
    .select()
    .from(playbackMarkers)
    .where(eq(playbackMarkers.movieId, row.movie.id));
  return { movie: row.movie, assets, markers };
}

export async function hasManagedMovieSlug(slug: string): Promise<boolean> {
  const [row] = await getDb()
    .select({ id: movies.id })
    .from(movies)
    .where(eq(movies.slug, slug))
    .limit(1);
  return Boolean(row);
}

export async function getAsset(assetId: string) {
  const [asset] = await getDb()
    .select()
    .from(movieAssets)
    .where(eq(movieAssets.id, assetId))
    .limit(1);
  return asset ?? null;
}
export async function getProgress(userId: string, movieId: string) {
  const [row] = await getDb()
    .select()
    .from(watchProgress)
    .where(
      and(eq(watchProgress.userId, userId), eq(watchProgress.movieId, movieId)),
    )
    .limit(1);
  return row ?? null;
}
export async function saveProgress(input: {
  userId: string;
  movieId: string;
  positionSeconds: number;
  durationSeconds: number;
  completed: boolean;
}) {
  const now = new Date().toISOString();
  await getDb()
    .insert(watchProgress)
    .values({ ...input, lastPlayedAt: now })
    .onConflictDoUpdate({
      target: [watchProgress.userId, watchProgress.movieId],
      set: {
        positionSeconds: input.positionSeconds,
        durationSeconds: input.durationSeconds,
        completed: input.completed,
        lastPlayedAt: now,
        updatedAt: now,
      },
    });
}
export async function createPlaybackSession(userId: string, movieId: string) {
  const id = crypto.randomUUID();
  await getDb().insert(playbackSessions).values({ id, userId, movieId });
  return id;
}
export async function updatePlaybackTelemetry(input: {
  id: string;
  userId: string;
  startupMs?: number;
  bufferingEvents?: number;
  fatalErrorCode?: string;
  ended?: boolean;
}) {
  await getDb()
    .update(playbackSessions)
    .set({
      startupMs: input.startupMs,
      bufferingEvents: input.bufferingEvents,
      fatalErrorCode: input.fatalErrorCode?.slice(0, 100),
      endedAt: input.ended ? new Date().toISOString() : undefined,
    })
    .where(
      and(
        eq(playbackSessions.id, input.id),
        eq(playbackSessions.userId, input.userId),
      ),
    );
}
