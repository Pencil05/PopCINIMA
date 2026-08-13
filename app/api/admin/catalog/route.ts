import { authorizeRequest } from "@/lib/auth/authorize";
import { recordAudit } from "@/lib/audit";
import {
  createCatalogEntity,
  deleteCatalogEntity,
  getMovieState,
  listCatalogEntities,
  updateCatalogEntity,
} from "@/lib/catalog/admin-repository";
import {
  canTransitionPublication,
  type PublicationState,
} from "@/domain/publication";
import {
  CatalogValidationError,
  isCatalogEntityType,
  validateCatalogInput,
} from "@/lib/catalog/validation";

export const dynamic = "force-dynamic";

function entityFrom(request: Request) {
  const entity = new URL(request.url).searchParams.get("entity");
  return isCatalogEntityType(entity) ? entity : null;
}

export async function GET(request: Request) {
  const authorization = await authorizeRequest("catalog:manage", {
    action: "catalog.list",
    targetType: "catalog",
    targetId: "collection",
    requestId: request.headers.get("x-request-id"),
  });
  if (!authorization.allowed) return authorization.response;
  const entity = entityFrom(request);
  if (!entity)
    return Response.json({ error: "INVALID_ENTITY" }, { status: 400 });
  return Response.json(
    { entity, records: await listCatalogEntities(entity) },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const authorization = await authorizeRequest("catalog:manage", {
    action: "catalog.create",
    targetType: "catalog",
    targetId: "new",
    requestId: request.headers.get("x-request-id"),
  });
  if (!authorization.allowed) return authorization.response;
  const entity = entityFrom(request);
  if (!entity)
    return Response.json({ error: "INVALID_ENTITY" }, { status: 400 });
  try {
    const input = validateCatalogInput(entity, await request.json());
    const record = await createCatalogEntity(
      entity,
      input,
      authorization.user.id,
    );
    await recordAudit({
      actorId: authorization.user.id,
      action: "catalog.create",
      targetType: entity,
      targetId: String(record.id),
      outcome: "SUCCESS",
      metadata: { slug: String(record.slug) },
    });
    return Response.json({ record }, { status: 201 });
  } catch (error) {
    if (error instanceof CatalogValidationError || error instanceof SyntaxError)
      return Response.json(
        { error: "INVALID_INPUT", message: error.message },
        { status: 400 },
      );
    throw error;
  }
}

export async function DELETE(request: Request) {
  const authorization = await authorizeRequest("catalog:manage", {
    action: "catalog.delete",
    targetType: "catalog",
    targetId: "unknown",
    requestId: request.headers.get("x-request-id"),
  });
  if (!authorization.allowed) return authorization.response;
  const entity = entityFrom(request);
  const id = new URL(request.url).searchParams.get("id");
  const confirmation = request.headers.get("x-confirm-catalog-delete");
  if (!entity || !id)
    return Response.json({ error: "INVALID_REQUEST" }, { status: 400 });
  if (confirmation !== id)
    return Response.json({ error: "CONFIRMATION_REQUIRED" }, { status: 409 });
  await deleteCatalogEntity(entity, id);
  await recordAudit({
    actorId: authorization.user.id,
    action: "catalog.delete",
    targetType: entity,
    targetId: id,
    outcome: "SUCCESS",
  });
  return new Response(null, { status: 204 });
}

export async function PATCH(request: Request) {
  const authorization = await authorizeRequest("catalog:manage", {
    action: "catalog.update",
    targetType: "catalog",
    targetId: "unknown",
    requestId: request.headers.get("x-request-id"),
  });
  if (!authorization.allowed) return authorization.response;
  const entity = entityFrom(request);
  const id = new URL(request.url).searchParams.get("id");
  if (!entity || !id)
    return Response.json({ error: "INVALID_REQUEST" }, { status: 400 });
  try {
    const input = validateCatalogInput(entity, await request.json());
    if (entity === "movies") {
      const currentState = await getMovieState(id);
      if (!currentState)
        return Response.json({ error: "NOT_FOUND" }, { status: 404 });
      if (
        !canTransitionPublication(currentState, input.state as PublicationState)
      )
        return Response.json(
          {
            error: "INVALID_LIFECYCLE_TRANSITION",
            from: currentState,
            to: input.state,
          },
          { status: 409 },
        );
    }
    const record = await updateCatalogEntity(entity, id, input);
    await recordAudit({
      actorId: authorization.user.id,
      action: "catalog.update",
      targetType: entity,
      targetId: id,
      outcome: "SUCCESS",
      metadata: { slug: String(record.slug) },
    });
    return Response.json({ record });
  } catch (error) {
    if (error instanceof CatalogValidationError || error instanceof SyntaxError)
      return Response.json(
        { error: "INVALID_INPUT", message: error.message },
        { status: 400 },
      );
    throw error;
  }
}
