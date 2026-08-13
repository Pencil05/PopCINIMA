import { authorizeRequest } from "@/lib/auth/authorize";
import { recordAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authorization = await authorizeRequest("users:manage", {
    action: "admin.users.list",
    targetType: "user",
    targetId: "collection",
    requestId: request.headers.get("x-request-id"),
  });
  if (!authorization.allowed) return authorization.response;
  await recordAudit({
    actorId: authorization.user.id,
    action: "admin.users.list",
    targetType: "user",
    targetId: "collection",
    outcome: "SUCCESS",
    requestId: request.headers.get("x-request-id"),
  });
  return Response.json(
    {
      users: [
        {
          id: authorization.user.id,
          email: authorization.user.email,
          status: authorization.user.status,
          roles: authorization.user.roles,
        },
      ],
    },
    { headers: { "cache-control": "no-store" } },
  );
}
