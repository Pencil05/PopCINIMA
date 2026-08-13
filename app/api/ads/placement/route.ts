import { getDeliverablePlacement } from "@/lib/advertising/repository";
import { getCurrentUser } from "@/lib/auth/current-user";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const key = new URL(request.url).searchParams.get("key") ?? "";
  const user = await getCurrentUser();
  const viewerHash = user
    ? await sha256(`${user.id}:${new Date().toISOString().slice(0, 10)}`)
    : undefined;
  const placement = await getDeliverablePlacement(key, new Date(), viewerHash);
  return placement
    ? Response.json(
        { placement },
        { headers: { "cache-control": "private, no-store" } },
      )
    : new Response(null, { status: 204 });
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
