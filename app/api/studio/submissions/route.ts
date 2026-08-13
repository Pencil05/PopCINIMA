import { authorizeRequest } from "@/lib/auth/authorize";
import { recordAudit } from "@/lib/audit";
import { createSubmission, listSubmissions } from "@/lib/media/repository";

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
    { submissions: await listSubmissions(authorization.user.id) },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const authorization = await authorizeRequest("upload:create", {
    action: "studio.submission.create",
    targetType: "movie",
    targetId: "new",
    requestId: request.headers.get("x-request-id"),
  });
  if (!authorization.allowed) return authorization.response;
  const body = (await request.json()) as Record<string, unknown>;
  const required = [
    "title",
    "slug",
    "synopsis",
    "rightsOwner",
    "licenseType",
    "rightsStart",
    "evidenceReference",
  ];
  if (
    required.some(
      (key) => typeof body[key] !== "string" || !String(body[key]).trim(),
    )
  )
    return Response.json(
      { error: "RIGHTS_AND_METADATA_REQUIRED" },
      { status: 400 },
    );
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(body.slug)))
    return Response.json({ error: "INVALID_SLUG" }, { status: 400 });
  const record = await createSubmission({
    userId: authorization.user.id,
    title: String(body.title).slice(0, 200),
    slug: String(body.slug),
    synopsis: String(body.synopsis).slice(0, 10000),
    rightsOwner: String(body.rightsOwner).slice(0, 200),
    licenseType: String(body.licenseType).slice(0, 100),
    territories: Array.isArray(body.territories)
      ? body.territories
          .filter((value): value is string => typeof value === "string")
          .slice(0, 250)
      : [],
    rightsStart: String(body.rightsStart),
    rightsEnd:
      typeof body.rightsEnd === "string" && body.rightsEnd
        ? body.rightsEnd
        : null,
    evidenceReference: String(body.evidenceReference).slice(0, 500),
  });
  await recordAudit({
    actorId: authorization.user.id,
    action: "studio.submission.create",
    targetType: "movie",
    targetId: record.id,
    outcome: "SUCCESS",
  });
  return Response.json({ submission: record }, { status: 201 });
}
