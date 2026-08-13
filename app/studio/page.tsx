import type { Metadata } from "next";
import { AccessDenied, AccountShell } from "@/app/components/AccountShell";
import { getPageAccess } from "@/lib/auth/page-access";
import { UploadStudio } from "@/app/components/UploadStudio";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Uploader studio" };

export default async function StudioPage() {
  const access = await getPageAccess("upload:create", "/studio");
  return (
    <AccountShell
      user={access.user}
      eyebrow="Creator operations"
      title="Uploader studio"
    >
      {access.allowed ? (
        <UploadStudio />
      ) : (
        <AccessDenied area="Uploader studio" reason={access.reason} />
      )}
    </AccountShell>
  );
}
