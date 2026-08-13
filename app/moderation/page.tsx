import type { Metadata } from "next";
import { AccessDenied, AccountShell } from "@/app/components/AccountShell";
import { getPageAccess } from "@/lib/auth/page-access";
import { ModerationWorkspace } from "@/app/components/ModerationWorkspace";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Moderation" };

export default async function ModerationPage() {
  const access = await getPageAccess("moderation:manage", "/moderation");
  return (
    <AccountShell
      user={access.user}
      eyebrow="Trust & rights"
      title="Moderation queue"
    >
      {access.allowed ? (
        <ModerationWorkspace />
      ) : (
        <AccessDenied area="Moderation" reason={access.reason} />
      )}
    </AccountShell>
  );
}
