import { and, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  movieAssets,
  movies,
  rightsRecords,
  transcodeJobs,
  uploadParts,
  uploadSessions,
} from "@/db/schema";

export async function createSubmission(input: {
  userId: string;
  title: string;
  slug: string;
  synopsis: string;
  rightsOwner: string;
  licenseType: string;
  territories: string[];
  rightsStart: string;
  rightsEnd: string | null;
  evidenceReference: string;
}) {
  const movieId = crypto.randomUUID();
  const rightsId = crypto.randomUUID();
  const now = new Date().toISOString();
  const db = getDb();
  await db.batch([
    db.insert(movies).values({
      id: movieId,
      slug: input.slug,
      canonicalTitle: input.title,
      synopsis: input.synopsis,
      shortDescription: input.synopsis.slice(0, 300),
      uploaderId: input.userId,
      state: "DRAFT",
      visibility: "PRIVATE",
    }),
    db.insert(rightsRecords).values({
      id: rightsId,
      movieId,
      declaredBy: input.userId,
      ownerOrLicensor: input.rightsOwner,
      licenseType: input.licenseType,
      territoryMode: input.territories.length ? "ALLOW" : "WORLDWIDE",
      territoriesJson: JSON.stringify(input.territories),
      startsAt: input.rightsStart,
      expiresAt: input.rightsEnd,
      evidenceReference: input.evidenceReference,
      declarationAcceptedAt: now,
    }),
  ]);
  return { id: movieId, state: "DRAFT" as const };
}

export async function createUpload(input: {
  movieId: string;
  userId: string;
  filename: string;
  contentType: string;
  bytes: number;
  objectKey: string;
  providerUploadId: string;
  partSizeBytes: number;
  totalParts: number;
  expiresAt: string;
  kind: "ORIGINAL_VIDEO" | "SUBTITLE" | "AUDIO";
  assetId: string;
}) {
  const sessionId = crypto.randomUUID();
  const db = getDb();
  await db.batch([
    db.insert(movieAssets).values({
      id: input.assetId,
      movieId: input.movieId,
      kind: input.kind,
      storageKey: input.objectKey,
      mimeType: input.contentType,
      bytes: input.bytes,
      status: "PENDING",
    }),
    db.insert(uploadSessions).values({
      id: sessionId,
      movieId: input.movieId,
      uploaderId: input.userId,
      assetId: input.assetId,
      providerUploadId: input.providerUploadId,
      objectKey: input.objectKey,
      filename: input.filename,
      declaredMimeType: input.contentType,
      declaredBytes: input.bytes,
      partSizeBytes: input.partSizeBytes,
      totalParts: input.totalParts,
      status: "UPLOADING",
      expiresAt: input.expiresAt,
    }),
    db
      .update(movies)
      .set({ state: "UPLOADING", updatedAt: new Date().toISOString() })
      .where(
        and(eq(movies.id, input.movieId), eq(movies.uploaderId, input.userId)),
      ),
  ]);
  return { id: sessionId };
}

export async function getUploaderQuotaUsage(userId: string) {
  const [row] = await getDb()
    .select({
      activeSessions: sql<number>`count(*)`,
      activeBytes: sql<number>`coalesce(sum(${uploadSessions.declaredBytes}), 0)`,
    })
    .from(uploadSessions)
    .where(
      and(
        eq(uploadSessions.uploaderId, userId),
        sql`${uploadSessions.status} IN ('CREATED', 'UPLOADING', 'PAUSED')`,
      ),
    );
  return {
    activeSessions: Number(row?.activeSessions ?? 0),
    activeBytes: Number(row?.activeBytes ?? 0),
  };
}

export async function getOwnedUpload(id: string, userId: string) {
  const [row] = await getDb()
    .select()
    .from(uploadSessions)
    .where(
      and(eq(uploadSessions.id, id), eq(uploadSessions.uploaderId, userId)),
    )
    .limit(1);
  return row ?? null;
}
export async function getOwnedUploadByProvider(
  uploadId: string,
  userId: string,
) {
  const [row] = await getDb()
    .select()
    .from(uploadSessions)
    .where(
      and(
        eq(uploadSessions.providerUploadId, uploadId),
        eq(uploadSessions.uploaderId, userId),
      ),
    )
    .limit(1);
  return row ?? null;
}
export async function getOwnedMovie(id: string, userId: string) {
  const [row] = await getDb()
    .select()
    .from(movies)
    .where(and(eq(movies.id, id), eq(movies.uploaderId, userId)))
    .limit(1);
  return row ?? null;
}
export async function recordUploadPart(input: {
  sessionId: string;
  partNumber: number;
  etag: string;
  bytes: number;
  checksum?: string;
}) {
  await getDb()
    .insert(uploadParts)
    .values({
      uploadSessionId: input.sessionId,
      partNumber: input.partNumber,
      etag: input.etag,
      bytes: input.bytes,
      checksum: input.checksum,
    })
    .onConflictDoUpdate({
      target: [uploadParts.uploadSessionId, uploadParts.partNumber],
      set: {
        etag: input.etag,
        bytes: input.bytes,
        checksum: input.checksum,
        completedAt: new Date().toISOString(),
      },
    });
}
export async function listUploadParts(sessionId: string) {
  return getDb()
    .select()
    .from(uploadParts)
    .where(eq(uploadParts.uploadSessionId, sessionId));
}

