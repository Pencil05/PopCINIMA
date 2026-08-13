import type { Metadata } from "next";
import { AccessDenied, AccountShell } from "@/app/components/AccountShell";
import { AdvertisingManager } from "@/app/components/AdvertisingManager";
import { getPageAccess } from "@/lib/auth/page-access";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sponsor studio" };
export default async function AdvertisingPage() {
  const access = await getPageAccess("advertising:manage", "/advertising");
  return (
    <AccountShell
      user={access.user}
      eyebrow="Commercial operations"
      title="Sponsor studio"
    >
      {access.allowed ? (
        <AdvertisingManager />
      ) : (
        <AccessDenied area="Sponsor studio" reason={access.reason} />
      )}
    </AccountShell>
  );
}
