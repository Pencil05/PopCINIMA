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

export function hasPermission(
  userRoles: readonly Role[],
  permission: Permission,
): boolean {
  return userRoles.some((role) => rolePermissions[role].has(permission));
}
