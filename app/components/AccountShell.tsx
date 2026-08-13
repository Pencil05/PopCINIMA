import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Bookmark, Check, Clock3, Sparkles } from "./icons";
import type { CurrentUser } from "@/lib/auth/types";

export function AccountShell({
  user,
  eyebrow,
  title,
  children,
}: {
  user: CurrentUser;
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="account-page">
      <header className="account-header">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            P
          </span>
          <span>POPMOVIE</span>
        </Link>
        <Link href="/" className="account-back">
          <ArrowLeft size={16} /> Back to browse
        </Link>
      </header>
      <section className="account-hero">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p>Signed in as {user.email}</p>
        </div>
        <div className="account-avatar" aria-hidden="true">
          {initials(user.displayName)}
        </div>
      </section>
      <div className="account-layout">
        <aside className="account-sidebar">
          <div className="account-identity">
            <strong>{user.displayName}</strong>
            <span>{user.roles.join(" · ")}</span>
          </div>
          <nav aria-label="Account navigation">
            <a href="/account">
              <Sparkles size={17} /> Overview
            </a>
            <a href="/library">
              <Bookmark size={17} /> My library
            </a>
            {user.permissions.includes("upload:create") ? (
              <a href="/studio">
                <Bookmark size={17} /> Uploader studio
              </a>
            ) : null}
            {user.permissions.includes("moderation:manage") ? (
              <a href="/moderation">
                <Check size={17} /> Moderation
              </a>
            ) : null}
            {user.permissions.includes("catalog:manage") ? (
              <a href="/admin">
                <Clock3 size={17} /> Catalog CMS
              </a>
            ) : null}
            {user.permissions.includes("advertising:manage") ? (
              <a href="/advertising">
                <Sparkles size={17} /> Sponsor studio
              </a>
            ) : null}
          </nav>
          <a
            className="account-signout"
            href="/signout-with-chatgpt?return_to=%2F"
          >
            Sign out
          </a>
        </aside>
        <section className="account-content">{children}</section>
      </div>
    </main>
  );
}

export function AccessDenied({
  area,
  reason,
}: {
  area: string;
  reason: string;
}) {
  return (
    <div className="access-denied">
      <span>403</span>
      <h2>{area} is restricted</h2>
      <p>
        Your signed-in account does not have the required permission. Server
        authorization returned {reason.toLowerCase()}.
      </p>
      <a className="button button-secondary" href="/account">
        Return to account
      </a>
    </div>
  );
}

function initials(value: string): string {
  return (
    value
      .split(/\s|@/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "PM"
  );
}
