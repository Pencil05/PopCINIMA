import { canTransitionProcessing } from "@/domain/media-ingestion";
import {
  advanceJob,
  getJob,
  recordDerivedAssets,
} from "@/lib/media/repository";
import { rateLimitPolicies } from "@/domain/production-readiness";
import {
  enforceRateLimit,
  rateLimitResponse,
  readJsonBody,
  RequestBodyError,
} from "@/lib/security/request";
import { structuredLog } from "@/lib/observability";

export const dynamic = "force-dynamic";

function authorized(request: Request) {
  const secret = process.env.PROCESSING_WORKER_SECRET;
  return Boolean(
    secret && request.headers.get("authorization") === `Bearer ${secret}`,
  );
}

export async function POST(request: Request) {
  if (!authorized(request))
    return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const rate = await enforceRateLimit({
    policy: rateLimitPolicies.worker,
    subject: "processing-worker",
  });
  if (!rate.allowed) return rateLimitResponse(rate);
  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(request, 128 * 1024);
  } catch (error) {
    if (error instanceof RequestBodyError)
      return Response.json({ error: error.code }, { status: error.status });
    throw error;
  }
  const id = String(body.id ?? "");
  const nextState = String(body.state ?? "");
  const job = await getJob(id);
  if (!job) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  if (job.state === nextState) return Response.json({ job, idempotent: true });
  if (!canTransitionProcessing(job.state, nextState))
    return Response.json(
      { error: "INVALID_JOB_TRANSITION", from: job.state, to: nextState },
      { status: 409 },
    );
  if (nextState === "COMPLETED") {
    const assets = Array.isArray(body.assets)
      ? body.assets.filter(
          (
            asset,
          ): asset is {
            kind:
              | "HLS_MANIFEST"
              | "DASH_MANIFEST"
              | "THUMBNAIL"
              | "SUBTITLE"
              | "AUDIO";
            storageKey: string;
            mimeType: string;
            bytes: number;
            language?: string;
          } =>
            Boolean(
              asset &&
                typeof asset === "object" &&
                [
                  "HLS_MANIFEST",
                  "DASH_MANIFEST",
                  "THUMBNAIL",
                  "SUBTITLE",
                  "AUDIO",
                ].includes(String((asset as Record<string, unknown>).kind)) &&
                String(
                  (asset as Record<string, unknown>).storageKey,
                ).startsWith(`private/derived/${job.movieId}/`) &&
                typeof (asset as Record<string, unknown>).mimeType ===
                  "string" &&
                Number.isSafeInteger((asset as Record<string, unknown>).bytes),
            ),
        )
      : [];
    if (
      !assets.some((asset) => asset.kind === "HLS_MANIFEST") ||
      !assets.some((asset) => asset.kind === "THUMBNAIL")
    )
      return Response.json(
        { error: "REQUIRED_OUTPUTS_MISSING" },
        { status: 400 },
      );
    await recordDerivedAssets({ jobId: job.id, movieId: job.movieId, assets });
    return Response.json({ completed: true, movieState: "PENDING_REVIEW" });
  }
  await advanceJob({
    id,
    state: nextState as "INSPECTING" | "TRANSCODING" | "PACKAGING" | "FAILED",
    providerJobId:
      typeof body.providerJobId === "string" ? body.providerJobId : undefined,
    errorCode: typeof body.errorCode === "string" ? body.errorCode : undefined,
    errorMessage:
      typeof body.errorMessage === "string" ? body.errorMessage : undefined,
  });
  structuredLog({
    level: nextState === "FAILED" ? "ERROR" : "INFO",
    event: "media.processing.transition",
    requestId: request.headers.get("x-request-id"),
    targetId: id,
    outcome: nextState,
    errorCode: typeof body.errorCode === "string" ? body.errorCode : undefined,
  });
  return Response.json({ updated: true, state: nextState });
}
