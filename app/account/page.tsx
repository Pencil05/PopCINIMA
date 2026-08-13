import type { Metadata } from "next";
import { AccountShell } from "@/app/components/AccountShell";
import { requirePageUser } from "@/lib/auth/page-access";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your account" };

export default async function AccountPage() {
  const user = await requirePageUser("/account");
  return (
    <AccountShell
      user={user}
      eyebrow="Viewer profile"
      title={`Welcome back, ${user.displayName.split(" ")[0]}`}
    >
      <div className="account-grid">
        <article className="account-card account-card-wide">
          <p className="card-kicker">Your access</p>
          <h2>Everything your account can do</h2>
          <div className="permission-list">
            {user.permissions.map((permission) => (
              <span key={permission}>{permission}</span>
            ))}
          </div>
        </article>
        <article className="account-card">
          <p className="card-kicker">Active profile</p>
          <strong>{user.displayName}</strong>
          <span>{user.email}</span>
          <small>Status: {user.status}</small>
        </article>
        <article className="account-card">
          <p className="card-kicker">Roles</p>
          <strong>{user.roles.length}</strong>
          <span>{user.roles.join(", ")}</span>
          <small>Checked again on every protected request</small>
        </article>
        <article className="account-card account-card-wide">
          <p className="card-kicker">Privacy &amp; control</p>
          <h2>Your profile starts private</h2>
          <p>
            Public discoverability is disabled by default. Viewing history and
            saved titles arrive with explicit privacy controls in Phase 6.
          </p>
        </article>
      </div>
    </AccountShell>
  );
}
