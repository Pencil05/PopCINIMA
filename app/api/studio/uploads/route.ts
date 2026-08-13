import { authorizeRequest } from "@/lib/auth/authorize";
import { recordAudit } from "@/lib/audit";
import {
  calculateMultipartPlan,
  safeMediaObjectKey,
  validateUploadIntent,
  type UploadIntent,
} from "@/domain/media-ingestion";
import {
  rateLimitPolicies,
  uploadQuotaAvailable,
} from "@/domain/production-readiness";
import { R2MediaStorage } from "@/lib/media/storage";
import {
  createUpload,
  getOwnedMovie,
  getUploaderQuotaUsage,
} from "@/lib/media/repository";
import {
  enforceRateLimit,
  rateLimitResponse,
  readJsonBody,
  RequestBodyError,
} from "@/lib/security/request";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await authorizeRequest("upload:create", {
    action: "studio.upload.create",
    targetType: "upload_session",
    targetId: "new",
  });
  if (!auth.allowed) return auth.response;
  const rate = await enforceRateLimit({
    policy: rateLimitPolicies.upload,
    subject: auth.user.id,
  });
  if (!rate.allowed) return rateLimitResponse(rate);
  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(request, 8 * 1024);
  } catch (error) {
    if (error instanceof RequestBodyError)
      return Response.json({ error: error.code }, { status: error.status });
    throw error;
  }
  const movieId = String(body.movieId ?? "");
  const intent = String(body.intent ?? "") as UploadIntent;
  const filename = String(body.filename ?? "");
  const contentType = String(body.contentType ?? "");
  const bytes = Number(body.bytes);
  const movie = await getOwnedMovie(movieId, auth.user.id);
  if (!movie) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  if (!["DRAFT", "UPLOADING"].includes(movie.state))
    return Response.json({ error: "INVALID_MOVIE_STATE" }, { status: 409 });
  const errors = validateUploadIntent({ intent, filename, contentType, bytes });
  if (errors.length)
    return Response.json(
      { error: "INVALID_UPLOAD", details: errors },
      { status: 400 },
    );
  const usage = await getUploaderQuotaUsage(auth.user.id);
  if (!uploadQuotaAvailable({ ...usage, requestedBytes: bytes }))
    return Response.json(
      {
        error: "UPLOAD_QUOTA_EXCEEDED",
        limits: { activeSessions: 10, activeBytes: 100 * 1024 * 1024 * 1024 },
      },
      { status: 429, headers: { "retry-after": "3600" } },
    );
  const assetId = crypto.randomUUID();
  const extension = filename.split(".").pop() ?? "bin";
  const objectKey = safeMediaObjectKey({
    userId: auth.user.id,
    movieId,
    assetId,
    extension,
  });
  const plan = calculateMultipartPlan(bytes);
  const storage = new R2MediaStorage();
  const provider = await storage.createMultipartUpload({
    objectKey,
    contentType,
    bytes,
  });
  const expiresAt = new Date(Date.now() + 86400000).toISOString();
  const session = await createUpload({
    movieId,
    userId: auth.user.id,
    filename,
    contentType,
    bytes,
    objectKey,
    providerUploadId: provider.uploadId,
    ...plan,
    expiresAt,
    kind: intent,
    assetId,
  });
  await recordAudit({
    actorId: auth.user.id,
    action: "studio.upload.create",
    targetType: "upload_session",
    targetId: session.id,
    outcome: "SUCCESS",
    metadata: { movieId, bytes, totalParts: plan.totalParts },
  });
  return Response.json(
    {
      upload: {
        id: session.id,
        uploadId: provider.uploadId,
        partSizeBytes: plan.partSizeBytes,
        totalParts: plan.totalParts,
        expiresAt,
      },
    },
    { status: 201 },
  );
}
