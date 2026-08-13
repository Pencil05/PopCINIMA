import { authorizeRequest } from "@/lib/auth/authorize";
import { updatePlaybackTelemetry } from "@/lib/playback/repository";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await authorizeRequest("playback:watch");
  if (!auth.allowed) return auth.response;
  const body = (await request.json()) as Record<string, unknown>;
  const id = String(body.sessionId ?? "");
  if (!id) return Response.json({ error: "INVALID_SESSION" }, { status: 400 });
  const startupMs = Number(body.startupMs);
  const bufferingEvents = Number(body.bufferingEvents);
  await updatePlaybackTelemetry({
    id,
    userId: auth.user.id,
    startupMs:
      Number.isSafeInteger(startupMs) && startupMs >= 0
        ? Math.min(startupMs, 120000)
        : undefined,
    bufferingEvents:
      Number.isSafeInteger(bufferingEvents) && bufferingEvents >= 0
        ? Math.min(bufferingEvents, 10000)
        : undefined,
    fatalErrorCode:
      typeof body.fatalErrorCode === "string" ? body.fatalErrorCode : undefined,
    ended: body.ended === true,
  });
  return Response.json({ recorded: true });
}
