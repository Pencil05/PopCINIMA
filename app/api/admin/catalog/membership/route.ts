import { authorizeRequest } from "@/lib/auth/authorize";
import { recordAudit } from "@/lib/audit";
import {
  listCategoryMemberships,
  removeCategoryMembership,
  upsertCategoryMembership,
} from "@/lib/catalog/memberships";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const auth = await authorizeRequest("catalog:manage");
  if (!auth.allowed) return auth.response;
  const categoryId = new URL(request.url).searchParams.get("categoryId");
  if (!categoryId)
    return Response.json({ error: "CATEGORY_ID_REQUIRED" }, { status: 400 });
  return Response.json({
    memberships: await listCategoryMemberships(categoryId),
  });
}
export async function PUT(request: Request) {
  const auth = await authorizeRequest("catalog:manage");
  if (!auth.allowed) return auth.response;
  const body = (await request.json()) as Record<string, unknown>;
  const categoryId = String(body.categoryId ?? ""),
    movieId = String(body.movieId ?? "");
  if (!categoryId || !movieId || !Number.isInteger(Number(body.sortOrder)))
    return Response.json({ error: "INVALID_MEMBERSHIP" }, { status: 400 });
  const status = body.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
  await upsertCategoryMembership({
    categoryId,
    movieId,
    sortOrder: Number(body.sortOrder),
    status,
    startsAt: body.startsAt ? String(body.startsAt) : null,
    endsAt: body.endsAt ? String(body.endsAt) : null,
  });
  await recordAudit({
    actorId: auth.user.id,
    action: "catalog.category.membership",
    targetType: "category",
    targetId: categoryId,
    outcome: "SUCCESS",
    metadata: { movieId, status },
  });
  return Response.json({ ok: true });
}
export async function DELETE(request: Request) {
  const auth = await authorizeRequest("catalog:manage");
  if (!auth.allowed) return auth.response;
  const url = new URL(request.url),
    categoryId = url.searchParams.get("categoryId"),
    movieId = url.searchParams.get("movieId");
  if (!categoryId || !movieId)
    return Response.json({ error: "INVALID_MEMBERSHIP" }, { status: 400 });
  await removeCategoryMembership(categoryId, movieId);
  return new Response(null, { status: 204 });
}
