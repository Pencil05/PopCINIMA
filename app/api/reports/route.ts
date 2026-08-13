import { getCurrentUser } from "@/lib/auth/current-user";
import { recordAudit } from "@/lib/audit";
import {
  reportCategories,
  validateContentReport,
  type ReportCategory,
} from "@/domain/moderation";
import { createContentReport } from "@/lib/moderation/repository";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user)
    return Response.json(
      { error: "UNAUTHENTICATED" },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  if (user.status !== "ACTIVE")
    return Response.json({ error: "ACCOUNT_UNAVAILABLE" }, { status: 403 });
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "INVALID_JSON" }, { status: 400 });
  }
  const errors = validateContentReport(body);
  if (errors.length)
    return Response.json({ error: "INVALID_REPORT", errors }, { status: 400 });
  const result = await createContentReport({
    reporterId: user.id,
    movieSlug: String(body.movieSlug),
    category: body.category as ReportCategory,
    description: String(body.description),
  });
  await recordAudit({
    actorId: user.id,
    action: "content.report",
    targetType: "movie",
    targetId: String(body.movieSlug),
    outcome: "SUCCESS",
    metadata: { category: String(body.category), caseId: result.caseId },
    requestId: request.headers.get("x-request-id"),
  });
  return Response.json(
    { ...result, status: "OPEN", categories: reportCategories },
    { status: 201, headers: { "cache-control": "no-store" } },
  );
}
