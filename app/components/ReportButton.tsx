"use client";

import { useState } from "react";

export function ReportButton({ movieSlug }: { movieSlug: string }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  async function submit(formData: FormData) {
    setStatus("Sending report…");
    const response = await fetch("/api/reports", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        movieSlug,
        category: formData.get("category"),
        description: formData.get("description"),
      }),
    });
    const body = (await response.json()) as { caseId?: string; error?: string };
    if (response.ok) {
      setStatus(`Report received. Case ${body.caseId?.slice(0, 8)} is open.`);
      return;
    }
    setStatus(
      body.error === "UNAUTHENTICATED"
        ? "Sign in to submit a report."
        : "Report could not be sent. Check the details and try again.",
    );
  }
  return (
    <>
      <button
        className="button button-secondary"
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        Report
      </button>
      {open ? (
        <div className="report-dialog-backdrop" role="presentation">
          <section
            className="report-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-title"
          >
            <div className="report-dialog-heading">
              <div>
                <p className="eyebrow">Trust & rights</p>
                <h2 id="report-title">Report this title</h2>
              </div>
              <button
                type="button"
                aria-label="Close report form"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>
            <p>
              Reports are visible only to authorized moderators and retained in
              the audit trail.
            </p>
            <form action={submit}>
              <label>
                Reason
                <select name="category" defaultValue="COPYRIGHT">
                  <option value="COPYRIGHT">Copyright or licensing</option>
                  <option value="INAPPROPRIATE">Inappropriate content</option>
                  <option value="INCORRECT_METADATA">Incorrect metadata</option>
                  <option value="PLAYBACK_TECHNICAL">Playback problem</option>
                  <option value="OTHER">Other</option>
                </select>
              </label>
              <label>
                Details
                <textarea
                  name="description"
                  minLength={20}
                  maxLength={2000}
                  required
                  placeholder="Describe what happened and include enough detail for a reviewer."
                />
              </label>
              <div className="report-dialog-actions">
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </button>
                <button className="button button-primary" type="submit">
                  Submit report
                </button>
              </div>
              <p className="report-status" role="status">
                {status}
              </p>
            </form>
          </section>
        </div>
      ) : null}
    </>
  );
}
