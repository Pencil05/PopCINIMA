import { authorizeRequest } from "@/lib/auth/authorize";
import { recordAudit } from "@/lib/audit";
import {
  completeUpload,
  getOwnedUpload,
  listUploadParts,
} from "@/lib/media/repository";
import { R2MediaStorage } from "@/lib/media/storage";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await authorizeRequest("upload:create", {
    action: "studio.upload.complete",
    targetType: "upload_session",
    targetId: "unknown",
  });
  if (!auth.allowed) return auth.response;
  const body = (await request.json()) as Record<string, unknown>;
  const sessionId = String(body.sessionId ?? "");
  const session = await getOwnedUpload(sessionId, auth.user.id);
  if (!session) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  if (session.status !== "UPLOADING")
    return Response.json({ error: "UPLOAD_NOT_ACTIVE" }, { status: 409 });
  const parts = await listUploadParts(sessionId);
  if (parts.length !== session.totalParts)
    return Response.json(
      {
        error: "PARTS_INCOMPLETE",
        completedParts: parts.length,
        totalParts: session.totalParts,
      },
      { status: 409 },
    );
  const ordered = parts.sort((a, b) => a.partNumber - b.partNumber);
  await new R2MediaStorage().completeMultipartUpload({
    objectKey: session.objectKey,
    uploadId: session.providerUploadId,
    parts: ordered.map((part) => ({
      partNumber: part.partNumber,
      etag: part.etag,
    })),
  });
  const result = await completeUpload({
    sessionId,
    movieId: session.movieId,
    assetId: session.assetId,
  });
  await recordAudit({
    actorId: auth.user.id,
    action: "studio.upload.complete",
    targetType: "upload_session",
    targetId: sessionId,
    outcome: "SUCCESS",
    metadata: { movieId: session.movieId, jobId: result.jobId },
  });
  return Response.json({
    completed: true,
    movieState: "PROCESSING",
    sourceStatus: "QUARANTINED",
    jobId: result.jobId,
  });
}