export async function completeUpload(input: {
  sessionId: string;
  movieId: string;
  assetId: string;
}) {
  const jobId = crypto.randomUUID();
  const now = new Date().toISOString();
  const db = getDb();
  await db.batch([
    db
      .update(uploadSessions)
      .set({ status: "COMPLETED", completedAt: now, updatedAt: now })
      .where(eq(uploadSessions.id, input.sessionId)),
    db
      .update(movieAssets)
      .set({ status: "READY", updatedAt: now })
      .where(eq(movieAssets.id, input.assetId)),
    db
      .update(movies)
      .set({ state: "PROCESSING", updatedAt: now })
      .where(eq(movies.id, input.movieId)),
    db
      .insert(transcodeJobs)
      .values({
        id: jobId,
        movieId: input.movieId,
        sourceAssetId: input.assetId,
        provider: "local-adapter",
        state: "QUEUED",
        idempotencyKey: `transcode:${input.assetId}:v1`,
      })
      .onConflictDoNothing(),
  ]);
  return { jobId } as const;
}

export async function listSubmissions(userId: string) {
  return getDb()
    .select({
      id: movies.id,
      title: movies.canonicalTitle,
      state: movies.state,
      updatedAt: movies.updatedAt,
    })
    .from(movies)
    .where(eq(movies.uploaderId, userId))
    .orderBy(desc(movies.updatedAt))
    .limit(50);
}
export async function listJobsForUser(userId: string) {
  return getDb()
    .select({
      id: transcodeJobs.id,
      movieId: movies.id,
      title: movies.canonicalTitle,
      state: transcodeJobs.state,
      attempt: transcodeJobs.attempt,
      errorCode: transcodeJobs.errorCode,
      errorMessage: transcodeJobs.errorMessage,
      updatedAt: transcodeJobs.updatedAt,
    })
    .from(transcodeJobs)
    .innerJoin(movies, eq(movies.id, transcodeJobs.movieId))
    .where(eq(movies.uploaderId, userId))
    .orderBy(desc(transcodeJobs.updatedAt))
    .limit(50);
}
export async function getOwnedJob(id: string, userId: string) {
  const [row] = await getDb()
    .select({ job: transcodeJobs, movieUploaderId: movies.uploaderId })
    .from(transcodeJobs)
    .innerJoin(movies, eq(movies.id, transcodeJobs.movieId))
    .where(and(eq(transcodeJobs.id, id), eq(movies.uploaderId, userId)))
    .limit(1);
  return row?.job ?? null;
}
export async function retryJob(id: string) {
  await getDb()
    .update(transcodeJobs)
    .set({
      state: "QUEUED",
      attempt: sql`${transcodeJobs.attempt} + 1`,
      errorCode: null,
      errorMessage: null,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(transcodeJobs.id, id));
}

export async function getJob(id: string) {
  const [row] = await getDb()
    .select()
    .from(transcodeJobs)
    .where(eq(transcodeJobs.id, id))
    .limit(1);
  return row ?? null;
}

export async function advanceJob(input: {
  id: string;
  state: "INSPECTING" | "TRANSCODING" | "PACKAGING" | "COMPLETED" | "FAILED";
  providerJobId?: string;
  errorCode?: string;
  errorMessage?: string;
}) {
  const now = new Date().toISOString();
  await getDb()
    .update(transcodeJobs)
    .set({
      state: input.state,
      providerJobId: input.providerJobId,
      errorCode: input.errorCode ?? null,
      errorMessage: input.errorMessage?.slice(0, 2000) ?? null,
      startedAt: input.state === "INSPECTING" ? now : undefined,
      completedAt:
        input.state === "COMPLETED" || input.state === "FAILED"
          ? now
          : undefined,
      updatedAt: now,
    })
    .where(eq(transcodeJobs.id, input.id));
}

export async function recordDerivedAssets(input: {
  jobId: string;
  movieId: string;
  assets: {
    kind: "HLS_MANIFEST" | "DASH_MANIFEST" | "THUMBNAIL" | "SUBTITLE" | "AUDIO";
    storageKey: string;
    mimeType: string;
    bytes: number;
    language?: string;
  }[];
}) {
  const db = getDb();
  const writes = input.assets.map((asset) =>
    db
      .insert(movieAssets)
      .values({
        id: crypto.randomUUID(),
        movieId: input.movieId,
        kind: asset.kind,
        storageKey: asset.storageKey,
        mimeType: asset.mimeType,
        bytes: asset.bytes,
        language: asset.language,
        status: "READY" as const,
      })
      .onConflictDoNothing(),
  );
  await Promise.all(writes);
  await db.batch([
    db
      .update(transcodeJobs)
      .set({
        state: "COMPLETED",
        completedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      .where(eq(transcodeJobs.id, input.jobId)),
    db
      .update(movies)
      .set({ state: "PENDING_REVIEW", updatedAt: new Date().toISOString() })
      .where(and(eq(movies.id, input.movieId), eq(movies.state, "PROCESSING"))),
  ]);
}
