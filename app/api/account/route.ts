import { getCurrentUser } from "@/lib/auth/current-user";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user)
    return Response.json(
      { error: "UNAUTHENTICATED" },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  return Response.json({ user }, { headers: { "cache-control": "no-store" } });
}
