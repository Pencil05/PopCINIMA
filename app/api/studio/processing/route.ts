import { authorizeRequest } from "@/lib/auth/authorize";
import { listJobsForUser } from "@/lib/media/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await authorizeRequest("upload:create");
  if (!auth.allowed) return auth.response;
  return Response.json(
    { jobs: await listJobsForUser(auth.user.id) },
    { headers: { "cache-control": "no-store" } },
  );
}
