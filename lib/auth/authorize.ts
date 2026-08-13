import { authorize, type Permission } from "@/domain/access-control";
import { recordAudit } from "../audit";
import { getCurrentUser } from "./current-user";
import type { CurrentUser } from "./types";
import { structuredLog } from "../observability";

export type RequestAuthorization =
  | { allowed: true; user: CurrentUser }
  | { allowed: false; response: Response };

export async function authorizeRequest(
  permission: Permission,
  audit?: {
    action: string;
    targetType: string;
    targetId: string;
    requestId?: string | null;
  },
): Promise<RequestAuthorization> {
  const user = await getCurrentUser();
  const decision = authorize({
    authenticated: Boolean(user),
    status: user?.status ?? "ACTIVE",
    roles: user?.roles ?? ["GUEST"],
    permission,
  });

  if (decision.allowed && user) return { allowed: true, user };
  if (user && audit) {
    await recordAudit({
      actorId: user.id,
      action: audit.action,
      targetType: audit.targetType,
      targetId: audit.targetId,
      outcome: "DENIED",
      metadata: {
        permission,
        reason: decision.allowed ? "AUTHORIZATION_ERROR" : decision.reason,
      },
      requestId: audit.requestId,
    });
  }
  structuredLog({
    level: "WARN",
    event: "authorization.denied",
    requestId: audit?.requestId,
    actorId: user?.id,
    targetId: audit?.targetId,
    outcome: decision.allowed ? "AUTHORIZATION_ERROR" : decision.reason,
    metadata: { permission },
  });
  const status = decision.allowed
    ? 500
    : decision.reason === "UNAUTHENTICATED"
      ? 401
      : 403;
  return {
    allowed: false,
    response: Response.json(
      { error: decision.allowed ? "AUTHORIZATION_ERROR" : decision.reason },
      { status, headers: { "cache-control": "no-store" } },
    ),
  };
}
