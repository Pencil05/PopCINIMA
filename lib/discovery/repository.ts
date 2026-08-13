import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  searchHistory,
  viewerPreferences,
  watchHistory,
  watchlistItems,
} from "@/db/schema";

export async function getViewerLibrary(userId: string) {
  const db = getDb();
  const [saved, history, preferences] = await Promise.all([
    db
      .select()
      .from(watchlistItems)
      .where(eq(watchlistItems.userId, userId))
      .orderBy(desc(watchlistItems.addedAt))
      .limit(200),
    db
      .select()
      .from(watchHistory)
      .where(eq(watchHistory.userId, userId))
      .orderBy(desc(watchHistory.lastPlayedAt))
      .limit(200),
    db
      .select()
      .from(viewerPreferences)
      .where(eq(viewerPreferences.userId, userId))
      .limit(1),
  ]);
  return {
    saved,
    history,
    historyEnabled: preferences[0]?.historyEnabled ?? true,
  };
}

export async function setWatchlist(
  userId: string,
  movieSlug: string,
  saved: boolean,
) {
  const db = getDb();
  if (!saved) {
    await db
      .delete(watchlistItems)
      .where(
        and(
          eq(watchlistItems.userId, userId),
          eq(watchlistItems.movieSlug, movieSlug),
        ),
      );
    return false;
  }
  await db
    .insert(watchlistItems)
    .values({ userId, movieSlug })
    .onConflictDoNothing();
  return true;
}

export async function saveHistory(input: {
  userId: string;
  movieSlug: string;
  positionSeconds: number;
  durationSeconds: number;
  completed: boolean;
}) {
  const library = await getViewerLibrary(input.userId);
  if (!library.historyEnabled) return;
  const now = new Date().toISOString();
  await getDb()
    .insert(watchHistory)
    .values({ ...input, lastPlayedAt: now })
    .onConflictDoUpdate({
      target: [watchHistory.userId, watchHistory.movieSlug],
      set: {
        positionSeconds: input.positionSeconds,
        durationSeconds: input.durationSeconds,
        completed: input.completed,
        lastPlayedAt: now,
      },
    });
}

export async function removeHistory(userId: string, movieSlug?: string) {
  const db = getDb();
  await db
    .delete(watchHistory)
    .where(
      movieSlug
        ? and(
            eq(watchHistory.userId, userId),
            eq(watchHistory.movieSlug, movieSlug),
          )
        : eq(watchHistory.userId, userId),
    );
}

export async function setHistoryEnabled(userId: string, enabled: boolean) {
  await getDb()
    .insert(viewerPreferences)
    .values({ userId, historyEnabled: enabled })
    .onConflictDoUpdate({
      target: viewerPreferences.userId,
      set: { historyEnabled: enabled, updatedAt: new Date().toISOString() },
    });
  if (!enabled) await removeHistory(userId);
}

export async function rememberSearch(userId: string, query: string) {
  await getDb()
    .insert(searchHistory)
    .values({ id: crypto.randomUUID(), userId, query });
}
