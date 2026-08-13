"use client";

import { useCallback, useEffect, useState } from "react";

type Action = { id: string; action: string; note: string; createdAt: string };
type Case = {
  id: string;
  movieSlug: string;
  type: string;
  priority: string;
  status: string;
  movieId: string | null;
  history: Action[];
};
type Dashboard = {
  reports: Array<{
    id: string;
    movieSlug: string;
    category: string;
    description: string;
    status: string;
    createdAt: string;
  }>;
  cases: Case[];
  expiringRights: Array<{
    movieId: string;
    movieSlug: string;
    title: string;
    expiresAt: string | null;
    territoryMode: string;
  }>;
  rightsReviews: Array<{
    id: string;
    status: string;
    findings: string;
    createdAt: string;
  }>;
};

export function ModerationWorkspace() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [selected, setSelected] = useState<string>("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("Loading review queue…");
  const load = useCallback(async () => {
    const response = await fetch("/api/moderation", { cache: "no-store" });
    if (!response.ok) return setStatus("The moderation queue is unavailable.");
    const dashboard = (await response.json()) as Dashboard;
    setData(dashboard);
    setSelected((value) => value || dashboard.cases[0]?.id || "");
    setStatus("");
  }, []);
  useEffect(() => {
    const timeout = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timeout);
  }, [load]);
  const active = data?.cases.find((item) => item.id === selected);

  async function act(
    action: "SUSPEND" | "RESTORE" | "RESOLVE" | "DISMISS" | "NOTE",
  ) {
    if (!active || note.trim().length < 10) {
      setStatus("Add a decision note of at least 10 characters.");
      return;
    }
    if (
      (action === "SUSPEND" || action === "RESTORE") &&
      !window.confirm(
        `${action} ${active.movieSlug}? This changes publication immediately.`,
      )
    )
      return;
    setStatus(`Applying ${action.toLowerCase()}…`);
    const response = await fetch("/api/moderation", {
      method: "PATCH",
      headers: {
        "content-type": "application/json",
        ...(action === "SUSPEND" || action === "RESTORE"
          ? { "x-confirm-moderation-action": `${action}:${active.id}` }
          : {}),
      },
      body: JSON.stringify({ caseId: active.id, action, note }),
    });
    const body = (await response.json()) as { error?: string };
    if (!response.ok) return setStatus(body.error ?? "Action failed.");
    setNote("");
    setStatus(`${action} recorded in the immutable case history.`);
    await load();
  }

  async function review(
    movieId: string,
    reviewStatus: "APPROVED" | "REJECTED",
  ) {
    const findings = window.prompt(
      "Enter rights review findings (minimum 10 characters):",
    );
    if (!findings || findings.trim().length < 10) return;
    if (
      reviewStatus === "REJECTED" &&
      !window.confirm("Reject rights and suspend publication immediately?")
    )
      return;
    const response = await fetch("/api/moderation", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ movieId, status: reviewStatus, findings }),
    });
    setStatus(
      response.ok
        ? `Rights review ${reviewStatus.toLowerCase()} and audited.`
        : "Rights review failed.",
    );
    await load();
  }

  if (!data) return <p role="status">{status}</p>;
  return (
    <div className="moderation-workspace">
      <section className="moderation-summary" aria-label="Moderation summary">
        <article>
          <strong>{data.cases.length}</strong>
          <span>Active cases</span>
        </article>
        <article>
          <strong>{data.reports.length}</strong>
          <span>Open reports</span>
        </article>
        <article>
          <strong>{data.expiringRights.length}</strong>
          <span>Rights due in 60 days</span>
        </article>
      </section>
      <div className="moderation-columns">
        <section className="moderation-queue" aria-labelledby="queue-title">
          <h2 id="queue-title">Priority queue</h2>
          {data.cases.length ? (
            data.cases.map((item) => (
              <button
                key={item.id}
                className={selected === item.id ? "active" : ""}
                onClick={() => setSelected(item.id)}
                type="button"
              >
                <span
                  className={`priority priority-${item.priority.toLowerCase()}`}
                >
                  {item.priority}
                </span>
                <strong>{item.movieSlug}</strong>
                <small>
                  {item.type} · {item.status}
                </small>
              </button>
            ))
          ) : (
            <p>Queue clear. New reports appear here automatically.</p>
          )}
        </section>
        <section className="moderation-case" aria-labelledby="case-title">
          {active ? (
            <>
              <p className="eyebrow">Case {active.id.slice(0, 8)}</p>
              <h2 id="case-title">{active.movieSlug}</h2>
              <p>
                {active.type} review · {active.status}
              </p>
              <label>
                Decision note
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  minLength={10}
                  maxLength={2000}
                  placeholder="Record evidence and reasoning before taking action."
                />
              </label>
              <div className="moderation-actions">
                {active.movieId ? (
                  <>
                    <button
                      className="button danger-button"
                      type="button"
                      onClick={() => void act("SUSPEND")}
                    >
                      Suspend now
                    </button>
                    <button
                      className="button button-secondary"
                      type="button"
                      onClick={() => void act("RESTORE")}
                    >
                      Restore
                    </button>
                  </>
                ) : null}
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => void act("NOTE")}
                >
                  Add note
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => void act("RESOLVE")}
                >
                  Resolve
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => void act("DISMISS")}
                >
                  Dismiss
                </button>
              </div>
              <h3>Decision history</h3>
              <ol className="moderation-history">
                {active.history.map((item) => (
                  <li key={item.id}>
                    <strong>{item.action}</strong>
                    <span>{item.note}</span>
                    <time>{new Date(item.createdAt).toLocaleString()}</time>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <p id="case-title">Select a case to review its history.</p>
          )}
        </section>
      </div>
      <section className="rights-review-panel">
        <div>
          <p className="eyebrow">Rights controls</p>
          <h2>Expiry & territory review</h2>
        </div>
        {data.expiringRights.length ? (
          data.expiringRights.map((item) => (
            <article key={item.movieId}>
              <div>
                <strong>{item.title}</strong>
                <span>
                  {item.movieSlug} · {item.territoryMode} · expires{" "}
                  {item.expiresAt
                    ? new Date(item.expiresAt).toLocaleDateString()
                    : "not set"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void review(item.movieId, "APPROVED")}
              >
                Approve
              </button>
              <button
                className="danger-link"
                type="button"
                onClick={() => void review(item.movieId, "REJECTED")}
              >
                Reject & suspend
              </button>
            </article>
          ))
        ) : (
          <p>No managed rights expire within 60 days.</p>
        )}
      </section>
      <p className="moderation-status" role="status">
        {status}
      </p>
    </div>
  );
}
