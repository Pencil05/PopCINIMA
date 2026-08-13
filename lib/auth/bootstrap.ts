import type { Role } from "@/domain/access-control";

export function getBootstrapRoles(
  email: string,
  environment: NodeJS.ProcessEnv = process.env,
): Role[] {
  const normalized = email.trim().toLowerCase();
  const roles = new Set<Role>(["USER"]);

  if (parseAllowlist(environment.BOOTSTRAP_UPLOADER_EMAILS).has(normalized))
    roles.add("UPLOADER");
  if (parseAllowlist(environment.BOOTSTRAP_MODERATOR_EMAILS).has(normalized))
    roles.add("MODERATOR");
  if (parseAllowlist(environment.BOOTSTRAP_ADMIN_EMAILS).has(normalized))
    roles.add("ADMIN");

  return [...roles];
}

function parseAllowlist(value: string | undefined): Set<string> {
  return new Set(
    (value ?? "")
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  );
}
