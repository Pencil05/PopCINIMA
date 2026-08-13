import { authorizeRequest } from "@/lib/auth/authorize";
import { canRetryProcessing } from "@/domain/media-ingestion";
import { recordAudit } from "@/lib/audit";
import { getOwnedJob, retryJob } from "@/lib/media/repository";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await authorizeRequest("upload:create", {
    action: "studio.processing.retry",
    targetType: "transcode_job",
    targetId: "unknown",
  });
  if (!auth.allowed) return auth.response;
  const body = (await request.json()) as Record<string, unknown>;
  const id = String(body.id ?? "");
  const job = await getOwnedJob(id, auth.user.id);
  if (!job) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  if (!canRetryProcessing(job))
    return Response.json({ error: "RETRY_NOT_ALLOWED" }, { status: 409 });
  await retryJob(id);
  await recordAudit({
    actorId: auth.user.id,
    action: "studio.processing.retry",
    targetType: "transcode_job",
    targetId: id,
    outcome: "SUCCESS",
    metadata: { previousAttempt: job.attempt },
  });
  return Response.json({ queued: true });
}
