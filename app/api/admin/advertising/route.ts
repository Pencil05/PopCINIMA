import { authorizeRequest } from "@/lib/auth/authorize";
import { recordAudit } from "@/lib/audit";
import {
  createCampaignBundle,
  listAdvertisingDashboard,
  updateCampaignStatus,
} from "@/lib/advertising/repository";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const auth = await authorizeRequest("advertising:manage");
  if (!auth.allowed) return auth.response;
  const url = new URL(request.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  return Response.json(
    await listAdvertisingDashboard(
      from ? new Date(from) : undefined,
      to ? new Date(to) : undefined,
    ),
    { headers: { "cache-control": "no-store" } },
  );
}
export async function POST(request: Request) {
  const auth = await authorizeRequest("advertising:manage", {
    action: "advertising.create",
    targetType: "campaign",
    targetId: "new",
  });
  if (!auth.allowed) return auth.response;
  try {
    const result = await createCampaignBundle(await request.json());
    await recordAudit({
      actorId: auth.user.id,
      action: "advertising.create",
      targetType: "campaign",
      targetId: result.campaignId,
      outcome: "SUCCESS",
    });
    return Response.json({ result }, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "INVALID_CAMPAIGN" },
      { status: 400 },
    );
  }
}
export async function PATCH(request: Request) {
  const auth = await authorizeRequest("advertising:manage", {
    action: "advertising.status",
    targetType: "campaign",
    targetId: "unknown",
  });
  if (!auth.allowed) return auth.response;
  const body = (await request.json()) as {
    id?: string;
    status?: "DRAFT" | "ACTIVE" | "PAUSED" | "COMPLETED";
  };
  if (
    !body.id ||
    !body.status ||
    !["DRAFT", "ACTIVE", "PAUSED", "COMPLETED"].includes(body.status)
  )
    return Response.json({ error: "INVALID_STATUS" }, { status: 400 });
  await updateCampaignStatus(body.id, body.status);
  await recordAudit({
    actorId: auth.user.id,
    action: "advertising.status",
    targetType: "campaign",
    targetId: body.id,
    outcome: "SUCCESS",
    metadata: { status: body.status },
  });
  return Response.json({ id: body.id, status: body.status });
}
