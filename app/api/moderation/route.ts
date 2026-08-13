import { authorizeRequest } from "@/lib/auth/authorize";
import { recordAudit } from "@/lib/audit";
import { requiresExplicitConfirmation } from "@/domain/moderation";
import {
  applyModerationAction,
  listModerationDashboard,
  reviewRights,
  type ModerationAction,
} from "@/lib/moderation/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await authorizeRequest("moderation:manage");
  if (!auth.allowed) return auth.response;
  return Response.json(await listModerationDashboard(), {
    headers: { "cache-control": "no-store" },
  });
}

export async function PATCH(request: Request) {
  const auth = await authorizeRequest("moderation:manage", {
    action: "moderation.action",
    targetType: "case",
    targetId: "unknown",
  });
  if (!auth.allowed) return auth.response;
  const body = (await request.json()) as Record<string, unknown>;
  const caseId = typeof body.caseId === "string" ? body.caseId : "";
  const action = typeof body.action === "string" ? body.action : "";
  const note = typeof body.note === "string" ? body.note.trim() : "";
  if (
    !caseId ||
    !["SUSPEND", "RESTORE", "RESOLVE", "DISMISS", "NOTE"].includes(action) ||
    note.length < 10 ||
    note.length > 2000
  )
    return Response.json(
      { error: "INVALID_MODERATION_ACTION" },
      { status: 400 },
    );
  if (
    requiresExplicitConfirmation(action) &&
    request.headers.get("x-confirm-moderation-action") !== `${action}:${caseId}`
  )
    return Response.json(
      { error: "EXPLICIT_CONFIRMATION_REQUIRED" },
      { status: 409 },
    );
  try {
    const result = await applyModerationAction({
      caseId,
      actorId: auth.user.id,
      action: action as ModerationAction,
      note,
    });
    await recordAudit({
      actorId: auth.user.id,
      action: `moderation.${action.toLowerCase()}`,
      targetType: "case",
      targetId: caseId,
      outcome: "SUCCESS",
      metadata: { result: result.state },
      requestId: request.headers.get("x-request-id"),
    });
    return Response.json(
      { caseId, action, result },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "MODERATION_FAILED" },
      { status: 409 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await authorizeRequest("moderation:manage");
  if (!auth.allowed) return auth.response;
  const body = (await request.json()) as Record<string, unknown>;
  if (
    typeof body.movieId !== "string" ||
    !["APPROVED", "REJECTED"].includes(String(body.status)) ||
    typeof body.findings !== "string" ||
    body.findings.trim().length < 10
  )
    return Response.json({ error: "INVALID_RIGHTS_REVIEW" }, { status: 400 });
  const result = await reviewRights({
    movieId: body.movieId,
    reviewerId: auth.user.id,
    status: body.status as "APPROVED" | "REJECTED",
    findings: body.findings,
    nextReviewAt:
      typeof body.nextReviewAt === "string" ? body.nextReviewAt : null,
  });
  await recordAudit({
    actorId: auth.user.id,
    action: `rights.review.${String(body.status).toLowerCase()}`,
    targetType: "movie",
    targetId: body.movieId,
    outcome: "SUCCESS",
    metadata: { publicationSuspended: result.publicationSuspended },
  });
  return Response.json(result, { status: 201 });
}
