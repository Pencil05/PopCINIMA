import { and, desc, eq, lte, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  mediaProcessingLogs,
  movieAssets,
  movies,
  rightsRecords,
  transcodeJobs,
  uploadQuotaReservations,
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

export async function reserveUploadQuota(input: {
  userId: string;
  bytes: number;
  expiresAt: string;
}) {
  const id = crypto.randomUUID();
  // A single conditional INSERT prevents concurrent requests from oversubscribing one uploader.
  const result = await getDb().run(sql`
    INSERT INTO upload_quota_reservations (id, uploader_id, bytes, status, expires_at)
    SELECT ${id}, ${input.userId}, ${input.bytes}, 'RESERVED', ${input.expiresAt}
    WHERE
      (SELECT count(*) FROM upload_quota_reservations WHERE uploader_id = ${input.userId} AND status IN ('RESERVED','CONFIRMED') AND expires_at > CURRENT_TIMESTAMP) < 10
      AND
      (SELECT coalesce(sum(bytes), 0) FROM upload_quota_reservations WHERE uploader_id = ${input.userId} AND status IN ('RESERVED','CONFIRMED') AND expires_at > CURRENT_TIMESTAMP) + ${input.bytes} <= ${100 * 1024 * 1024 * 1024}
  `);
  if (!result.meta.changes) return null;
  return id;
}

export async function confirmUploadQuotaReservation(id: string) {
  await getDb()
    .update(uploadQuotaReservations)
    .set({ status: "CONFIRMED", updatedAt: new Date().toISOString() })
    .where(eq(uploadQuotaReservations.id, id));
}

export async function releaseUploadQuotaReservation(id: string) {
  await getDb()
    .update(uploadQuotaReservations)
    .set({ status: "RELEASED", updatedAt: new Date().toISOString() })
    .where(eq(uploadQuotaReservations.id, id));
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
      .set({ status: "QUARANTINED", updatedAt: now })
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

export async function logMediaJob(input: {
  jobId: string;
  level: "INFO" | "WARN" | "ERROR";
  event: string;
  details?: Record<string, unknown>;
}) {
  await getDb()
    .insert(mediaProcessingLogs)
    .values({
      id: crypto.randomUUID(),
      jobId: input.jobId,
      level: input.level,
      event: input.event,
      detailsJson: JSON.stringify(input.details ?? {}),
    });
}

/** Claims a queued or expired lease using a conditional update so workers cannot share a job. */
export async function claimNextMediaJob(workerId: string, leaseSeconds = 300) {
  const db = getDb();
  const now = new Date();
  const nowIso = now.toISOString();
  const [candidate] = await db
    .select()
    .from(transcodeJobs)
    .where(
      or(
        eq(transcodeJobs.state, "QUEUED"),
        and(
          eq(transcodeJobs.state, "INSPECTING"),
          lte(transcodeJobs.leaseExpiresAt, nowIso),
        ),
        and(
          eq(transcodeJobs.state, "TRANSCODING"),
          lte(transcodeJobs.leaseExpiresAt, nowIso),
        ),
      ),
    )
    .orderBy(transcodeJobs.createdAt)
    .limit(1);
  if (!candidate || candidate.attempt >= candidate.maxAttempts) return null;
  const leaseExpiresAt = new Date(
    now.getTime() + leaseSeconds * 1000,
  ).toISOString();
  const result = await db
    .update(transcodeJobs)
    .set({
      state: "INSPECTING",
      leaseOwner: workerId,
      leaseExpiresAt,
      lastHeartbeatAt: nowIso,
      attempt: candidate.attempt + 1,
      startedAt: candidate.startedAt ?? nowIso,
      updatedAt: nowIso,
    })
    .where(
      and(
        eq(transcodeJobs.id, candidate.id),
        eq(transcodeJobs.state, candidate.state),
      ),
    )
    .returning();
  const job = result[0];
  if (!job) return null;
  await logMediaJob({
    jobId: job.id,
    level: "INFO",
    event: "job.claimed",
    details: { workerId, attempt: job.attempt, leaseExpiresAt },
  });
  return job;
}

export async function heartbeatMediaJob(
  jobId: string,
  workerId: string,
  leaseSeconds = 300,
) {
  const now = new Date();
  const leaseExpiresAt = new Date(
    now.getTime() + leaseSeconds * 1000,
  ).toISOString();
  await getDb()
    .update(transcodeJobs)
    .set({
      leaseExpiresAt,
      lastHeartbeatAt: now.toISOString(),
      updatedAt: now.toISOString(),
    })
    .where(
      and(eq(transcodeJobs.id, jobId), eq(transcodeJobs.leaseOwner, workerId)),
    );
}

export async function failMediaJob(
  jobId: string,
  workerId: string,
  code: string,
  message: string,
) {
  const [job] = await getDb()
    .select()
    .from(transcodeJobs)
    .where(eq(transcodeJobs.id, jobId))
    .limit(1);
  if (!job || job.leaseOwner !== workerId) return;
  const terminal = job.attempt >= job.maxAttempts;
  await getDb()
    .update(transcodeJobs)
    .set({
      state: terminal ? "FAILED" : "QUEUED",
      errorCode: code,
      errorMessage: message.slice(0, 2000),
      leaseOwner: null,
      leaseExpiresAt: null,
      completedAt: terminal ? new Date().toISOString() : null,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(transcodeJobs.id, jobId));
  await logMediaJob({
    jobId,
    level: "ERROR",
    event: terminal ? "job.failed" : "job.retry_scheduled",
    details: { code, message },
  });
}
