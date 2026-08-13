export const roles = [
  "GUEST",
  "USER",
  "UPLOADER",
  "CREATOR",
  "MODERATOR",
  "AD_MANAGER",
  "CONTENT_MANAGER",
  "ADMIN",
  "SUPER_ADMIN",
] as const;

export type Role = (typeof roles)[number];

export const permissions = [
  "catalog:read",
  "playback:watch",
  "watchlist:write",
  "upload:create",
  "catalog:manage",
  "moderation:manage",
  "advertising:manage",
  "users:manage",
  "settings:manage",
  "audit:read",
] as const;

export type Permission = (typeof permissions)[number];

const rolePermissions: Record<Role, ReadonlySet<Permission>> = {
  GUEST: new Set(["catalog:read"]),
  USER: new Set(["catalog:read", "playback:watch", "watchlist:write"]),
  UPLOADER: new Set([
    "catalog:read",
    "playback:watch",
    "watchlist:write",
    "upload:create",
  ]),
  CREATOR: new Set([
    "catalog:read",
    "playback:watch",
    "watchlist:write",
    "upload:create",
  ]),
  MODERATOR: new Set([
    "catalog:read",
    "playback:watch",
    "moderation:manage",
    "audit:read",
  ]),
  AD_MANAGER: new Set(["catalog:read", "playback:watch", "advertising:manage"]),
  CONTENT_MANAGER: new Set([
    "catalog:read",
    "playback:watch",
    "catalog:manage",
    "moderation:manage",
  ]),
  ADMIN: new Set([
    "catalog:read",
    "playback:watch",
    "catalog:manage",
    "moderation:manage",
    "advertising:manage",
    "users:manage",
    "audit:read",
  ]),
  SUPER_ADMIN: new Set(permissions),
};

export type AuthorizationDecision =
  | { allowed: true; permission: Permission }
  | {
      allowed: false;
      permission: Permission;
      reason: "UNAUTHENTICATED" | "SUSPENDED" | "FORBIDDEN";
    };

export function hasPermission(
  userRoles: readonly Role[],
  permission: Permission,
): boolean {
  return userRoles.some((role) => rolePermissions[role].has(permission));
}

export function authorize(input: {
  authenticated: boolean;
  status: "ACTIVE" | "SUSPENDED" | "DELETED";
  roles: readonly Role[];
  permission: Permission;
}): AuthorizationDecision {
  if (!input.authenticated) {
    return {
      allowed: false,
      permission: input.permission,
      reason: "UNAUTHENTICATED",
    };
  }
  if (input.status !== "ACTIVE") {
    return {
      allowed: false,
      permission: input.permission,
      reason: "SUSPENDED",
    };
  }
  if (!hasPermission(input.roles, input.permission)) {
    return {
      allowed: false,
      permission: input.permission,
      reason: "FORBIDDEN",
    };
  }
  return { allowed: true, permission: input.permission };
}

export function getPermissions(userRoles: readonly Role[]): Permission[] {
  return permissions.filter((permission) =>
    hasPermission(userRoles, permission),
  );
}
