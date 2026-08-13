import { and, eq, inArray } from "drizzle-orm";
import {
  getPermissions,
  type Role,
  roles as validRoles,
} from "@/domain/access-control";
import { getDb } from "@/db";
import { profiles, roles, userRoles, users } from "@/db/schema";
import { getBootstrapRoles } from "./bootstrap";
import { getAuthenticatedIdentity } from "./identity";
import type { CurrentUser } from "./types";

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const identity = await getAuthenticatedIdentity();
  if (!identity) return null;

  const db = getDb();
  const id = `usr_${await sha256(identity.subject)}`;
  await db
    .insert(users)
    .values({
      id,
      externalSubject: identity.subject,
      email: identity.email,
      displayName: identity.displayName,
    })
    .onConflictDoUpdate({
      target: users.externalSubject,
      set: {
        email: identity.email,
        displayName: identity.displayName,
        updatedAt: new Date().toISOString(),
      },
    });
  await db.insert(profiles).values({ userId: id }).onConflictDoNothing();

  const bootstrapRoles = getBootstrapRoles(identity.email);
  if (bootstrapRoles.length) {
    const roleRows = await db
      .select({ id: roles.id, key: roles.key })
      .from(roles)
      .where(inArray(roles.key, bootstrapRoles));
    if (roleRows.length) {
      await db
        .insert(userRoles)
        .values(roleRows.map((role) => ({ userId: id, roleId: role.id })))
        .onConflictDoNothing();
    }
  }

  const [account] = await db
    .select()
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  if (!account) return null;

  const roleRows = await db
    .select({ key: roles.key })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(and(eq(userRoles.userId, id), inArray(roles.key, validRoles)));
  const assignedRoles = roleRows.map((row) => row.key as Role);
  const effectiveRoles = assignedRoles.length
    ? assignedRoles
    : (["USER"] satisfies Role[]);

  return {
    id: account.id,
    email: account.email,
    displayName: account.displayName,
    status: account.status,
    roles: effectiveRoles,
    permissions: getPermissions(effectiveRoles),
  };
}

async function sha256(value: string): Promise<string> {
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
