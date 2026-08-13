import type { Metadata } from "next";
import { AccessDenied, AccountShell } from "@/app/components/AccountShell";
import { getPageAccess } from "@/lib/auth/page-access";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Administration" };

export default async function AdminPage() {
  const access = await getPageAccess("users:manage", "/admin");
  return (
    <AccountShell
      user={access.user}
      eyebrow="Platform control"
      title="Administration"
    >
      {access.allowed ? (
        <div className="account-grid">
          <article className="account-card">
            <p className="card-kicker">Users</p>
            <strong>1</strong>
            <span>Active account</span>
          </article>
          <article className="account-card">
            <p className="card-kicker">Security events</p>
            <strong>Tracked</strong>
            <span>Sensitive outcomes are audited</span>
          </article>
          <article className="account-card account-card-wide">
            <p className="card-kicker">Privilege boundary</p>
            <h2>Roles are explicit, permissions are enforced</h2>
            <p>
              Direct requests receive 401 or 403 responses unless server-side
              authorization succeeds. Hiding navigation is never treated as a
              security control.
            </p>
          </article>
        </div>
      ) : (
        <AccessDenied area="Administration" reason={access.reason} />
      )}
    </AccountShell>
  );
}
