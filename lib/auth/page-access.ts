import { redirect } from "next/navigation";
import { authorize, type Permission } from "@/domain/access-control";
import { chatGPTSignInPath } from "@/app/chatgpt-auth";
import { getCurrentUser } from "./current-user";
import type { CurrentUser } from "./types";

export async function requirePageUser(returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(chatGPTSignInPath(returnTo));
  return user;
}

export async function getPageAccess(
  permission: Permission,
  returnTo: string,
): Promise<
  | { allowed: true; user: CurrentUser }
  | { allowed: false; user: CurrentUser; reason: "SUSPENDED" | "FORBIDDEN" }
> {
  const user = await requirePageUser(returnTo);
  const decision = authorize({
    authenticated: true,
    status: user.status,
    roles: user.roles,
    permission,
  });
  return decision.allowed
    ? { allowed: true, user }
    : {
        allowed: false,
        user,
        reason:
          decision.reason === "UNAUTHENTICATED" ? "FORBIDDEN" : decision.reason,
      };
}
