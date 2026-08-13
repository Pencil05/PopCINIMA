import type { Permission, Role } from "@/domain/access-control";

export type AuthenticatedIdentity = {
  subject: string;
  email: string;
  displayName: string;
};

export type CurrentUser = {
  id: string;
  email: string;
  displayName: string;
  status: "ACTIVE" | "SUSPENDED" | "DELETED";
  roles: Role[];
  permissions: Permission[];
};
