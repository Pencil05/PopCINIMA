"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Submission = {
  id: string;
  title: string;
  state: string;
  updatedAt: string;
};
type Job = {
  id: string;
  title: string;
  state: string;
  attempt: number;
  errorMessage: string | null;
};
type ApiData = {
  submissions?: Submission[];
  jobs?: Job[];
  submission?: { id: string };
  upload?: {
    id: string;
    uploadId: string;
    partSizeBytes: number;
    totalParts: number;
  };
  url?: string;
  etag?: string;
  error?: string;
  details?: string[];
};
async function json(response: Response) {
  return (await response.json()) as ApiData;
}
const steps = [
  "Basic information",
  "Metadata",
  "Cast, studio & tags",
  "Artwork",
  "Video upload",
  "Subtitle & audio",
  "Distribution rights",
  "Preview",
  "Submit for review",
];

export function UploadStudio() {
  const [step, setStep] = useState(0);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [movieId, setMovieId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("Ready for a licensed submission");
  const [, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const progressLabel = useMemo(() => `${Math.round(progress)}%`, [progress]);
  async function refresh() {
    const [s, j] = await Promise.all([
      fetch("/api/studio/submissions"),
      fetch("/api/studio/processing"),
    ]);
    if (s.ok) setSubmissions((await json(s)).submissions ?? []);
    if (j.ok) setJobs((await json(j)).jobs ?? []);
  }
  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, []);
  async function createDraft(form: FormData) {
    setStatus("Saving licensed submission…");
    const title = String(form.get("title"));
    const body = {
      title,
      slug: String(form.get("slug")),
      synopsis: String(form.get("synopsis")),
      rightsOwner: String(form.get("rightsOwner")),
      licenseType: String(form.get("licenseType")),
      rightsStart: String(form.get("rightsStart")),
      rightsEnd: String(form.get("rightsEnd")),
      evidenceReference: String(form.get("evidenceReference")),
      territories: String(form.get("territories") ?? "")
        .split(",")
        .map((value) => value.trim().toUpperCase())
        .filter(Boolean),
    };
    const response = await fetch("/api/studio/submissions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await json(response);
    if (!response.ok) {
      setStatus(data.error ?? "Could not save draft");
      return;
    }
    setMovieId(data.submission!.id);
    setStep(4);
    setStatus(`${title} saved. Choose the original video.`);
    await refresh();
  }
  async function upload() {
    if (!file || !movieId) return;
    setPaused(false);
    pausedRef.current = false;
    setStatus("Opening a secure multipart transfer…");
    const sessionResponse = await fetch("/api/studio/uploads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        movieId,
        intent: "ORIGINAL_VIDEO",
        filename: file.name,
        contentType: file.type || "video/mp4",
        bytes: file.size,
      }),
    });
    const sessionData = await json(sessionResponse);
    if (!sessionResponse.ok) {
      setStatus(
        sessionData.details?.join(", ") ??
          sessionData.error ??
          "Upload session failed",
      );
      return;
    }
    const uploadSession = sessionData.upload!;
    for (let part = 1; part <= uploadSession.totalParts; part += 1) {
      if (pausedRef.current) {
        setStatus("Transfer paused. Restart resumes completed parts safely.");
        return;
      }
      const start = (part - 1) * uploadSession.partSizeBytes;
      const chunk = file.slice(
        start,
        Math.min(start + uploadSession.partSizeBytes, file.size),
      );
      const grant = await fetch("/api/studio/uploads/parts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          uploadId: uploadSession.uploadId,
          partNumber: part,
        }),
      });
      const grantData = await json(grant);
      if (!grant.ok) {
        setStatus(grantData.error ?? "Could not authorize this part");
        return;
      }
      const partResponse = await fetch(grantData.url!, {
        method: "PUT",
        body: chunk,
        headers: { "content-type": "application/octet-stream" },
      });
      const receipt = await json(partResponse);
      if (!partResponse.ok) {
        setStatus(receipt.error ?? `Part ${part} failed. Retry is available.`);
        return;
      }
      await fetch("/api/studio/uploads/parts", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sessionId: uploadSession.id,
          partNumber: part,
          etag: receipt.etag!,
          bytes: chunk.size,
        }),
      });
      setProgress((part / uploadSession.totalParts) * 100);
    }
    const complete = await fetch("/api/studio/uploads/complete", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId: uploadSession.id }),
    });
    const completeData = await json(complete);
    if (!complete.ok) {
      setStatus(completeData.error ?? "Could not complete upload");
      return;
    }
    setStep(7);
    setStatus("Upload complete. Processing has started asynchronously.");
    await refresh();
  }
  async function retry(id: string) {
    const response = await fetch("/api/studio/processing/retry", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setStatus(
      response.ok
        ? "Processing retry queued"
        : ((await json(response)).error ?? "Retry failed"),
    );
    await refresh();
  }
  return (
    <div className="upload-studio">
      <aside className="upload-steps" aria-label="Submission steps">
        {steps.map((label, index) => (
          <button
            type="button"
            key={label}
            className={
              index === step ? "active" : index < step ? "complete" : ""
            }
            onClick={() => index <= step && setStep(index)}
          >
            <span>{index < step ? "✓" : index + 1}</span>
            <strong>{label}</strong>
          </button>
        ))}
      </aside>
      <div className="upload-workspace">
        <div className="upload-status" role="status">
          <span>{status}</span>
          <strong>{step + 1} / 9</strong>
        </div>
        {step < 4 ? (
          <form
            className="submission-form"
            action={(form) => void createDraft(form)}
          >
            <div className="form-heading">
              <p className="eyebrow">Steps 1–4 & 7</p>
              <h2>Describe the story and prove distribution rights.</h2>
              <p>
                Metadata, creative credits, and artwork can be enriched later.
                Rights evidence is required before any media transfer.
              </p>
            </div>
            <div className="form-grid">
              <label>
                Canonical title
                <input name="title" required maxLength={200} />
              </label>
              <label>
                Slug
                <input
                  name="slug"
                  required
                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                />
              </label>
              <label className="form-wide">
                Synopsis
                <textarea name="synopsis" required maxLength={10000} />
              </label>
              <label>
                Owner or licensor
                <input name="rightsOwner" required maxLength={200} />
              </label>
              <label>
                License type
                <input
                  name="licenseType"
                  required
                  maxLength={100}
                  placeholder="Worldwide streaming license"
                />
              </label>
              <label>
                Publication rights start
                <input name="rightsStart" type="datetime-local" required />
              </label>
              <label>
                Publication rights expiration
                <input name="rightsEnd" type="datetime-local" />
              </label>
              <label>
                Allowed territories
                <input name="territories" placeholder="TH, SG, GB" />
              </label>
              <label>
                Evidence/reference
                <input
                  name="evidenceReference"
                  required
                  maxLength={500}
                  placeholder="Contract or internal reference"
                />
              </label>
            </div>
            <label className="rights-check">
              <input type="checkbox" required /> I declare that I have the right
              to distribute this content in the territories and dates stated
              above.
            </label>
            <button className="button button-primary" type="submit">
              Save & continue to video
            </button>
          </form>
        ) : null}
        {step >= 4 && step < 7 ? (
          <section className="transfer-panel">
            <div>
              <p className="eyebrow">Direct multipart transfer</p>
              <h2>Original video</h2>
              <p>
                The browser sends file parts directly to private media storage.
                Storage credentials are never exposed.
              </p>
            </div>
            <label className="file-drop">
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/x-matroska"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
              <strong>{file ? file.name : "Choose a video file"}</strong>
              <span>
                {file
                  ? `${(file.size / 1024 / 1024).toFixed(1)} MB`
                  : "MP4, WebM, MOV, or MKV · up to 50 GB"}
              </span>
            </label>
            <div className="transfer-progress">
              <div>
                <span style={{ width: `${progress}%` }} />
              </div>
              <strong>{progressLabel}</strong>
            </div>
            <div className="cms-actions">
              <button
                className="button button-primary"
                type="button"
                disabled={!file}
                onClick={() => void upload()}
              >
                {progress ? "Resume / retry" : "Start secure upload"}
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => {
                  pausedRef.current = true;
                  setPaused(true);
                }}
              >
                Pause
              </button>
            </div>
            <p className="transfer-note">
              Subtitle and alternate-audio sessions use the same recoverable
              transfer architecture. Server-side media inspection validates the
              real container before review.
            </p>
          </section>
        ) : null}
        {step >= 7 ? (
          <section className="processing-panel">
            <div className="form-heading">
              <p className="eyebrow">Steps 8–9</p>
              <h2>Preview the submission, then follow processing.</h2>
              <p>
                Completed jobs advance to review—not publication. Moderation
                remains mandatory.
              </p>
            </div>
            <div className="job-list">
              {jobs.map((job) => (
                <article key={job.id}>
                  <span
                    className={`job-state state-${job.state.toLowerCase()}`}
                  >
                    {job.state}
                  </span>
                  <div>
                    <strong>{job.title}</strong>
                    <small>
                      Attempt {job.attempt} ·{" "}
                      {job.errorMessage ??
                        "Awaiting media inspection and adaptive packaging"}
                    </small>
                  </div>
                  {job.state === "FAILED" ? (
                    <button type="button" onClick={() => void retry(job.id)}>
                      Retry
                    </button>
                  ) : null}
                </article>
              ))}
              {jobs.length === 0 ? <p>No processing jobs yet.</p> : null}
            </div>
          </section>
        ) : null}
        <section className="submission-list">
          <div>
            <p className="eyebrow">Your submissions</p>
            <h2>Drafts & processing</h2>
          </div>
          {submissions.map((item) => (
            <article key={item.id}>
              <strong>{item.title}</strong>
              <span>{item.state}</span>
              <small>{new Date(item.updatedAt).toLocaleDateString()}</small>
            </article>
          ))}
          {submissions.length === 0 ? <p>No submissions yet.</p> : null}
        </section>
      </div>
    </div>
  );
}
