import type { Metadata } from "next";
import { AccessDenied, AccountShell } from "@/app/components/AccountShell";
import { getPageAccess } from "@/lib/auth/page-access";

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
        <div className="account-grid">
          <article className="account-card account-card-wide">
            <p className="card-kicker">Upload readiness</p>
            <h2>Your studio is cleared for licensed submissions</h2>
            <p>
              The nine-step upload workflow, direct multipart transfer, rights
              declaration, and processing status arrive in Phase 4.
            </p>
            <div className="status-row">
              <span>Account verified</span>
              <span>Rights declaration required</span>
              <span>Direct storage enabled</span>
            </div>
          </article>
          <article className="account-card">
            <p className="card-kicker">Drafts</p>
            <strong>0</strong>
            <span>No unfinished submissions</span>
          </article>
          <article className="account-card">
            <p className="card-kicker">In review</p>
            <strong>0</strong>
            <span>Moderation queue is clear</span>
          </article>
        </div>
      ) : (
        <AccessDenied area="Uploader studio" reason={access.reason} />
      )}
    </AccountShell>
  );
}
