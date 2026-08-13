import { authorizeRequest } from "@/lib/auth/authorize";
import {
  getOwnedUpload,
  getOwnedUploadByProvider,
  recordUploadPart,
} from "@/lib/media/repository";
import { R2MediaStorage } from "@/lib/media/storage";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await authorizeRequest("upload:create");
  if (!auth.allowed) return auth.response;
  const body = (await request.json()) as Record<string, unknown>;
  const uploadId = String(body.uploadId ?? "");
  const partNumber = Number(body.partNumber);
  const session = await getOwnedUploadByProvider(uploadId, auth.user.id);
  if (!session) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  if (
    session.status !== "UPLOADING" ||
    new Date(session.expiresAt) <= new Date()
  )
    return Response.json({ error: "UPLOAD_NOT_ACTIVE" }, { status: 409 });
  if (
    !Number.isInteger(partNumber) ||
    partNumber < 1 ||
    partNumber > session.totalParts
  )
    return Response.json({ error: "INVALID_PART" }, { status: 400 });
  const url = await new R2MediaStorage().signUploadPart({
    objectKey: session.objectKey,
    uploadId,
    partNumber,
    expiresInSeconds: 900,
  });
  return Response.json({ url: url.toString(), expiresInSeconds: 900 });
}

export async function PUT(request: Request) {
  const auth = await authorizeRequest("upload:create");
  if (!auth.allowed) return auth.response;
  const body = (await request.json()) as Record<string, unknown>;
  const sessionId = String(body.sessionId ?? "");
  const session = await getOwnedUpload(sessionId, auth.user.id);
  if (!session) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  const partNumber = Number(body.partNumber);
  const bytes = Number(body.bytes);
  const etag = String(body.etag ?? "");
  if (
    !Number.isInteger(partNumber) ||
    partNumber < 1 ||
    partNumber > session.totalParts ||
    !etag ||
    !Number.isSafeInteger(bytes) ||
    bytes <= 0 ||
    bytes > session.partSizeBytes
  )
    return Response.json({ error: "INVALID_PART_RECEIPT" }, { status: 400 });
  await recordUploadPart({
    sessionId,
    partNumber,
    etag,
    bytes,
    checksum: typeof body.checksum === "string" ? body.checksum : undefined,
  });
  return Response.json({ recorded: true });
}
