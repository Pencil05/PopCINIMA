import { getCurrentUser } from "@/lib/auth/current-user";
import {
  getDeliverablePlacement,
  recordAdEvent,
} from "@/lib/advertising/repository";
const eventTypes = new Set([
  "IMPRESSION",
  "CLICK",
  "PLAYBACK_START",
  "PLAYBACK_COMPLETE",
]);
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user)
    return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  const body = (await request.json()) as Record<string, unknown>;
  const type = String(body.type);
  const key = String(body.key);
  if (!eventTypes.has(type))
    return Response.json({ error: "INVALID_EVENT" }, { status: 400 });
  const placement = await getDeliverablePlacement(key);
  if (
    !placement ||
    placement.placementId !== body.placementId ||
    placement.creativeId !== body.creativeId
  )
    return Response.json({ error: "INVALID_PLACEMENT" }, { status: 404 });
  const viewerHash = await sha256(
    `${user.id}:${new Date().toISOString().slice(0, 10)}`,
  );
  await recordAdEvent({
    placementId: placement.placementId,
    creativeId: placement.creativeId,
    type: type as
      | "IMPRESSION"
      | "CLICK"
      | "PLAYBACK_START"
      | "PLAYBACK_COMPLETE",
    viewerHash,
  });
  return Response.json({
    recorded: true,
    destinationUrl: type === "CLICK" ? placement.destinationUrl : undefined,
  });
}
async function sha256(value: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  )
    .join("")
    .slice(0, 24);
}
