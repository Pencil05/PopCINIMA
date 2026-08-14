import { claimNextMediaJob } from "@/lib/media/repository";
import { getDb } from "@/db";
import { movieAssets } from "@/db/schema";
import { eq } from "drizzle-orm";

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
  const workerId =
    request.headers.get("x-processing-worker-id")?.slice(0, 128) ||
    "anonymous-worker";
  const job = await claimNextMediaJob(workerId);
  if (!job) return new Response(null, { status: 204 });
  const [source] = await getDb()
    .select()
    .from(movieAssets)
    .where(eq(movieAssets.id, job.sourceAssetId))
    .limit(1);
  if (!source || source.status !== "QUARANTINED")
    return Response.json(
      { error: "INVALID_QUARANTINE_SOURCE" },
      { status: 409 },
    );
  return Response.json({
    job: {
      id: job.id,
      movieId: job.movieId,
      attempt: job.attempt,
      leaseExpiresAt: job.leaseExpiresAt,
      source: {
        assetId: source.id,
        storageKey: source.storageKey,
        declaredMimeType: source.mimeType,
        declaredBytes: source.bytes,
      },
    },
  });
}
