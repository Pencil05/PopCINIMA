"use client";

import { useEffect, useRef, useState } from "react";

export function ReportButton({ movieSlug }: { movieSlug: string }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const dialogRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button, select, textarea, [href], [tabindex]:not([tabindex="-1"])',
    );
    focusable?.[0]?.focus();
    function keydown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        window.setTimeout(() => triggerRef.current?.focus(), 0);
      }
      if (event.key !== "Tab" || !focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  }, [open]);

  function close() {
    setOpen(false);
    window.setTimeout(() => triggerRef.current?.focus(), 0);
  }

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
        ref={triggerRef}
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
            ref={dialogRef}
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
                onClick={close}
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
                  onClick={close}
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
