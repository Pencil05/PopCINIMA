import type { Metadata } from "next";
import { AccessDenied, AccountShell } from "@/app/components/AccountShell";
import { getPageAccess } from "@/lib/auth/page-access";
import { CatalogManager } from "@/app/components/CatalogManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Administration" };

export default async function AdminPage() {
  const access = await getPageAccess("catalog:manage", "/admin");
  return (
    <AccountShell
      user={access.user}
      eyebrow="Platform control"
      title="Administration"
    >
      {access.allowed ? (
        <CatalogManager />
      ) : (
        <AccessDenied area="Administration" reason={access.reason} />
      )}
    </AccountShell>
  );
}
