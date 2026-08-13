import type { Metadata } from "next";
import { AccessDenied, AccountShell } from "@/app/components/AccountShell";
import { getPageAccess } from "@/lib/auth/page-access";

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
        <div className="account-grid">
          <article className="account-card">
            <p className="card-kicker">Pending review</p>
            <strong>0</strong>
            <span>Licensed submissions awaiting review</span>
          </article>
          <article className="account-card">
            <p className="card-kicker">Open reports</p>
            <strong>0</strong>
            <span>No rights or safety reports</span>
          </article>
          <article className="account-card account-card-wide">
            <p className="card-kicker">Traceable decisions</p>
            <h2>Every moderation action is audited</h2>
            <p>
              Suspension, restoration, rejection, and internal notes will use
              the same server permission boundary and immutable audit service.
            </p>
          </article>
        </div>
      ) : (
        <AccessDenied area="Moderation" reason={access.reason} />
      )}
    </AccountShell>
  );
}
