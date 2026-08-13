import { authorizeRequest } from "@/lib/auth/authorize";
import { recordAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authorization = await authorizeRequest("upload:create", {
    action: "studio.submissions.list",
    targetType: "submission",
    targetId: "collection",
    requestId: request.headers.get("x-request-id"),
  });
  if (!authorization.allowed) return authorization.response;
  await recordAudit({
    actorId: authorization.user.id,
    action: "studio.submissions.list",
    targetType: "submission",
    targetId: "collection",
    outcome: "SUCCESS",
    requestId: request.headers.get("x-request-id"),
  });
  return Response.json(
    { submissions: [] },
    { headers: { "cache-control": "no-store" } },
  );
}
